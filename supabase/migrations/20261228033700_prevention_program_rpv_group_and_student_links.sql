begin;

alter table okpt.prevention_program_plans
  add column if not exists source_plan_id uuid;

alter table okpt.prevention_program_items
  add column if not exists source_item_id uuid,
  add column if not exists target_group_ids uuid[] not null default '{}'::uuid[],
  add column if not exists rpv_basis jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='prevention_program_plans_source_plan_fkey') then
    alter table okpt.prevention_program_plans
      add constraint prevention_program_plans_source_plan_fkey
      foreign key (source_plan_id) references okpt.prevention_program_plans(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname='prevention_program_items_source_item_fkey') then
    alter table okpt.prevention_program_items
      add constraint prevention_program_items_source_item_fkey
      foreign key (source_item_id) references okpt.prevention_program_items(id) on delete set null;
  end if;
end $$;

create index if not exists prevention_program_plans_source_plan_idx
  on okpt.prevention_program_plans(source_plan_id, group_id);
create index if not exists prevention_program_items_source_item_idx
  on okpt.prevention_program_items(source_item_id);

update okpt.prevention_program_items i
   set target_group_ids = array[p.group_id]
  from okpt.prevention_program_plans p
 where p.id=i.plan_id
   and p.scope_type='group'
   and cardinality(i.target_group_ids)=0;

create or replace function okpt_private.validate_prevention_program_item_groups()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_scope text;
  v_department_id uuid;
  v_group_id uuid;
  v_target_group_id uuid;
  v_target_department_id uuid;
  v_is_active boolean;
begin
  select p.scope_type,p.department_id,p.group_id
    into v_scope,v_department_id,v_group_id
    from okpt.prevention_program_plans p
   where p.id=new.plan_id;

  if not found then
    raise exception 'План профилактики не найден';
  end if;

  new.target_group_ids := coalesce(new.target_group_ids,'{}'::uuid[]);

  if v_scope='group' then
    if cardinality(new.target_group_ids)=0 then
      new.target_group_ids := array[v_group_id];
    end if;
    if exists (
      select 1 from unnest(new.target_group_ids) as ids(group_id)
      where ids.group_id is distinct from v_group_id
    ) then
      raise exception 'Для плана группы можно выбрать только эту учебную группу';
    end if;
  else
    for v_target_group_id in
      select distinct unnest(new.target_group_ids)
    loop
      select g.department_id,g.is_active
        into v_target_department_id,v_is_active
        from okpt.study_groups g
       where g.id=v_target_group_id;

      if not found or not coalesce(v_is_active,false) then
        raise exception 'В выборе есть неактивная или неизвестная учебная группа';
      end if;
      if v_scope='department' and v_target_department_id is distinct from v_department_id then
        raise exception 'Группа не относится к выбранному отделению';
      end if;
    end loop;
  end if;

  return new;
end
$$;

drop trigger if exists prevention_program_item_group_scope on okpt.prevention_program_items;
create trigger prevention_program_item_group_scope
before insert or update of plan_id,target_group_ids on okpt.prevention_program_items
for each row execute function okpt_private.validate_prevention_program_item_groups();

create table if not exists okpt.prevention_program_item_students (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references okpt.prevention_program_items(id) on delete cascade,
  group_id uuid not null references okpt.study_groups(id) on delete cascade,
  student_id uuid not null,
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  constraint prevention_program_item_students_unique unique(item_id,student_id),
  constraint prevention_program_item_students_student_group_fkey
    foreign key(student_id,group_id) references okpt.students(id,group_id) on delete cascade
);

create index if not exists prevention_program_item_students_item_idx
  on okpt.prevention_program_item_students(item_id,group_id);

comment on table okpt.prevention_program_item_students is
  'Private participant links for activities in a single study-group prevention plan. Never include these person-level links in common plan exports.';
comment on column okpt.prevention_program_items.rpv_basis is
  'Selected expected outcomes and source revision from the protected OKPT working education program; contains no student data.';

alter table okpt.prevention_program_item_students enable row level security;

drop policy if exists prevention_program_item_students_read_scope on okpt.prevention_program_item_students;
create policy prevention_program_item_students_read_scope
on okpt.prevention_program_item_students
for select to authenticated
using (
  exists (
    select 1
      from okpt.prevention_program_items i
      join okpt.prevention_program_plans p on p.id=i.plan_id
     where i.id=prevention_program_item_students.item_id
       and p.scope_type='group'
       and p.group_id=prevention_program_item_students.group_id
       and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
       and okpt_private.can_manage_prevention(p.group_id)
  )
);

drop policy if exists prevention_program_item_students_insert_scope on okpt.prevention_program_item_students;
create policy prevention_program_item_students_insert_scope
on okpt.prevention_program_item_students
for insert to authenticated
with check (
  created_by=auth.uid()
  and exists (
    select 1
      from okpt.prevention_program_items i
      join okpt.prevention_program_plans p on p.id=i.plan_id
      join okpt.students s on s.id=prevention_program_item_students.student_id
                          and s.group_id=prevention_program_item_students.group_id
                          and s.is_active=true
     where i.id=prevention_program_item_students.item_id
       and p.scope_type='group'
       and p.group_id=prevention_program_item_students.group_id
       and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
       and okpt_private.can_manage_prevention(p.group_id)
  )
);

drop policy if exists prevention_program_item_students_delete_scope on okpt.prevention_program_item_students;
create policy prevention_program_item_students_delete_scope
on okpt.prevention_program_item_students
for delete to authenticated
using (
  exists (
    select 1
      from okpt.prevention_program_items i
      join okpt.prevention_program_plans p on p.id=i.plan_id
     where i.id=prevention_program_item_students.item_id
       and p.scope_type='group'
       and p.group_id=prevention_program_item_students.group_id
       and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
       and okpt_private.can_manage_prevention(p.group_id)
  )
);

drop trigger if exists prevention_program_item_students_audit on okpt.prevention_program_item_students;
create trigger prevention_program_item_students_audit
after insert or delete on okpt.prevention_program_item_students
for each row execute function okpt_private.audit_prevention_program_change();

grant usage on schema okpt to authenticated;
grant select,insert,delete on okpt.prevention_program_item_students to authenticated;
revoke all on okpt.prevention_program_item_students from anon;

commit;
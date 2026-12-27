
begin;

-- Named student records become available to the institution administrator,
-- social pedagogue, pedagogical psychologist, and the class leader assigned
-- to the student's group. The public demo schema remains unchanged.
create or replace function okpt_private.can_view_student_record(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from okpt.study_groups g
    join okpt.profiles p on p.id = auth.uid() and p.is_active = true
    where g.id = p_group_id
      and g.is_active = true
      and (
        p.role in ('admin','social_pedagogue','pedagogical_psychologist')
        or (p.role = 'class_leader' and g.class_leader_id = p.id)
      )
  )
$$;

-- Admins can review group plans, but plan authoring remains with the
-- assigned class leader (existing INSERT/UPDATE policies are preserved).
drop policy if exists group_plans_read_assigned_leader on okpt.group_education_plans;
create policy group_plans_read_scope
on okpt.group_education_plans
for select
to authenticated
using (okpt_private.can_access_group(group_id));

-- Roster and named-category management for the admin and social pedagogue.
drop policy if exists students_admin_manage on okpt.students;
create policy students_admin_manage
on okpt.students
for all
to authenticated
using (
  okpt_private.current_role() in ('admin','social_pedagogue')
  and okpt_private.can_view_student_record(group_id)
)
with check (
  okpt_private.current_role() in ('admin','social_pedagogue')
  and okpt_private.can_view_student_record(group_id)
);

drop policy if exists student_categories_admin_manage on okpt.student_categories;
create policy student_categories_admin_manage
on okpt.student_categories
for all
to authenticated
using (
  okpt_private.current_role() in ('admin','social_pedagogue')
  and exists (
    select 1 from okpt.students s
    where s.id = student_categories.student_id
      and okpt_private.can_view_student_record(s.group_id)
  )
)
with check (
  okpt_private.current_role() in ('admin','social_pedagogue')
  and exists (
    select 1 from okpt.students s
    where s.id = student_categories.student_id
      and okpt_private.can_view_student_record(s.group_id)
  )
);

-- A composite unique key lets prevention cases guarantee that the selected
-- student really belongs to the selected study group.
alter table okpt.students
  add constraint students_id_group_id_unique unique (id, group_id);

create or replace function okpt_private.can_manage_prevention(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from okpt.study_groups g
    join okpt.profiles p on p.id = auth.uid() and p.is_active = true
    where g.id = p_group_id
      and g.is_active = true
      and (
        p.role in ('social_pedagogue','pedagogical_psychologist')
        or (p.role = 'class_leader' and g.class_leader_id = p.id)
      )
  )
$$;

create table if not exists okpt.prevention_cases (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references okpt.study_groups(id) on delete restrict,
  student_id uuid not null,
  category_code text not null check (category_code in (
    'attendance','academic','adaptation','communication',
    'legal_awareness','safe_behavior','family_support','other'
  )),
  status text not null default 'active'
    check (status in ('active','monitoring','completed')),
  opened_on date not null default current_date,
  review_due date,
  responsible_profile_id uuid not null references okpt.profiles(id) on delete restrict,
  goal text not null default '',
  support_plan text not null default '',
  result_summary text not null default '',
  closed_on date,
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prevention_cases_id_group_unique unique (id, group_id),
  constraint prevention_cases_student_group_fkey
    foreign key (student_id, group_id)
    references okpt.students(id, group_id) on delete cascade
);

create index if not exists prevention_cases_group_status_idx
  on okpt.prevention_cases(group_id, status, opened_on desc);
create index if not exists prevention_cases_student_idx
  on okpt.prevention_cases(student_id, opened_on desc);
create index if not exists prevention_cases_review_due_idx
  on okpt.prevention_cases(review_due)
  where status in ('active','monitoring');

create table if not exists okpt.prevention_actions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null,
  group_id uuid not null,
  action_date date not null default current_date,
  action_type text not null check (action_type in (
    'conversation','consultation','parent_contact','group_activity',
    'referral','monitoring','other'
  )),
  action_note text not null default '',
  outcome text not null default '',
  next_step text not null default '',
  performed_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  constraint prevention_actions_case_group_fkey
    foreign key (case_id, group_id)
    references okpt.prevention_cases(id, group_id) on delete cascade
);

create index if not exists prevention_actions_case_date_idx
  on okpt.prevention_actions(case_id, action_date desc);

alter table okpt.prevention_cases enable row level security;
alter table okpt.prevention_actions enable row level security;

drop policy if exists prevention_cases_read_scope on okpt.prevention_cases;
create policy prevention_cases_read_scope
on okpt.prevention_cases
for select
to authenticated
using (okpt_private.can_manage_prevention(group_id));

drop policy if exists prevention_cases_insert_scope on okpt.prevention_cases;
create policy prevention_cases_insert_scope
on okpt.prevention_cases
for insert
to authenticated
with check (
  created_by = auth.uid()
  and updated_by = auth.uid()
  and responsible_profile_id = auth.uid()
  and okpt_private.can_manage_prevention(group_id)
);

drop policy if exists prevention_cases_update_scope on okpt.prevention_cases;
create policy prevention_cases_update_scope
on okpt.prevention_cases
for update
to authenticated
using (okpt_private.can_manage_prevention(group_id))
with check (
  updated_by = auth.uid()
  and okpt_private.can_manage_prevention(group_id)
);

drop policy if exists prevention_actions_read_scope on okpt.prevention_actions;
create policy prevention_actions_read_scope
on okpt.prevention_actions
for select
to authenticated
using (okpt_private.can_manage_prevention(group_id));

drop policy if exists prevention_actions_insert_scope on okpt.prevention_actions;
create policy prevention_actions_insert_scope
on okpt.prevention_actions
for insert
to authenticated
with check (
  performed_by = auth.uid()
  and okpt_private.can_manage_prevention(group_id)
);

-- Append-only audit metadata; the text of notes is never copied to the audit.
create or replace function okpt_private.audit_prevention_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into okpt.audit_events(actor_id, table_name, record_id, action)
  values (auth.uid(), tg_table_name, coalesce(new.id, old.id), tg_op);
  return coalesce(new, old);
end
$$;

drop trigger if exists prevention_cases_audit on okpt.prevention_cases;
create trigger prevention_cases_audit
after insert or update on okpt.prevention_cases
for each row execute function okpt_private.audit_prevention_change();

drop trigger if exists prevention_actions_audit on okpt.prevention_actions;
create trigger prevention_actions_audit
after insert on okpt.prevention_actions
for each row execute function okpt_private.audit_prevention_change();

create or replace function okpt_private.get_admin_prevention_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if okpt_private.current_role() <> 'admin' then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'cases_total', count(*),
    'active', count(*) filter (where c.status = 'active'),
    'monitoring', count(*) filter (where c.status = 'monitoring'),
    'completed', count(*) filter (where c.status = 'completed'),
    'actions_last_30_days', (
      select count(*)
      from okpt.prevention_actions a
      where a.action_date >= current_date - 30
    ),
    'departments', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'department', d.name,
          'cases', x.case_count,
          'active', x.active_count,
          'monitoring', x.monitoring_count,
          'completed', x.completed_count
        ) order by d.name
      )
      from (
        select g.department_id,
          count(*) as case_count,
          count(*) filter (where c2.status='active') as active_count,
          count(*) filter (where c2.status='monitoring') as monitoring_count,
          count(*) filter (where c2.status='completed') as completed_count
        from okpt.prevention_cases c2
        join okpt.study_groups g on g.id=c2.group_id
        group by g.department_id
        having count(*) >= 5
      ) x
      join okpt.departments d on d.id=x.department_id
    ), '[]'::jsonb)
  )
  into v_result
  from okpt.prevention_cases c;

  return coalesce(v_result, jsonb_build_object(
    'cases_total',0,'active',0,'monitoring',0,'completed',0,
    'actions_last_30_days',0,'departments','[]'::jsonb
  ));
end
$$;

create or replace function public.okpt_admin_prevention_summary()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select okpt_private.get_admin_prevention_summary()
$$;

revoke all on function public.okpt_admin_prevention_summary() from public, anon;
grant execute on function public.okpt_admin_prevention_summary() to authenticated;
grant usage on schema okpt_private to authenticated;
grant execute on function okpt_private.get_admin_prevention_summary() to authenticated;
grant execute on function okpt_private.can_manage_prevention(uuid) to authenticated;
grant select, insert, update on okpt.prevention_cases to authenticated;
grant select, insert on okpt.prevention_actions to authenticated;
revoke all on okpt.prevention_cases from anon;
revoke all on okpt.prevention_actions from anon;

commit;

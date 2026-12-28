
begin;

create or replace function okpt_private.can_view_prevention_program_plan(
  p_scope_type text, p_department_id uuid, p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from okpt.profiles p
    where p.id=auth.uid() and p.is_active=true
      and (
        p.role in ('admin','deputy_director_education','social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
        or (p.role in ('department_head','department_curator') and
          (p_scope_type='college' or (p.department_id is not null and p.department_id=p_department_id)))
        or (p.role='class_leader' and p_scope_type='group'
          and p_group_id is not null and okpt_private.can_access_group(p_group_id))
      )
  )
$$;

create or replace function okpt_private.can_manage_prevention_program_plan(
  p_scope_type text, p_department_id uuid, p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from okpt.profiles p
    where p.id=auth.uid() and p.is_active=true
      and (
        p.role in ('admin','deputy_director_education','social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
        or (p.role in ('department_head','department_curator')
          and p_scope_type in ('department','group')
          and p.department_id is not null and p.department_id=p_department_id)
        or (p.role='class_leader' and p_scope_type='group'
          and p_group_id is not null and okpt_private.can_access_group(p_group_id))
      )
  )
$$;

create table if not exists okpt.prevention_program_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  academic_year text not null default '2026–2027',
  scope_type text not null default 'college' check (scope_type in ('college','department','group')),
  department_id uuid references okpt.departments(id) on delete restrict,
  group_id uuid references okpt.study_groups(id) on delete restrict,
  goal text not null default '',
  tasks text not null default '',
  legal_basis text not null default '',
  coordinator text not null default '',
  status text not null default 'draft' check (status in ('draft','review','approved','active','completed','archived')),
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  approved_by uuid references okpt.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prevention_program_scope_check check (
    (scope_type='college' and department_id is null and group_id is null)
    or (scope_type='department' and department_id is not null and group_id is null)
    or (scope_type='group' and department_id is not null and group_id is not null)
  )
);

create index if not exists prevention_program_plans_scope_idx
  on okpt.prevention_program_plans(scope_type,department_id,group_id,academic_year);
create index if not exists prevention_program_plans_status_idx
  on okpt.prevention_program_plans(status,updated_at desc);

create table if not exists okpt.prevention_program_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references okpt.prevention_program_plans(id) on delete cascade,
  order_no integer not null default 1 check (order_no>0),
  prevention_level text not null default 'universal' check (prevention_level in ('universal','selective','indicated')),
  context_code text not null default 'other' check (context_code in (
    'adaptation','attendance_academic','family_crisis','economic_housing',
    'bullying_conflict','online_harms','substance_use','behavioral_addictions',
    'emotional_crisis','self_harm_concern','aggression_violence',
    'destructive_influence','legal_difficulties','social_isolation',
    'special_support_needs','trauma_loss','other'
  )),
  target_group text not null default 'Все обучающиеся',
  support_need text not null default '',
  risk_factors text not null default '',
  protective_factors text not null default '',
  activity_title text not null,
  activity_content text not null default '',
  activity_format text not null default '',
  responsible_roles text not null default '',
  partners text not null default '',
  start_on date,
  end_on date,
  expected_result text not null default '',
  performance_indicator text not null default '',
  referral_or_safety_note text not null default '',
  status text not null default 'planned' check (status in ('planned','in_progress','completed','cancelled')),
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prevention_program_item_date_check check (end_on is null or start_on is null or end_on>=start_on)
);

create index if not exists prevention_program_items_plan_idx on okpt.prevention_program_items(plan_id,order_no);

comment on table okpt.prevention_program_plans is
  'Prevention program plans at college, department or study-group level. Plan fields should not contain personally identifiable student case details.';
comment on table okpt.prevention_program_items is
  'Structured prevention activities. Store context, needs, risk/protective factors and aggregated actions; individual case details belong in protected prevention_cases.';

alter table okpt.prevention_program_plans enable row level security;
alter table okpt.prevention_program_items enable row level security;

drop policy if exists prevention_program_plans_read_scope on okpt.prevention_program_plans;
create policy prevention_program_plans_read_scope on okpt.prevention_program_plans
for select to authenticated using (okpt_private.can_view_prevention_program_plan(scope_type,department_id,group_id));

drop policy if exists prevention_program_plans_insert_scope on okpt.prevention_program_plans;
create policy prevention_program_plans_insert_scope on okpt.prevention_program_plans
for insert to authenticated with check (
  created_by=auth.uid() and updated_by=auth.uid()
  and okpt_private.can_manage_prevention_program_plan(scope_type,department_id,group_id)
);

drop policy if exists prevention_program_plans_update_scope on okpt.prevention_program_plans;
create policy prevention_program_plans_update_scope on okpt.prevention_program_plans
for update to authenticated using (okpt_private.can_manage_prevention_program_plan(scope_type,department_id,group_id))
with check (updated_by=auth.uid() and okpt_private.can_manage_prevention_program_plan(scope_type,department_id,group_id));

drop policy if exists prevention_program_items_read_scope on okpt.prevention_program_items;
create policy prevention_program_items_read_scope on okpt.prevention_program_items
for select to authenticated using (
  exists (select 1 from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_view_prevention_program_plan(p.scope_type,p.department_id,p.group_id))
);

drop policy if exists prevention_program_items_insert_scope on okpt.prevention_program_items;
create policy prevention_program_items_insert_scope on okpt.prevention_program_items
for insert to authenticated with check (
  created_by=auth.uid() and updated_by=auth.uid()
  and exists (select 1 from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id))
);

drop policy if exists prevention_program_items_update_scope on okpt.prevention_program_items;
create policy prevention_program_items_update_scope on okpt.prevention_program_items
for update to authenticated using (
  exists (select 1 from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id))
)
with check (
  updated_by=auth.uid()
  and exists (select 1 from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id))
);

create or replace function okpt_private.audit_prevention_program_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into okpt.audit_events(actor_id,table_name,record_id,action)
  values(auth.uid(),tg_table_name,coalesce(new.id,old.id),tg_op);
  return coalesce(new,old);
end
$$;

drop trigger if exists prevention_program_plans_audit on okpt.prevention_program_plans;
create trigger prevention_program_plans_audit after insert or update on okpt.prevention_program_plans
for each row execute function okpt_private.audit_prevention_program_change();

drop trigger if exists prevention_program_items_audit on okpt.prevention_program_items;
create trigger prevention_program_items_audit after insert or update on okpt.prevention_program_items
for each row execute function okpt_private.audit_prevention_program_change();

grant usage on schema okpt to authenticated;
grant execute on function okpt_private.can_view_prevention_program_plan(text,uuid,uuid) to authenticated;
grant execute on function okpt_private.can_manage_prevention_program_plan(text,uuid,uuid) to authenticated;
grant select,insert,update on okpt.prevention_program_plans to authenticated;
grant select,insert,update on okpt.prevention_program_items to authenticated;
revoke all on okpt.prevention_program_plans from anon;
revoke all on okpt.prevention_program_items from anon;

commit;

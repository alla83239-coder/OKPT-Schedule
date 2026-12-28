begin;

create or replace function okpt_private.can_view_monitoring_group(p_group_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from okpt.study_groups g
    join okpt.profiles p on p.id=auth.uid() and p.is_active=true
    where g.id=p_group_id and g.is_active=true
      and (p.role in ('admin','social_pedagogue','pedagogical_psychologist')
        or (p.role='class_leader' and g.class_leader_id=p.id))
  )
$$;

create or replace function okpt_private.can_manage_monitoring()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from okpt.profiles p
    where p.id=auth.uid() and p.is_active=true
      and p.role in ('admin','social_pedagogue','pedagogical_psychologist')
  )
$$;

create table if not exists okpt.test_monitoring_sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references okpt.study_groups(id) on delete restrict,
  test_kind text not null check (test_kind in ('spt','mbos')),
  test_period text not null default '',
  test_date date not null default current_date,
  eligible_count integer not null default 0 check (eligible_count>=0),
  participants_count integer not null default 0 check (participants_count>=0 and participants_count<=eligible_count),
  participation_pct numeric(5,2) generated always as (
    case when eligible_count>0 then round(participants_count*100.0/eligible_count,2) else 0 end
  ) stored,
  general_result text not null default '',
  source_reference text not null default '',
  notes text not null default '',
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint test_monitoring_sessions_id_group_unique unique (id,group_id)
);
create index if not exists test_monitoring_sessions_group_date_idx
  on okpt.test_monitoring_sessions(group_id,test_kind,test_date desc);

create table if not exists okpt.test_monitoring_indicators (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  group_id uuid not null,
  indicator_name text not null,
  indicator_value numeric(10,2),
  indicator_unit text not null default '',
  result_level text not null default 'not_set'
    check (result_level in ('not_set','favorable','attention','risk')),
  respondents_count integer not null default 0 check (respondents_count>=0),
  comment text not null default '',
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  constraint test_monitoring_indicators_session_group_fkey
    foreign key (session_id,group_id)
    references okpt.test_monitoring_sessions(id,group_id) on delete cascade
);
create index if not exists test_monitoring_indicators_session_idx
  on okpt.test_monitoring_indicators(session_id);
comment on table okpt.test_monitoring_sessions is
  'Group-level aggregated СПТ/МБОС results only. Do not store raw answers or named individual test profiles here.';
comment on table okpt.test_monitoring_indicators is
  'Flexible indicators for group-level СПТ/МБОС summaries. Individual participant answers are out of scope.';

alter table okpt.test_monitoring_sessions enable row level security;
alter table okpt.test_monitoring_indicators enable row level security;

drop policy if exists test_monitoring_sessions_read_scope on okpt.test_monitoring_sessions;
create policy test_monitoring_sessions_read_scope on okpt.test_monitoring_sessions
for select to authenticated using (okpt_private.can_view_monitoring_group(group_id));
drop policy if exists test_monitoring_sessions_insert_scope on okpt.test_monitoring_sessions;
create policy test_monitoring_sessions_insert_scope on okpt.test_monitoring_sessions
for insert to authenticated with check (
  created_by=auth.uid() and updated_by=auth.uid()
  and okpt_private.can_manage_monitoring()
  and okpt_private.can_view_monitoring_group(group_id)
);
drop policy if exists test_monitoring_sessions_update_scope on okpt.test_monitoring_sessions;
create policy test_monitoring_sessions_update_scope on okpt.test_monitoring_sessions
for update to authenticated
using (okpt_private.can_manage_monitoring() and okpt_private.can_view_monitoring_group(group_id))
with check (updated_by=auth.uid() and okpt_private.can_manage_monitoring()
  and okpt_private.can_view_monitoring_group(group_id));

drop policy if exists test_monitoring_indicators_read_scope on okpt.test_monitoring_indicators;
create policy test_monitoring_indicators_read_scope on okpt.test_monitoring_indicators
for select to authenticated using (okpt_private.can_view_monitoring_group(group_id));
drop policy if exists test_monitoring_indicators_insert_scope on okpt.test_monitoring_indicators;
create policy test_monitoring_indicators_insert_scope on okpt.test_monitoring_indicators
for insert to authenticated with check (created_by=auth.uid()
  and okpt_private.can_manage_monitoring()
  and okpt_private.can_view_monitoring_group(group_id));
drop policy if exists test_monitoring_indicators_update_scope on okpt.test_monitoring_indicators;
create policy test_monitoring_indicators_update_scope on okpt.test_monitoring_indicators
for update to authenticated using (okpt_private.can_manage_monitoring()
  and okpt_private.can_view_monitoring_group(group_id))
with check (okpt_private.can_manage_monitoring()
  and okpt_private.can_view_monitoring_group(group_id));

create table if not exists okpt.prevention_routes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null,
  group_id uuid not null,
  title text not null,
  target text not null default '',
  basis text not null default '',
  start_on date not null default current_date,
  review_due date,
  status text not null default 'draft' check (status in ('draft','active','monitoring','completed')),
  responsible_profile_id uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prevention_routes_case_group_fkey foreign key (case_id,group_id)
    references okpt.prevention_cases(id,group_id) on delete cascade,
  constraint prevention_routes_id_group_unique unique (id,group_id)
);
create index if not exists prevention_routes_group_status_idx
  on okpt.prevention_routes(group_id,status,start_on desc);
create index if not exists prevention_routes_case_idx on okpt.prevention_routes(case_id);

create table if not exists okpt.prevention_route_steps (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null,
  group_id uuid not null,
  step_no integer not null check (step_no>0),
  stage_code text not null check (stage_code in (
    'assessment','goal_setting','individual_work','family_work',
    'group_work','specialist_support','monitoring','evaluation'
  )),
  action_title text not null,
  responsible text not null default '',
  due_on date,
  expected_result text not null default '',
  status text not null default 'planned'
    check (status in ('planned','in_progress','completed','cancelled')),
  completed_on date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prevention_route_steps_route_group_fkey foreign key (route_id,group_id)
    references okpt.prevention_routes(id,group_id) on delete cascade,
  constraint prevention_route_steps_route_step_unique unique (route_id,step_no)
);
create index if not exists prevention_route_steps_route_idx
  on okpt.prevention_route_steps(route_id,step_no);
comment on table okpt.prevention_routes is 'Individual prevention work route linked to a protected prevention case.';
comment on table okpt.prevention_route_steps is 'Stages and actions of an individual prevention route; access follows prevention case scope.';

alter table okpt.prevention_routes enable row level security;
alter table okpt.prevention_route_steps enable row level security;

drop policy if exists prevention_routes_read_scope on okpt.prevention_routes;
create policy prevention_routes_read_scope on okpt.prevention_routes
for select to authenticated using (okpt_private.can_manage_prevention(group_id));
drop policy if exists prevention_routes_insert_scope on okpt.prevention_routes;
create policy prevention_routes_insert_scope on okpt.prevention_routes
for insert to authenticated with check (
  created_by=auth.uid() and updated_by=auth.uid() and responsible_profile_id=auth.uid()
  and okpt_private.can_manage_prevention(group_id)
);
drop policy if exists prevention_routes_update_scope on okpt.prevention_routes;
create policy prevention_routes_update_scope on okpt.prevention_routes
for update to authenticated using (okpt_private.can_manage_prevention(group_id))
with check (updated_by=auth.uid() and okpt_private.can_manage_prevention(group_id));

drop policy if exists prevention_route_steps_read_scope on okpt.prevention_route_steps;
create policy prevention_route_steps_read_scope on okpt.prevention_route_steps
for select to authenticated using (okpt_private.can_manage_prevention(group_id));
drop policy if exists prevention_route_steps_insert_scope on okpt.prevention_route_steps;
create policy prevention_route_steps_insert_scope on okpt.prevention_route_steps
for insert to authenticated with check (okpt_private.can_manage_prevention(group_id));
drop policy if exists prevention_route_steps_update_scope on okpt.prevention_route_steps;
create policy prevention_route_steps_update_scope on okpt.prevention_route_steps
for update to authenticated using (okpt_private.can_manage_prevention(group_id))
with check (okpt_private.can_manage_prevention(group_id));

create or replace function okpt_private.audit_monitoring_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into okpt.audit_events(actor_id,table_name,record_id,action)
  values(auth.uid(),tg_table_name,coalesce(new.id,old.id),tg_op);
  return coalesce(new,old);
end
$$;

drop trigger if exists test_monitoring_sessions_audit on okpt.test_monitoring_sessions;
create trigger test_monitoring_sessions_audit after insert or update on okpt.test_monitoring_sessions
for each row execute function okpt_private.audit_monitoring_change();
drop trigger if exists test_monitoring_indicators_audit on okpt.test_monitoring_indicators;
create trigger test_monitoring_indicators_audit after insert or update on okpt.test_monitoring_indicators
for each row execute function okpt_private.audit_monitoring_change();
drop trigger if exists prevention_routes_audit on okpt.prevention_routes;
create trigger prevention_routes_audit after insert or update on okpt.prevention_routes
for each row execute function okpt_private.audit_prevention_change();
drop trigger if exists prevention_route_steps_audit on okpt.prevention_route_steps;
create trigger prevention_route_steps_audit after insert or update on okpt.prevention_route_steps
for each row execute function okpt_private.audit_monitoring_change();

grant usage on schema okpt to authenticated;
grant execute on function okpt_private.can_view_monitoring_group(uuid) to authenticated;
grant execute on function okpt_private.can_manage_monitoring() to authenticated;
grant select,insert,update on okpt.test_monitoring_sessions to authenticated;
grant select,insert,update on okpt.test_monitoring_indicators to authenticated;
grant select,insert,update on okpt.prevention_routes to authenticated;
grant select,insert,update on okpt.prevention_route_steps to authenticated;

revoke all on okpt.test_monitoring_sessions from anon;
revoke all on okpt.test_monitoring_indicators from anon;
revoke all on okpt.prevention_routes from anon;
revoke all on okpt.prevention_route_steps from anon;

commit;
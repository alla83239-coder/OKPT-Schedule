begin;

create table if not exists okpt.prevention_communication_hours (
 id uuid primary key default gen_random_uuid(),
 academic_year text not null default '2026–2027',
 month_start date not null check (extract(day from month_start)=1),
 scheduled_on date,
 scope_type text not null default 'college' check (scope_type in ('college','department','group')),
 department_id uuid references okpt.departments(id) on delete restrict,
 group_id uuid references okpt.study_groups(id) on delete restrict,
 target_group_ids uuid[] not null default '{}'::uuid[],
 direction_code text not null check (direction_code in (
  'adaptation','digital_safety','bullying_conflict','legal_literacy','substance_use',
  'emotional_wellbeing','personal_boundaries','crisis_help_seeking',
  'manipulation_recruitment','summer_safety'
 )),
 title text not null,
 purpose text not null default '',
 outline text not null default '',
 format text not null default 'Час общения',
 duration_minutes integer not null default 45 check (duration_minutes between 15 and 180),
 audience_note text not null default 'Все учебные группы',
 course_adaptation text not null default '',
 responsible_roles text[] not null default '{}'::text[],
 expected_result text not null default '',
 source_id text not null default '',
 source_url text not null default '',
 material_url text not null default '',
 status text not null default 'draft' check (status in ('draft','approved','archived')),
 approved_by uuid references okpt.profiles(id) on delete set null,
 approved_at timestamptz,
 created_by uuid references okpt.profiles(id) on delete set null,
 updated_by uuid references okpt.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint prevention_communication_scope_check check (
  (scope_type='college' and department_id is null and group_id is null)
  or (scope_type='department' and department_id is not null and group_id is null)
  or (scope_type='group' and department_id is not null and group_id is not null)
 ),
 constraint prevention_communication_scheduled_month_check check (
  scheduled_on is null or date_trunc('month',scheduled_on)::date=month_start
 ),
 constraint prevention_communication_unique_title_month unique(academic_year,month_start,direction_code,title)
);
create index if not exists prevention_communication_month_idx
 on okpt.prevention_communication_hours(academic_year,month_start,status);
create index if not exists prevention_communication_scope_idx
 on okpt.prevention_communication_hours(scope_type,department_id,group_id);

create table if not exists okpt.prevention_communication_deliveries (
 id uuid primary key default gen_random_uuid(),
 hour_id uuid not null references okpt.prevention_communication_hours(id) on delete cascade,
 group_id uuid not null references okpt.study_groups(id) on delete restrict,
 status text not null default 'planned' check (status in ('planned','completed','rescheduled','not_held')),
 actual_on date,
 eligible_count integer not null default 0 check (eligible_count>=0),
 participants_count integer not null default 0 check (participants_count>=0 and participants_count<=eligible_count),
 format_used text not null default '',
 result_summary text not null default '',
 difficulties text not null default '',
 support_requested text not null default '',
 reported_by uuid references okpt.profiles(id) on delete set null,
 created_by uuid references okpt.profiles(id) on delete set null,
 updated_by uuid references okpt.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint prevention_communication_delivery_hour_group_unique unique(hour_id,group_id),
 constraint prevention_communication_delivery_date_check check (status<>'completed' or actual_on is not null)
);
create index if not exists prevention_communication_deliveries_group_idx
 on okpt.prevention_communication_deliveries(group_id,actual_on desc);
create index if not exists prevention_communication_deliveries_hour_idx
 on okpt.prevention_communication_deliveries(hour_id,status);

create table if not exists okpt.prevention_monthly_reports (
 id uuid primary key default gen_random_uuid(),
 academic_year text not null default '2026–2027',
 report_month date not null check (extract(day from report_month)=1),
 scope_type text not null check (scope_type in ('college','department','group')),
 department_id uuid references okpt.departments(id) on delete restrict,
 group_id uuid references okpt.study_groups(id) on delete restrict,
 author_id uuid not null references okpt.profiles(id) on delete restrict,
 author_role text not null check (author_role in (
  'admin','department_head','department_curator','deputy_director_education',
  'pedagogical_psychologist','pedagogical_organizer','class_leader','social_pedagogue'
 )),
 author_name text not null default '',
 planned_hours_count integer not null default 0 check (planned_hours_count>=0),
 completed_hours_count integer not null default 0 check (completed_hours_count>=0),
 other_activities_count integer not null default 0 check (other_activities_count>=0),
 participants_count integer not null default 0 check (participants_count>=0),
 parents_reached_count integer not null default 0 check (parents_reached_count>=0),
 work_summary text not null default '',
 positive_dynamics text not null default '',
 difficulties text not null default '',
 support_requested text not null default '',
 next_month_plan text not null default '',
 status text not null default 'draft' check (status in ('draft','submitted','returned','accepted')),
 submitted_at timestamptz,
 reviewer_id uuid references okpt.profiles(id) on delete set null,
 reviewed_at timestamptz,
 review_note text not null default '',
 created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
 updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint prevention_monthly_report_scope_check check (
  (scope_type='college' and department_id is null and group_id is null)
  or (scope_type='department' and department_id is not null and group_id is null)
  or (scope_type='group' and department_id is not null and group_id is not null)
 ),
 constraint prevention_monthly_report_hours_check check (completed_hours_count<=planned_hours_count or planned_hours_count=0)
);
create unique index if not exists prevention_monthly_report_author_month_scope_uidx
 on okpt.prevention_monthly_reports(
  author_id,report_month,scope_type,
  coalesce(department_id,'00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(group_id,'00000000-0000-0000-0000-000000000000'::uuid)
);
create index if not exists prevention_monthly_reports_month_scope_idx
 on okpt.prevention_monthly_reports(report_month,scope_type,status);

create table if not exists okpt.prevention_monthly_report_directions (
 report_id uuid not null references okpt.prevention_monthly_reports(id) on delete cascade,
 direction_code text not null check (direction_code in (
  'adaptation','digital_safety','bullying_conflict','legal_literacy','substance_use',
  'emotional_wellbeing','personal_boundaries','crisis_help_seeking',
  'manipulation_recruitment','summer_safety','family_support','other'
 )),
 activities_count integer not null default 0 check (activities_count>=0),
 participants_count integer not null default 0 check (participants_count>=0),
 outcome_summary text not null default '',
 primary key(report_id,direction_code)
);

comment on table okpt.prevention_communication_hours is
 'Centrally planned monthly prevention communication hours. Draft templates are not evidence that an event was held. No student-level case details.';
comment on table okpt.prevention_communication_deliveries is
 'Per-group delivery record for a centrally planned prevention communication hour. Contains counts and aggregated results only; no student names or diagnoses.';
comment on table okpt.prevention_monthly_reports is
 'Monthly aggregate prevention and educational-work reports by class leaders and responsible staff. Do not enter student names, diagnoses, individual test outcomes or case details.';
comment on table okpt.prevention_monthly_report_directions is
 'Monthly report breakdown by prevention direction; aggregate counts and non-identifying outcomes only.';

create or replace function okpt_private.can_view_prevention_communication_hour(
 p_scope_type text,p_department_id uuid,p_group_id uuid,p_target_group_ids uuid[]
)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (
  select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true and (
   p.role in ('admin','deputy_director_education','social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
   or (p.role in ('department_head','department_curator') and
     (p_scope_type='college' or p.department_id=p_department_id))
   or (p.role='class_leader' and exists (
     select 1 from okpt.study_groups g
     where g.is_active=true and okpt_private.can_access_group(g.id)
       and (p_scope_type='college'
         or (p_scope_type='department' and g.department_id=p_department_id)
         or (p_scope_type='group' and g.id=p_group_id))
       and (coalesce(cardinality(p_target_group_ids),0)=0 or g.id=any(p_target_group_ids))
   ))
  )
 )
$$;

create or replace function okpt_private.can_manage_prevention_communication_hour(
 p_scope_type text,p_department_id uuid,p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (
  select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true and (
   p.role in ('admin','deputy_director_education','social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
   or (p.role in ('department_head','department_curator')
     and p_scope_type in ('department','group')
     and p_department_id is not null and p.department_id=p_department_id)
  )
 )
$$;

create or replace function okpt_private.can_approve_prevention_communication_hour()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true
    and p.role in ('admin','deputy_director_education'))
$$;

create or replace function okpt_private.can_view_prevention_monthly_report(
 p_author_id uuid,p_author_role text,p_scope_type text,p_department_id uuid,p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (
  select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true and (
   p.role in ('admin','deputy_director_education')
   or p.id=p_author_id
   or (p.role in ('department_head','department_curator')
     and p_department_id is not null and p.department_id=p_department_id)
   or (p.role='class_leader' and p_scope_type='group'
     and p_group_id is not null and okpt_private.can_access_group(p_group_id))
  )
 )
$$;

create or replace function okpt_private.can_manage_prevention_monthly_report(
 p_author_id uuid,p_author_role text,p_scope_type text,p_department_id uuid,p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (
  select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true
    and p.id=p_author_id and p.role=p_author_role
    and (
     (p.role in ('admin','deputy_director_education') and p_scope_type='college')
     or (p.role in ('social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
       and ((p_scope_type='college' and p.department_id is null)
         or (p_scope_type='department' and p.department_id is not null and p.department_id=p_department_id)))
     or (p.role in ('department_head','department_curator')
       and p_scope_type='department' and p.department_id is not null and p.department_id=p_department_id)
     or (p.role='class_leader' and p_scope_type='group'
       and p_group_id is not null and okpt_private.can_access_group(p_group_id))
    )
 )
$$;

create or replace function okpt_private.can_review_prevention_monthly_report(
 p_scope_type text,p_department_id uuid,p_group_id uuid
)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists (
  select 1 from okpt.profiles p
  where p.id=auth.uid() and p.is_active=true and (
   p.role in ('admin','deputy_director_education')
   or (p.role in ('department_head','department_curator')
     and p_department_id is not null and p.department_id=p_department_id
     and p_scope_type in ('group','department'))
  )
 )
$$;

create or replace function okpt_private.validate_prevention_communication_hour()
returns trigger language plpgsql set search_path = '' as $$
declare v_group_id uuid; v_department_id uuid;
begin
 if new.scheduled_on is not null and date_trunc('month',new.scheduled_on)::date<>new.month_start then
  raise exception 'Дата проведения должна относиться к выбранному месяцу';
 end if;
 if new.scope_type='group' then
  select department_id into v_department_id from okpt.study_groups where id=new.group_id and is_active=true;
  if not found or v_department_id is distinct from new.department_id then
   raise exception 'Учебная группа не относится к выбранному отделению или неактивна';
  end if;
  if cardinality(new.target_group_ids)>0 and exists(select 1 from unnest(new.target_group_ids) x where x<>new.group_id) then
   raise exception 'Час для одной учебной группы не может назначаться другим группам';
  end if;
 else
  for v_group_id in select distinct unnest(coalesce(new.target_group_ids,'{}'::uuid[]))
  loop
   select department_id into v_department_id from okpt.study_groups where id=v_group_id and is_active=true;
   if not found then raise exception 'В выборе есть неактивная или неизвестная группа'; end if;
   if new.scope_type='department' and v_department_id is distinct from new.department_id then
    raise exception 'Выбранная группа не относится к указанному отделению';
   end if;
  end loop;
 end if;
 if new.status='approved' and not okpt_private.can_approve_prevention_communication_hour() then
  raise exception 'Утверждать централизованные часы общения может только администратор или заместитель директора по ВР';
 end if;
 if tg_op='UPDATE' and old.status='approved' and not okpt_private.can_approve_prevention_communication_hour() then
  raise exception 'Утверждённое расписание может изменять только администратор или заместитель директора по ВР';
 end if;
 if new.status='approved' then
  new.approved_by:=auth.uid(); new.approved_at:=coalesce(new.approved_at,now());
 else
  new.approved_by:=null; new.approved_at:=null;
 end if;
 new.updated_by:=auth.uid(); new.updated_at:=now();
 return new;
end
$$;
drop trigger if exists prevention_communication_hour_validate on okpt.prevention_communication_hours;
create trigger prevention_communication_hour_validate
before insert or update on okpt.prevention_communication_hours
for each row execute function okpt_private.validate_prevention_communication_hour();

create or replace function okpt_private.validate_prevention_monthly_report()
returns trigger language plpgsql set search_path = '' as $$
declare v_role text; v_name text;
begin
 select role,full_name into v_role,v_name from okpt.profiles
 where id=auth.uid() and is_active=true;
 if not found then raise exception 'Активный профиль сотрудника не найден'; end if;
 if tg_op='INSERT' then
  if new.author_id<>auth.uid() or new.author_role<>v_role then
   raise exception 'Отчёт можно создать только от имени текущего сотрудника и его роли';
  end if;
  new.author_name:=v_name; new.created_by:=auth.uid();
 else
  if new.author_id<>old.author_id or new.author_role<>old.author_role then
   raise exception 'Автор и роль отчёта неизменяемы';
  end if;
  if new.status in ('accepted','returned') and not okpt_private.can_review_prevention_monthly_report(new.scope_type,new.department_id,new.group_id) then
   raise exception 'Нет полномочий для проверки отчёта';
  end if;
  if new.author_id=auth.uid() and old.status not in ('draft','returned') then
   raise exception 'После отправки отчёт можно изменить только после возврата на доработку';
  end if;
 end if;
 if new.scope_type='college' and (new.department_id is not null or new.group_id is not null) then
  raise exception 'Для отчёта уровня колледжа не указываются отделение и группа';
 elsif new.scope_type='department' and (new.department_id is null or new.group_id is not null) then
  raise exception 'Для отчёта отделения укажи только отделение';
 elsif new.scope_type='group' and (new.department_id is null or new.group_id is null) then
  raise exception 'Для отчёта группы укажи отделение и учебную группу';
 end if;
 if new.status='submitted' and new.submitted_at is null then new.submitted_at:=now(); end if;
 if new.status in ('accepted','returned') then new.reviewer_id:=auth.uid(); new.reviewed_at:=now(); end if;
 new.updated_by:=auth.uid(); new.updated_at:=now();
 return new;
end
$$;
drop trigger if exists prevention_monthly_report_validate on okpt.prevention_monthly_reports;
create trigger prevention_monthly_report_validate
before insert or update on okpt.prevention_monthly_reports
for each row execute function okpt_private.validate_prevention_monthly_report();

alter table okpt.prevention_communication_hours enable row level security;
alter table okpt.prevention_communication_deliveries enable row level security;
alter table okpt.prevention_monthly_reports enable row level security;
alter table okpt.prevention_monthly_report_directions enable row level security;

drop policy if exists prevention_communication_hours_read_scope on okpt.prevention_communication_hours;
create policy prevention_communication_hours_read_scope on okpt.prevention_communication_hours
for select to authenticated using (
 okpt_private.can_view_prevention_communication_hour(scope_type,department_id,group_id,target_group_ids)
);
drop policy if exists prevention_communication_hours_insert_scope on okpt.prevention_communication_hours;
create policy prevention_communication_hours_insert_scope on okpt.prevention_communication_hours
for insert to authenticated with check (
 created_by=auth.uid()
 and okpt_private.can_manage_prevention_communication_hour(scope_type,department_id,group_id)
 and (status<>'approved' or okpt_private.can_approve_prevention_communication_hour())
);
drop policy if exists prevention_communication_hours_update_scope on okpt.prevention_communication_hours;
create policy prevention_communication_hours_update_scope on okpt.prevention_communication_hours
for update to authenticated using (
 okpt_private.can_manage_prevention_communication_hour(scope_type,department_id,group_id)
) with check (
 updated_by=auth.uid()
 and okpt_private.can_manage_prevention_communication_hour(scope_type,department_id,group_id)
 and (status<>'approved' or okpt_private.can_approve_prevention_communication_hour())
);

drop policy if exists prevention_communication_deliveries_read_scope on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_read_scope on okpt.prevention_communication_deliveries
for select to authenticated using (
 okpt_private.can_access_group(group_id)
 and exists (
  select 1 from okpt.prevention_communication_hours h
  where h.id=hour_id
   and (h.scope_type='college'
     or (h.scope_type='department' and h.department_id=(select g.department_id from okpt.study_groups g where g.id=group_id))
     or (h.scope_type='group' and h.group_id=group_id))
   and (cardinality(h.target_group_ids)=0 or group_id=any(h.target_group_ids))
 )
);
drop policy if exists prevention_communication_deliveries_insert_scope on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_insert_scope on okpt.prevention_communication_deliveries
for insert to authenticated with check (
 created_by=auth.uid() and reported_by=auth.uid()
 and okpt_private.can_access_group(group_id)
 and exists (
  select 1 from okpt.prevention_communication_hours h
  where h.id=hour_id and h.status='approved'
   and (h.scope_type='college'
     or (h.scope_type='department' and h.department_id=(select g.department_id from okpt.study_groups g where g.id=group_id))
     or (h.scope_type='group' and h.group_id=group_id))
   and (cardinality(h.target_group_ids)=0 or group_id=any(h.target_group_ids))
 )
);
drop policy if exists prevention_communication_deliveries_update_scope on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_update_scope on okpt.prevention_communication_deliveries
for update to authenticated using (
 okpt_private.can_access_group(group_id)
) with check (updated_by=auth.uid() and okpt_private.can_access_group(group_id));

drop policy if exists prevention_monthly_reports_read_scope on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_read_scope on okpt.prevention_monthly_reports
for select to authenticated using (
 okpt_private.can_view_prevention_monthly_report(author_id,author_role,scope_type,department_id,group_id)
);
drop policy if exists prevention_monthly_reports_insert_scope on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_insert_scope on okpt.prevention_monthly_reports
for insert to authenticated with check (
 author_id=auth.uid() and created_by=auth.uid()
 and okpt_private.can_manage_prevention_monthly_report(author_id,author_role,scope_type,department_id,group_id)
 and status in ('draft','submitted')
);
drop policy if exists prevention_monthly_reports_update_author on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_update_author on okpt.prevention_monthly_reports
for update to authenticated using (author_id=auth.uid() and status in ('draft','returned'))
with check (author_id=auth.uid() and updated_by=auth.uid() and status in ('draft','submitted'));
drop policy if exists prevention_monthly_reports_review_scope on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_review_scope on okpt.prevention_monthly_reports
for update to authenticated using (
 status='submitted' and okpt_private.can_review_prevention_monthly_report(scope_type,department_id,group_id)
) with check (
 status in ('accepted','returned')
 and okpt_private.can_review_prevention_monthly_report(scope_type,department_id,group_id)
);

drop policy if exists prevention_monthly_directions_read_scope on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_read_scope on okpt.prevention_monthly_report_directions
for select to authenticated using (
 exists (select 1 from okpt.prevention_monthly_reports r
  where r.id=report_id
   and okpt_private.can_view_prevention_monthly_report(r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id))
);
drop policy if exists prevention_monthly_directions_insert_scope on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_insert_scope on okpt.prevention_monthly_report_directions
for insert to authenticated with check (
 exists (select 1 from okpt.prevention_monthly_reports r
  where r.id=report_id and r.author_id=auth.uid() and r.status in ('draft','returned')
   and okpt_private.can_manage_prevention_monthly_report(r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id))
);
drop policy if exists prevention_monthly_directions_update_scope on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_update_scope on okpt.prevention_monthly_report_directions
for update to authenticated using (
 exists (select 1 from okpt.prevention_monthly_reports r
  where r.id=report_id and r.author_id=auth.uid() and r.status in ('draft','returned'))
) with check (
 exists (select 1 from okpt.prevention_monthly_reports r
  where r.id=report_id and r.author_id=auth.uid() and r.status in ('draft','returned'))
);
drop policy if exists prevention_monthly_directions_delete_scope on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_delete_scope on okpt.prevention_monthly_report_directions
for delete to authenticated using (
 exists (select 1 from okpt.prevention_monthly_reports r
  where r.id=report_id and r.author_id=auth.uid() and r.status in ('draft','returned'))
);

create or replace function okpt_private.audit_prevention_monthly_workspace_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into okpt.audit_events(actor_id,table_name,record_id,action)
 values(auth.uid(),tg_table_name,coalesce(new.id,old.id),tg_op);
 return coalesce(new,old);
end
$$;
drop trigger if exists prevention_communication_hours_audit on okpt.prevention_communication_hours;
create trigger prevention_communication_hours_audit after insert or update on okpt.prevention_communication_hours
for each row execute function okpt_private.audit_prevention_monthly_workspace_change();
drop trigger if exists prevention_communication_deliveries_audit on okpt.prevention_communication_deliveries;
create trigger prevention_communication_deliveries_audit after insert or update on okpt.prevention_communication_deliveries
for each row execute function okpt_private.audit_prevention_monthly_workspace_change();
drop trigger if exists prevention_monthly_reports_audit on okpt.prevention_monthly_reports;
create trigger prevention_monthly_reports_audit after insert or update on okpt.prevention_monthly_reports
for each row execute function okpt_private.audit_prevention_monthly_workspace_change();

grant usage on schema okpt to authenticated;
grant select,insert,update on okpt.prevention_communication_hours to authenticated;
grant select,insert,update on okpt.prevention_communication_deliveries to authenticated;
grant select,insert,update on okpt.prevention_monthly_reports to authenticated;
grant select,insert,update,delete on okpt.prevention_monthly_report_directions to authenticated;
grant execute on function okpt_private.can_view_prevention_communication_hour(text,uuid,uuid,uuid[]) to authenticated;
grant execute on function okpt_private.can_manage_prevention_communication_hour(text,uuid,uuid) to authenticated;
grant execute on function okpt_private.can_approve_prevention_communication_hour() to authenticated;
grant execute on function okpt_private.can_view_prevention_monthly_report(uuid,text,text,uuid,uuid) to authenticated;
grant execute on function okpt_private.can_manage_prevention_monthly_report(uuid,text,text,uuid,uuid) to authenticated;
grant execute on function okpt_private.can_review_prevention_monthly_report(text,uuid,uuid) to authenticated;
revoke all on okpt.prevention_communication_hours from anon;
revoke all on okpt.prevention_communication_deliveries from anon;
revoke all on okpt.prevention_monthly_reports from anon;
revoke all on okpt.prevention_monthly_report_directions from anon;

insert into okpt.prevention_communication_hours
 (academic_year,month_start,scope_type,direction_code,title,purpose,outline,format,duration_minutes,
  audience_note,course_adaptation,responsible_roles,expected_result,source_id,source_url,status)
values
 ('2026–2027',date '2026-09-01','college','adaptation',
  'Мы — часть колледжа: адаптация, чувство принадлежности и помощь',
  'Помочь первокурсникам освоиться в образовательной среде и знать, к кому обращаться.',
  'Правила уважительного взаимодействия; безопасная группа; значимые взрослые и службы колледжа; как попросить о помощи; разбор типичных учебных и бытовых ситуаций.',
  'Час общения с интерактивной картой ресурсов колледжа',45,'Все учебные группы; усиленный акцент для первокурсников',
  '1 курс: адаптация, наставник, правила и ресурсы колледжа. 2–4 курсы: взаимопомощь и поддержка новых групп.',
  array['Классный руководитель','Куратор отделения','Социальный педагог','Педагог-психолог'],
  'Обучающиеся знают доступные каналы поддержки и правила безопасного взаимодействия.',
  'navigator-2026','https://mgppu.ru/about/publications/deviant_behaviour/2026','draft'),
 ('2026–2027',date '2026-10-01','college','digital_safety',
  'Цифровая безопасность: личные данные, мошенничество и кибербуллинг',
  'Развивать навыки безопасного поведения в сети и обращения за помощью.',
  'Персональные данные и цифровой след; фишинг и мошеннические сценарии; кибербуллинг; сохранение доказательств без распространения травмирующего контента; куда сообщить о проблеме.',
  'Практикум с кейсами и алгоритмами',45,'Все учебные группы',
  '1 курс: цифровая гигиена и безопасность аккаунта. 2–4 курсы: финансовая безопасность и профессиональная репутация.',
  array['Классный руководитель','Педагог-организатор','Педагог-психолог'],
  'Обучающиеся могут назвать основные цифровые риски и алгоритм обращения за помощью.',
  'profilaktika55','https://профилактика55.рф','draft'),
 ('2026–2027',date '2026-11-01','college','bullying_conflict',
  'Конфликт без травли: уважение, личные границы и восстановительный диалог',
  'Предупреждать травлю и укреплять культуру ненасильственного взаимодействия.',
  'Различие конфликта и систематической травли; роль свидетелей; безопасное обращение к взрослому; уважительное общение; добровольные восстановительные практики только там, где они безопасны.',
  'Медиативная игра и групповая дискуссия',45,'Все учебные группы',
  '1 курс: правила группы и безопасное включение. 2–4 курсы: ответственность в коллективе и профессиональная коммуникация.',
  array['Классный руководитель','Социальный педагог','Педагог-психолог'],
  'Обучающиеся различают конфликт и травлю, знают безопасные способы обращения за помощью.',
  'profilaktika55','https://профилактика55.рф','draft'),
 ('2026–2027',date '2026-12-01','college','legal_literacy',
  'Права, обязанности и ответственность: как принимать безопасные решения',
  'Повышать правовую грамотность и готовность действовать в правовом поле.',
  'Права и обязанности обучающихся; ответственность за действия в реальной и цифровой среде; защита чести и достоинства; безопасные способы сообщить о нарушении.',
  'Разбор практических ситуаций и правовой квиз',45,'Все учебные группы',
  '1 курс: базовые права и обязанности в колледже. 2–4 курсы: правовые последствия в трудовой и цифровой среде.',
  array['Классный руководитель','Социальный педагог','Педагог-организатор'],
  'Обучающиеся ориентируются в базовых правах, обязанностях и каналах правовой помощи.',
  'talks-spo','https://разговорыоважном.рф','draft'),
 ('2026–2027',date '2027-01-01','college','substance_use',
  'Здоровые привычки и профилактика ПАВ: мифы, влияние, поддержка',
  'Формировать ответственное отношение к здоровью и критическое отношение к мифам о ПАВ.',
  'Факторы защиты; влияние группового давления; мифы о «безопасных» веществах; навыки отказа; как получить консультацию без публичного обсуждения личной ситуации.',
  'Интерактивная дискуссия и работа с мифами',45,'Все учебные группы',
  '1 курс: навыки отказа и поиск поддержки. 2–4 курсы: самостоятельная ответственность за здоровье и безопасность в профессиональной среде.',
  array['Классный руководитель','Педагог-психолог','Социальный педагог'],
  'Обучающиеся понимают факторы защиты и знают, куда обратиться за профессиональной помощью.',
  'antimeow','https://t.me/antimeowproject','draft'),
 ('2026–2027',date '2027-02-01','college','emotional_wellbeing',
  'Эмоциональная грамотность: стресс, саморегуляция и обращение за помощью',
  'Развивать умение распознавать эмоциональное напряжение и обращаться за поддержкой.',
  'Словарь эмоций; телесные и поведенческие сигналы напряжения; безопасные способы саморегуляции; поддерживающая коммуникация; маршруты помощи в колледже.',
  'Практикум с упражнениями и рефлексией',45,'Все учебные группы',
  '1 курс: освоение новых условий и учебный стресс. 2–4 курсы: стресс практики, экзаменов, работы и перехода к самостоятельной жизни.',
  array['Классный руководитель','Педагог-психолог'],
  'Обучающиеся называют способы саморегуляции и знают доступные каналы психологической помощи.',
  'antimeow','https://t.me/antimeowproject','draft'),
 ('2026–2027',date '2027-03-01','college','personal_boundaries',
  'Личные границы и отношения без давления',
  'Укреплять навыки уважительного взаимодействия и распознавания принуждения.',
  'Личные границы; согласие и уважение; давление и манипуляции; безопасное прекращение нежелательного контакта; поддержка сверстника и обращение к специалисту.',
  'Тренинг ситуационных решений',45,'Все учебные группы; сценарии адаптируются по возрасту',
  '1 курс: коммуникация и чувство безопасности. 2–4 курсы: отношения, профессиональная этика и ответственность.',
  array['Классный руководитель','Педагог-психолог','Социальный педагог'],
  'Обучающиеся умеют обозначать границы и знают, как безопасно сообщить о принуждении.',
  'navigator-2026','https://mgppu.ru/about/publications/deviant_behaviour/2026','draft'),
 ('2026–2027',date '2027-04-01','college','crisis_help_seeking',
  'Когда нужна помощь: как заметить кризис и не оставлять человека одного',
  'Повышать грамотность обращения за помощью при сильном эмоциональном неблагополучии.',
  'Как заметить, что человеку тяжело; как спокойно спросить и выслушать; почему нельзя обещать абсолютную тайну; к кому передать сигнал; действия взрослого при непосредственной угрозе.',
  'Информационный час и разбор безопасных сценариев',45,'Все учебные группы; без описания способов самоповреждения и травмирующих деталей',
  '1 курс: кому доверять в колледже. 2–4 курсы: поддержка сверстников без роли консультанта и своевременное подключение специалистов.',
  array['Классный руководитель','Педагог-психолог','Социальный педагог'],
  'Обучающиеся знают, как обратиться за помощью для себя или сверстника.',
  'navigator-2026','https://mgppu.ru/about/publications/deviant_behaviour/2026','draft'),
 ('2026–2027',date '2027-05-01','college','manipulation_recruitment',
  'Критическое мышление и защита от манипуляций и опасного вовлечения',
  'Развивать критическое мышление и навыки распознавания обмана, давления и опасного вовлечения.',
  'Проверка источников; признаки манипулятивных предложений; мошенничество и принуждение; ответственность за цифровые действия; алгоритмы обращения за помощью.',
  'Практикум по проверке информации и ситуационным кейсам',45,'Все учебные группы',
  '1 курс: проверка информации и цифровые обещания. 2–4 курсы: финансовые схемы, трудовое мошенничество и безопасный профессиональный выбор.',
  array['Классный руководитель','Педагог-организатор','Социальный педагог'],
  'Обучающиеся могут проверить сомнительное предложение и знают, как прекратить опасное взаимодействие.',
  'navigator-2026','https://mgppu.ru/about/publications/deviant_behaviour/2026','draft'),
 ('2026–2027',date '2027-06-01','college','summer_safety',
  'Летняя безопасность, ответственная занятость и безопасный досуг',
  'Закрепить навыки ответственного поведения в период летней занятости, практики и отдыха.',
  'Безопасность на транспорте и в общественных местах; цифровые риски и мошенничество; трудовые права молодых работников; безопасный досуг и доступные службы помощи.',
  'Практический час с чек-листом летней безопасности',45,'Все учебные группы',
  '1 курс: безопасный досуг и интернет. 2–4 курсы: трудовые права, практика, подработка и безопасность на рабочем месте.',
  array['Классный руководитель','Педагог-организатор','Педагог-психолог'],
  'Обучающиеся знают основные меры безопасности и источники помощи в период каникул.',
  'profilaktika55','https://профилактика55.рф','draft')
on conflict (academic_year,month_start,direction_code,title) do nothing;

commit;
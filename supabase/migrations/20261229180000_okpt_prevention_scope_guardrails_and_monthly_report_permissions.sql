begin;

create or replace function okpt_private.can_manage_prevention_communication_hour(
 p_scope_type text,p_department_id uuid,p_group_id uuid
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select exists (
  select 1
  from okpt.profiles p
  where p.id=auth.uid()
    and p.is_active=true
    and (
      p.role in (
        'admin','deputy_director_education',
        'social_pedagogue','pedagogical_psychologist','pedagogical_organizer'
      )
      or (
        p.role in ('department_head','department_curator')
        and p_scope_type in ('department','group')
        and p_department_id is not null
        and p.department_id=p_department_id
      )
    )
    and (
      (p_scope_type='college' and p_department_id is null and p_group_id is null)
      or (p_scope_type='department' and p_department_id is not null and p_group_id is null)
      or (
        p_scope_type='group'
        and p_department_id is not null
        and p_group_id is not null
        and exists (
          select 1 from okpt.study_groups g
          where g.id=p_group_id
            and g.department_id=p_department_id
            and g.is_active=true
        )
      )
    )
 )
$$;

create or replace function okpt_private.can_view_prevention_communication_delivery(
 p_hour_id uuid,p_group_id uuid
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select exists (
  select 1
  from okpt.prevention_communication_hours h
  join okpt.study_groups g on g.id=p_group_id and g.is_active=true
  where h.id=p_hour_id
    and okpt_private.can_access_group(g.id)
    and (
      h.scope_type='college'
      or (h.scope_type='department' and h.department_id=g.department_id)
      or (h.scope_type='group' and h.group_id=g.id)
    )
    and (
      coalesce(cardinality(h.target_group_ids),0)=0
      or g.id=any(h.target_group_ids)
    )
 )
$$;

create or replace function okpt_private.can_manage_prevention_communication_delivery(
 p_hour_id uuid,p_group_id uuid
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select exists (
  select 1
  from okpt.prevention_communication_hours h
  join okpt.study_groups g on g.id=p_group_id and g.is_active=true
  where h.id=p_hour_id
    and h.status='approved'
    and okpt_private.can_access_group(g.id)
    and (
      h.scope_type='college'
      or (h.scope_type='department' and h.department_id=g.department_id)
      or (h.scope_type='group' and h.group_id=g.id)
    )
    and (
      coalesce(cardinality(h.target_group_ids),0)=0
      or g.id=any(h.target_group_ids)
    )
 )
$$;

grant execute on function okpt_private.can_view_prevention_communication_delivery(uuid,uuid) to authenticated;
grant execute on function okpt_private.can_manage_prevention_communication_delivery(uuid,uuid) to authenticated;

drop policy if exists prevention_communication_deliveries_insert_scope
 on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_insert_scope
 on okpt.prevention_communication_deliveries
 for insert to authenticated
 with check (
  created_by=auth.uid()
  and reported_by=auth.uid()
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
 );

drop policy if exists prevention_communication_deliveries_read_scope
 on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_read_scope
 on okpt.prevention_communication_deliveries
 for select to authenticated
 using (okpt_private.can_view_prevention_communication_delivery(hour_id,group_id));

drop policy if exists prevention_communication_deliveries_update_scope
 on okpt.prevention_communication_deliveries;
create policy prevention_communication_deliveries_update_scope
 on okpt.prevention_communication_deliveries
 for update to authenticated
 using (okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id))
 with check (
  updated_by=auth.uid()
  and reported_by=auth.uid()
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
 );

drop policy if exists prevention_monthly_reports_update_author
 on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_update_author
 on okpt.prevention_monthly_reports
 for update to authenticated
 using (
  author_id=auth.uid()
  and status in ('draft','returned')
  and okpt_private.can_manage_prevention_monthly_report(
    author_id,author_role,scope_type,department_id,group_id
  )
 )
 with check (
  author_id=auth.uid()
  and updated_by=auth.uid()
  and status in ('draft','submitted')
  and okpt_private.can_manage_prevention_monthly_report(
    author_id,author_role,scope_type,department_id,group_id
  )
 );

drop policy if exists prevention_monthly_reports_review_scope
 on okpt.prevention_monthly_reports;
create policy prevention_monthly_reports_review_scope
 on okpt.prevention_monthly_reports
 for update to authenticated
 using (
  status='submitted'
  and okpt_private.can_review_prevention_monthly_report(scope_type,department_id,group_id)
 )
 with check (
  status in ('accepted','returned')
  and reviewer_id=auth.uid()
  and updated_by=auth.uid()
  and okpt_private.can_review_prevention_monthly_report(scope_type,department_id,group_id)
 );

drop policy if exists prevention_monthly_directions_delete_scope
 on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_delete_scope
 on okpt.prevention_monthly_report_directions
 for delete to authenticated
 using (
  exists (
    select 1
    from okpt.prevention_monthly_reports r
    where r.id=prevention_monthly_report_directions.report_id
      and r.author_id=auth.uid()
      and r.status in ('draft','returned')
      and okpt_private.can_manage_prevention_monthly_report(
        r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id
      )
  )
 );

drop policy if exists prevention_monthly_directions_insert_scope
 on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_insert_scope
 on okpt.prevention_monthly_report_directions
 for insert to authenticated
 with check (
  exists (
    select 1
    from okpt.prevention_monthly_reports r
    where r.id=prevention_monthly_report_directions.report_id
      and r.author_id=auth.uid()
      and r.status in ('draft','returned')
      and okpt_private.can_manage_prevention_monthly_report(
        r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id
      )
  )
 );

drop policy if exists prevention_monthly_directions_update_scope
 on okpt.prevention_monthly_report_directions;
create policy prevention_monthly_directions_update_scope
 on okpt.prevention_monthly_report_directions
 for update to authenticated
 using (
  exists (
    select 1
    from okpt.prevention_monthly_reports r
    where r.id=prevention_monthly_report_directions.report_id
      and r.author_id=auth.uid()
      and r.status in ('draft','returned')
      and okpt_private.can_manage_prevention_monthly_report(
        r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id
      )
  )
 )
 with check (
  exists (
    select 1
    from okpt.prevention_monthly_reports r
    where r.id=prevention_monthly_report_directions.report_id
      and r.author_id=auth.uid()
      and r.status in ('draft','returned')
      and okpt_private.can_manage_prevention_monthly_report(
        r.author_id,r.author_role,r.scope_type,r.department_id,r.group_id
      )
  )
 );

comment on function okpt_private.can_view_prevention_communication_delivery(uuid,uuid) is
 'A user may view a delivery only for a group they can access and only when that group is within the central hour scope and target list.';
comment on function okpt_private.can_manage_prevention_communication_delivery(uuid,uuid) is
 'A user may create or update a delivery only for an approved central hour and an authorized group within that hour scope.';
commit;
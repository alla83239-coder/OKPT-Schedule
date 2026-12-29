begin;

-- Staff roles coordinating prevention may view aggregate monthly reports
-- within their assigned department (or college scope when no department is set).
-- This does not grant access to individual prevention cases or named student data.
create or replace function okpt_private.can_view_prevention_monthly_report(
 p_author_id uuid,
 p_author_role text,
 p_scope_type text,
 p_department_id uuid,
 p_group_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
 select exists (
  select 1
  from okpt.profiles p
  where p.id=auth.uid()
    and p.is_active=true
    and (
      p.role in ('admin','deputy_director_education')
      or p.id=p_author_id
      or (
        p.role in ('department_head','department_curator')
        and p_department_id is not null
        and p.department_id=p_department_id
      )
      or (
        p.role in ('social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
        and (
          (p.department_id is null and p_scope_type='college')
          or (p.department_id is not null and p_department_id=p.department_id)
        )
      )
      or (
        p.role='class_leader'
        and p_scope_type='group'
        and p_group_id is not null
        and okpt_private.can_access_group(p_group_id)
      )
    )
 )
$$;

comment on function okpt_private.can_view_prevention_monthly_report(uuid,text,text,uuid,uuid) is
 'Allows staff coordinating prevention to view aggregate monthly reports within their scope. No person-level case data is included.';

commit;

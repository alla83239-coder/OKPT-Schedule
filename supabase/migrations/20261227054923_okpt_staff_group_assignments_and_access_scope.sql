
begin;

create or replace function okpt_private.can_access_group(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from okpt.study_groups g
    join okpt.profiles p on p.id = auth.uid() and p.is_active = true
    where g.id = p_group_id and g.is_active = true
      and (
        p.role in ('admin','social_pedagogue','pedagogical_psychologist','pedagogical_organizer','deputy_director_education')
        or (p.role in ('department_head','department_curator') and p.department_id = g.department_id)
        or (
          p.role = 'class_leader'
          and (
            g.class_leader_id = p.id
            or exists (
              select 1
              from okpt.staff_group_assignments a
              join okpt.staff_directory sd on sd.id = a.staff_id and sd.is_active = true
              where a.group_id = g.id
                and sd.role = 'class_leader'
                and (sd.profile_id = p.id or sd.auth_user_id = p.id)
            )
          )
        )
      )
  )
$$;

create or replace function okpt_private.can_coordinate_group(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from okpt.study_groups g
    join okpt.profiles p on p.id = auth.uid() and p.is_active = true
    where g.id = p_group_id and g.is_active = true
      and (
        p.role in ('admin','social_pedagogue','pedagogical_psychologist','pedagogical_organizer')
        or (p.role in ('department_head','department_curator') and p.department_id = g.department_id)
        or (
          p.role = 'class_leader'
          and (
            g.class_leader_id = p.id
            or exists (
              select 1
              from okpt.staff_group_assignments a
              join okpt.staff_directory sd on sd.id = a.staff_id and sd.is_active = true
              where a.group_id = g.id
                and sd.role = 'class_leader'
                and (sd.profile_id = p.id or sd.auth_user_id = p.id)
            )
          )
        )
      )
  )
$$;

create or replace function okpt_private.can_edit_group_plan(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from okpt.study_groups g
    join okpt.profiles p on p.id = auth.uid() and p.is_active = true
    where g.id = p_group_id and g.is_active = true
      and p.role = 'class_leader'
      and (
        g.class_leader_id = p.id
        or exists (
          select 1
          from okpt.staff_group_assignments a
          join okpt.staff_directory sd on sd.id = a.staff_id and sd.is_active = true
          where a.group_id = g.id
            and sd.role = 'class_leader'
            and (sd.profile_id = p.id or sd.auth_user_id = p.id)
        )
      )
  )
$$;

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
        or (
          p.role = 'class_leader'
          and (
            g.class_leader_id = p.id
            or exists (
              select 1
              from okpt.staff_group_assignments a
              join okpt.staff_directory sd on sd.id = a.staff_id and sd.is_active = true
              where a.group_id = g.id
                and sd.role = 'class_leader'
                and (sd.profile_id = p.id or sd.auth_user_id = p.id)
            )
          )
        )
      )
  )
$$;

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
        or (
          p.role = 'class_leader'
          and (
            g.class_leader_id = p.id
            or exists (
              select 1
              from okpt.staff_group_assignments a
              join okpt.staff_directory sd on sd.id = a.staff_id and sd.is_active = true
              where a.group_id = g.id
                and sd.role = 'class_leader'
                and (sd.profile_id = p.id or sd.auth_user_id = p.id)
            )
          )
        )
      )
  )
$$;

commit;

-- Open demo integration for the OKPT RPV constructor.
-- Only non-sensitive program drafts and anonymized group workspaces are stored here.
-- Student names, student category details and individual records are not exposed by these RPCs.

create table if not exists okpt.education_programs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references okpt.departments(id) on delete restrict,
  specialty_name text not null,
  academic_year text not null default '2026-2027',
  program_data jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision > 0),
  updated_by_mode text not null default 'public-demo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (department_id, specialty_name, academic_year)
);

create table if not exists okpt.demo_group_workspaces (
  group_id uuid primary key references okpt.study_groups(id) on delete cascade,
  plan_data jsonb not null default '{"plan":{},"events":[]}'::jsonb,
  updated_by_mode text not null default 'public-demo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table okpt.education_programs enable row level security;
alter table okpt.demo_group_workspaces enable row level security;

-- Tables stay private. The public demo reaches only the narrowly scoped RPC functions below.
revoke all on table okpt.education_programs from anon, authenticated;
revoke all on table okpt.demo_group_workspaces from anon, authenticated;

comment on table okpt.education_programs is
  'Shared RPV drafts by OKPT department, specialty and academic year. Public demo contains no student personal records.';
comment on table okpt.demo_group_workspaces is
  'Open demo-only shared group plans/events. Personal student names and individual sensitive records are stripped before persistence.';

create or replace function public.okpt_rpv_get_program(
  p_department_code text,
  p_specialty_name text,
  p_academic_year text default '2026-2027'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if coalesce(length(trim(p_department_code)), 0) = 0
     or coalesce(length(trim(p_specialty_name)), 0) = 0 then
    raise exception 'Укажи отделение и профессию/специальность';
  end if;

  select jsonb_build_object(
    'program_data', p.program_data,
    'revision', p.revision,
    'updated_at', p.updated_at
  )
  into v_result
  from okpt.education_programs p
  join okpt.departments d on d.id = p.department_id
  where d.code = trim(p_department_code)
    and p.specialty_name = trim(p_specialty_name)
    and p.academic_year = coalesce(nullif(trim(p_academic_year), ''), '2026-2027')
  limit 1;

  return coalesce(v_result, jsonb_build_object(
    'program_data', null,
    'revision', 0,
    'updated_at', null
  ));
end;
$function$;

create or replace function public.okpt_rpv_save_program(
  p_department_code text,
  p_specialty_name text,
  p_academic_year text,
  p_program_data jsonb,
  p_expected_revision integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_department_id uuid;
  v_year text := coalesce(nullif(trim(p_academic_year), ''), '2026-2027');
  v_existing_revision integer;
  v_new_revision integer;
  v_updated_at timestamptz;
begin
  if coalesce(length(trim(p_department_code)), 0) = 0
     or length(trim(p_department_code)) > 60 then
    raise exception 'Некорректный код отделения';
  end if;
  if coalesce(length(trim(p_specialty_name)), 0) = 0
     or length(trim(p_specialty_name)) > 300 then
    raise exception 'Некорректное название профессии/специальности';
  end if;
  if length(v_year) > 20 then
    raise exception 'Некорректный учебный год';
  end if;
  if jsonb_typeof(p_program_data) <> 'object' then
    raise exception 'Данные программы должны быть JSON-объектом';
  end if;
  if pg_column_size(p_program_data) > 750000 then
    raise exception 'Рабочая программа слишком большая для демо-хранилища';
  end if;
  if p_program_data ?| array['students','student_records','student_categories','student_names','participant_names'] then
    raise exception 'Индивидуальные сведения об обучающихся нельзя сохранять в открытом демо';
  end if;

  select d.id into v_department_id
  from okpt.departments d
  where d.code = trim(p_department_code)
  limit 1;

  if v_department_id is null then
    raise exception 'Отделение не найдено в справочнике ОКПТ';
  end if;

  if not exists (
    select 1 from okpt.study_groups g
    where g.department_id = v_department_id
      and g.specialty = trim(p_specialty_name)
      and g.is_active = true
  ) then
    raise exception 'Профессия/специальность не найдена среди активных групп выбранного отделения';
  end if;

  select p.revision into v_existing_revision
  from okpt.education_programs p
  where p.department_id = v_department_id
    and p.specialty_name = trim(p_specialty_name)
    and p.academic_year = v_year
  for update;

  if found then
    if coalesce(p_expected_revision, 0) <> v_existing_revision then
      raise exception 'Программа была изменена в другом окне. Обнови её перед сохранением.';
    end if;

    update okpt.education_programs
       set program_data = p_program_data,
           revision = revision + 1,
           updated_by_mode = 'public-demo',
           updated_at = now()
     where department_id = v_department_id
       and specialty_name = trim(p_specialty_name)
       and academic_year = v_year
     returning revision, updated_at into v_new_revision, v_updated_at;
  else
    if coalesce(p_expected_revision, 0) <> 0 then
      raise exception 'Версия программы изменилась. Обнови её перед сохранением.';
    end if;

    insert into okpt.education_programs (
      department_id, specialty_name, academic_year, program_data, revision, updated_by_mode
    ) values (
      v_department_id, trim(p_specialty_name), v_year, p_program_data, 1, 'public-demo'
    )
    returning revision, updated_at into v_new_revision, v_updated_at;
  end if;

  return jsonb_build_object(
    'saved', true,
    'revision', v_new_revision,
    'updated_at', v_updated_at,
    'department_code', trim(p_department_code),
    'specialty_name', trim(p_specialty_name),
    'academic_year', v_year
  );
end;
$function$;

create or replace function public.okpt_demo_get_group_workspaces()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'group_code', g.code,
        'plan_data', w.plan_data,
        'updated_at', w.updated_at
      )
      order by g.code
    ),
    '[]'::jsonb
  )
  from okpt.demo_group_workspaces w
  join okpt.study_groups g on g.id = w.group_id
  where g.is_active = true;
$function$;

create or replace function public.okpt_demo_save_group_workspace(
  p_group_code text,
  p_plan_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_group_id uuid;
  v_plan jsonb;
  v_events jsonb;
  v_safe_data jsonb;
  v_updated_at timestamptz;
begin
  if coalesce(length(trim(p_group_code)), 0) = 0
     or length(trim(p_group_code)) > 40 then
    raise exception 'Некорректный код учебной группы';
  end if;
  if jsonb_typeof(p_plan_data) <> 'object' then
    raise exception 'Данные плана должны быть JSON-объектом';
  end if;
  if pg_column_size(p_plan_data) > 500000 then
    raise exception 'Данные плана превышают допустимый размер';
  end if;

  select g.id into v_group_id
  from okpt.study_groups g
  where g.code = trim(p_group_code)
    and g.is_active = true
  limit 1;

  if v_group_id is null then
    raise exception 'Учебная группа не найдена';
  end if;

  v_plan := coalesce(p_plan_data->'plan', '{}'::jsonb);
  if jsonb_typeof(v_plan) <> 'object' then
    raise exception 'Разделы плана должны быть JSON-объектом';
  end if;

  v_events := coalesce(p_plan_data->'events', '[]'::jsonb);
  if jsonb_typeof(v_events) <> 'array' then
    raise exception 'Мероприятия должны быть массивом';
  end if;

  -- Student names/IDs are not part of the public demo workspace.
  v_events := coalesce((
    select jsonb_agg(
      e - 'participantNames' - 'studentNames' - 'studentIds' - 'student_ids'
    )
    from jsonb_array_elements(v_events) as x(e)
  ), '[]'::jsonb);

  -- Chapter 14 is reserved for anonymized student-card notes; do not persist it in public mode.
  if v_plan ? '13' and jsonb_typeof(v_plan->'13') = 'object' then
    v_plan := jsonb_set(v_plan, '{13}', (v_plan->'13') - 'studentInfo', true);
  end if;

  v_safe_data := jsonb_build_object(
    'plan', v_plan,
    'events', v_events,
    'updatedAt', now()
  );

  insert into okpt.demo_group_workspaces (group_id, plan_data, updated_by_mode)
  values (v_group_id, v_safe_data, 'public-demo')
  on conflict (group_id) do update
    set plan_data = excluded.plan_data,
        updated_by_mode = 'public-demo',
        updated_at = now()
  returning updated_at into v_updated_at;

  return jsonb_build_object(
    'saved', true,
    'group_code', trim(p_group_code),
    'updated_at', v_updated_at
  );
end;
$function$;

-- Revoke the default PUBLIC EXECUTE privilege and explicitly allow only the public demo API roles.
revoke all on function public.okpt_rpv_get_program(text, text, text) from public, anon, authenticated;
revoke all on function public.okpt_rpv_save_program(text, text, text, jsonb, integer) from public, anon, authenticated;
revoke all on function public.okpt_demo_get_group_workspaces() from public, anon, authenticated;
revoke all on function public.okpt_demo_save_group_workspace(text, jsonb) from public, anon, authenticated;

grant execute on function public.okpt_rpv_get_program(text, text, text) to anon, authenticated;
grant execute on function public.okpt_rpv_save_program(text, text, text, jsonb, integer) to anon, authenticated;
grant execute on function public.okpt_demo_get_group_workspaces() to anon, authenticated;
grant execute on function public.okpt_demo_save_group_workspace(text, jsonb) to anon, authenticated;

create schema if not exists okpt_private;
revoke all on schema okpt_private from public;
grant usage on schema okpt_private to anon, authenticated;

-- Move the narrowly scoped database workers out of the exposed Data API schemas.
alter function public.okpt_rpv_get_program(text, text, text) set schema okpt_private;
alter function okpt_private.okpt_rpv_get_program(text, text, text) rename to rpv_get_program;

alter function public.okpt_rpv_save_program(text, text, text, jsonb, integer) set schema okpt_private;
alter function okpt_private.okpt_rpv_save_program(text, text, text, jsonb, integer) rename to rpv_save_program;

alter function public.okpt_demo_get_group_workspaces() set schema okpt_private;
alter function okpt_private.okpt_demo_get_group_workspaces() rename to demo_get_group_workspaces;

alter function public.okpt_demo_save_group_workspace(text, jsonb) set schema okpt_private;
alter function okpt_private.okpt_demo_save_group_workspace(text, jsonb) rename to demo_save_group_workspace;

-- Private workers keep their fixed, empty search_path and remain SECURITY DEFINER.
revoke all on function okpt_private.rpv_get_program(text, text, text) from public;
revoke all on function okpt_private.rpv_save_program(text, text, text, jsonb, integer) from public;
revoke all on function okpt_private.demo_get_group_workspaces() from public;
revoke all on function okpt_private.demo_save_group_workspace(text, jsonb) from public;
grant execute on function okpt_private.rpv_get_program(text, text, text) to anon, authenticated;
grant execute on function okpt_private.rpv_save_program(text, text, text, jsonb, integer) to anon, authenticated;
grant execute on function okpt_private.demo_get_group_workspaces() to anon, authenticated;
grant execute on function okpt_private.demo_save_group_workspace(text, jsonb) to anon, authenticated;

-- Exposed endpoints are invoker functions; implementation stays in the unexposed schema.
create function public.okpt_rpv_get_program(
  p_department_code text,
  p_specialty_name text,
  p_academic_year text default '2026-2027'
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select okpt_private.rpv_get_program(p_department_code, p_specialty_name, p_academic_year);
$function$;

create function public.okpt_rpv_save_program(
  p_department_code text,
  p_specialty_name text,
  p_academic_year text,
  p_program_data jsonb,
  p_expected_revision integer default 0
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select okpt_private.rpv_save_program(
    p_department_code, p_specialty_name, p_academic_year, p_program_data, p_expected_revision
  );
$function$;

create function public.okpt_demo_get_group_workspaces()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select okpt_private.demo_get_group_workspaces();
$function$;

create function public.okpt_demo_save_group_workspace(
  p_group_code text,
  p_plan_data jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select okpt_private.demo_save_group_workspace(p_group_code, p_plan_data);
$function$;

revoke all on function public.okpt_rpv_get_program(text, text, text) from public, anon, authenticated;
revoke all on function public.okpt_rpv_save_program(text, text, text, jsonb, integer) from public, anon, authenticated;
revoke all on function public.okpt_demo_get_group_workspaces() from public, anon, authenticated;
revoke all on function public.okpt_demo_save_group_workspace(text, jsonb) from public, anon, authenticated;
grant execute on function public.okpt_rpv_get_program(text, text, text) to anon, authenticated;
grant execute on function public.okpt_rpv_save_program(text, text, text, jsonb, integer) to anon, authenticated;
grant execute on function public.okpt_demo_get_group_workspaces() to anon, authenticated;
grant execute on function public.okpt_demo_save_group_workspace(text, jsonb) to anon, authenticated;

comment on schema okpt_private is
  'Unexposed implementation helpers for public OKPT demo RPC wrappers. Do not add this schema to PostgREST exposed schemas.';

alter function public.okpt_demo_snapshot() set schema okpt_private;
alter function okpt_private.okpt_demo_snapshot() rename to demo_snapshot;

revoke all on function okpt_private.demo_snapshot() from public;
grant execute on function okpt_private.demo_snapshot() to anon, authenticated;

create function public.okpt_demo_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select okpt_private.demo_snapshot();
$function$;

revoke all on function public.okpt_demo_snapshot() from public, anon, authenticated;
grant execute on function public.okpt_demo_snapshot() to anon, authenticated;

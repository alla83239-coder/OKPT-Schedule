begin;

create or replace function okpt_private.guard_prevention_program_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op='UPDATE' and old.status='approved'
     and okpt_private.current_role() not in ('admin','deputy_director_education') then
    raise exception 'An approved prevention plan is read-only; only the administrator or deputy director may revise it'
      using errcode='42501';
  end if;

  if new.status='approved' then
    if okpt_private.current_role() not in ('admin','deputy_director_education') then
      raise exception 'Only the administrator or deputy director may approve a prevention plan'
        using errcode='42501';
    end if;
    new.approved_by := auth.uid();
    new.approved_at := now();
  elsif tg_op='UPDATE' and old.status='approved' and new.status<>'approved' then
    if okpt_private.current_role() not in ('admin','deputy_director_education') then
      raise exception 'Only the administrator or deputy director may return an approved prevention plan for revision'
        using errcode='42501';
    end if;
    new.approved_by := null;
    new.approved_at := null;
  end if;
  return new;
end
$$;

drop trigger if exists prevention_program_approval_guard on okpt.prevention_program_plans;
create trigger prevention_program_approval_guard
before insert or update
on okpt.prevention_program_plans
for each row execute function okpt_private.guard_prevention_program_approval();

commit;

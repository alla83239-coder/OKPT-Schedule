begin;

alter table okpt.prevention_communication_protocols
  add column if not exists facilitator_name text not null default '';

alter table okpt.prevention_communication_protocols
  add column if not exists start_time time without time zone;

alter table okpt.prevention_communication_protocols
  add column if not exists end_time time without time zone;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid='okpt.prevention_communication_protocols'::regclass
      and conname='prevention_communication_protocols_time_range_check'
  ) then
    alter table okpt.prevention_communication_protocols
      add constraint prevention_communication_protocols_time_range_check
      check (
        (start_time is null and end_time is null)
        or (
          start_time is not null
          and end_time is not null
          and end_time > start_time
        )
      );
  end if;
end $$;

comment on column okpt.prevention_communication_protocols.facilitator_name is
  'Name of the staff member who conducted the group communication hour. Do not enter student names.';
comment on column okpt.prevention_communication_protocols.start_time is
  'Optional local start time of the group communication hour.';
comment on column okpt.prevention_communication_protocols.end_time is
  'Optional local end time; if a start time is supplied, the end time must be later.';

commit;
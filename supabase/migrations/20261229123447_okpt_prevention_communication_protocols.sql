begin;

create table if not exists okpt.prevention_communication_protocols (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null unique
    references okpt.prevention_communication_deliveries(id) on delete cascade,
  hour_id uuid not null
    references okpt.prevention_communication_hours(id) on delete restrict,
  group_id uuid not null
    references okpt.study_groups(id) on delete restrict,
  protocol_number text not null default '',
  protocol_date date not null,
  venue text not null default '',
  chairperson_name text not null default '',
  secretary_name text not null default '',
  invited_count integer not null default 0 check (invited_count >= 0),
  agenda_text text not null default '',
  heard_text text not null default '',
  discussion_text text not null default '',
  resolutions_text text not null default '',
  attachments_text text not null default '',
  created_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  updated_by uuid not null references okpt.profiles(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prevention_communication_protocols_group_date_idx
  on okpt.prevention_communication_protocols(group_id, protocol_date desc);

create or replace function okpt_private.validate_prevention_communication_protocol()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_hour_id uuid;
  v_group_id uuid;
  v_delivery_status text;
  v_actual_on date;
begin
  select d.hour_id,d.group_id,d.status,d.actual_on
    into v_hour_id,v_group_id,v_delivery_status,v_actual_on
  from okpt.prevention_communication_deliveries d
  where d.id=new.delivery_id;

  if not found then
    raise exception 'Отметка проведения часа общения не найдена';
  end if;

  if v_delivery_status <> 'completed' then
    raise exception 'Протокол можно составить только по фактически проведённому часу общения';
  end if;

  if new.hour_id is distinct from v_hour_id or new.group_id is distinct from v_group_id then
    raise exception 'Протокол должен быть связан с той же темой и группой, что и отметка проведения';
  end if;

  if new.protocol_date is distinct from v_actual_on then
    raise exception 'Дата протокола должна совпадать с фактической датой проведения часа общения';
  end if;

  if tg_op='INSERT' then
    if new.created_by is null then
      new.created_by:=auth.uid();
    end if;
    if new.created_by is distinct from auth.uid() then
      raise exception 'Протокол создаёт текущий авторизованный сотрудник';
    end if;
  else
    if new.created_by is distinct from old.created_by then
      raise exception 'Автор протокола неизменяем';
    end if;
    if new.delivery_id is distinct from old.delivery_id
       or new.hour_id is distinct from old.hour_id
       or new.group_id is distinct from old.group_id then
      raise exception 'Связь протокола с проведённым часом и группой изменить нельзя';
    end if;
  end if;

  new.updated_by:=auth.uid();
  new.updated_at:=now();
  return new;
end
$$;

drop trigger if exists prevention_communication_protocol_validate
  on okpt.prevention_communication_protocols;

create trigger prevention_communication_protocol_validate
before insert or update on okpt.prevention_communication_protocols
for each row execute function okpt_private.validate_prevention_communication_protocol();

alter table okpt.prevention_communication_protocols enable row level security;

revoke all on table okpt.prevention_communication_protocols from anon, authenticated;
grant select,insert,update on table okpt.prevention_communication_protocols to authenticated;

drop policy if exists prevention_communication_protocols_read_scope
  on okpt.prevention_communication_protocols;
create policy prevention_communication_protocols_read_scope
on okpt.prevention_communication_protocols
for select to authenticated
using (okpt_private.can_view_prevention_communication_delivery(hour_id,group_id));

drop policy if exists prevention_communication_protocols_insert_scope
  on okpt.prevention_communication_protocols;
create policy prevention_communication_protocols_insert_scope
on okpt.prevention_communication_protocols
for insert to authenticated
with check (
  created_by=auth.uid()
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
);

drop policy if exists prevention_communication_protocols_update_scope
  on okpt.prevention_communication_protocols;
create policy prevention_communication_protocols_update_scope
on okpt.prevention_communication_protocols
for update to authenticated
using (
  created_by=auth.uid()
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
)
with check (
  created_by=auth.uid()
  and updated_by=auth.uid()
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
);

comment on table okpt.prevention_communication_protocols is
 'Saved protocols for completed central prevention communication hours. Attendance is aggregated from the linked group delivery; do not store student names, diagnoses, individual test outcomes or case details.';

comment on function okpt_private.validate_prevention_communication_protocol() is
 'Enforces one protocol per completed group delivery and binds its date, hour and group to the source delivery record.';

commit;
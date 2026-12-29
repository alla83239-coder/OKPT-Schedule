begin;

create or replace function okpt_private.validate_prevention_communication_delivery()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_month_start date;
  v_hour_status text;
  v_group_active boolean;
begin
  select month_start,status
    into v_month_start,v_hour_status
  from okpt.prevention_communication_hours
  where id=new.hour_id;

  if not found then
    raise exception 'Централизованный час общения не найден';
  end if;

  select is_active into v_group_active
  from okpt.study_groups
  where id=new.group_id;

  if not found or v_group_active is distinct from true then
    raise exception 'Учебная группа не найдена или неактивна';
  end if;

  if v_hour_status<>'approved' then
    raise exception 'Отметить проведение можно только по утверждённому часу общения';
  end if;

  if new.actual_on is not null
     and date_trunc('month',new.actual_on)::date<>v_month_start then
    raise exception 'Фактическая дата должна относиться к месяцу утверждённого часа общения';
  end if;

  if new.status='completed' and new.actual_on is null then
    raise exception 'Для статуса «Проведено» обязательна фактическая дата';
  end if;

  if new.eligible_count<0 or new.participants_count<0
     or new.participants_count>new.eligible_count then
    raise exception 'Проверь численность: участников не может быть больше числа подлежащих участию';
  end if;

  if tg_op='INSERT' then
    new.created_by:=coalesce(new.created_by,auth.uid());
    new.reported_by:=coalesce(new.reported_by,auth.uid());
  else
    if new.hour_id<>old.hour_id or new.group_id<>old.group_id then
      raise exception 'Централизованный час и учебную группу нельзя менять в существующей отметке';
    end if;
    if new.reported_by is distinct from old.reported_by then
      raise exception 'Автор отметки проведения неизменяем';
    end if;
  end if;

  if new.reported_by<>auth.uid() then
    raise exception 'Отметку проведения сохраняет только текущий ответственный сотрудник группы';
  end if;

  new.updated_by:=auth.uid();
  new.updated_at:=now();
  return new;
end
$$;

drop trigger if exists prevention_communication_delivery_validate
on okpt.prevention_communication_deliveries;
create trigger prevention_communication_delivery_validate
before insert or update on okpt.prevention_communication_deliveries
for each row execute function okpt_private.validate_prevention_communication_delivery();

grant execute on function okpt_private.validate_prevention_communication_delivery() to authenticated;

update okpt.prevention_communication_hours
set source_id='profilaktika55-platform',updated_at=now()
where source_id='profilaktika55' and status='draft';

update okpt.prevention_communication_hours
set source_id='razgovory-spo',updated_at=now()
where source_id='talks-spo' and status='draft';

comment on function okpt_private.validate_prevention_communication_delivery() is
 'Prevents recording delivery for an unapproved hour, enforces same-month actual date and non-contradictory participation counts. Does not store student-level details.';

commit;
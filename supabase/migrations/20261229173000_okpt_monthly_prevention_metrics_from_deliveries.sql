begin;

-- Never trust client-supplied planned/completed counts.
-- Calculate the monthly group-hour volume from the approved central schedule
-- and per-group delivery records.
create or replace function okpt_private.validate_prevention_monthly_report()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_role text;
  v_name text;
  v_planned integer;
  v_completed integer;
begin
  select role,full_name into v_role,v_name
  from okpt.profiles
  where id=auth.uid() and is_active=true;
  if not found then
    raise exception 'Активный профиль сотрудника не найден';
  end if;

  if tg_op='INSERT' then
    if new.author_id<>auth.uid() or new.author_role<>v_role then
      raise exception 'Отчёт можно создать только от имени текущего сотрудника и его роли';
    end if;
    new.author_name:=v_name;
    new.created_by:=auth.uid();
  else
    if new.author_id<>old.author_id or new.author_role<>old.author_role then
      raise exception 'Автор и роль отчёта неизменяемы';
    end if;
    if new.status in ('accepted','returned')
       and not okpt_private.can_review_prevention_monthly_report(new.scope_type,new.department_id,new.group_id) then
      raise exception 'Нет полномочий для проверки отчёта';
    end if;
    if new.author_id=auth.uid() and old.status not in ('draft','returned') then
      raise exception 'После отправки отчёт можно изменить только после возврата на доработку';
    end if;
  end if;

  if new.scope_type='college' and (new.department_id is not null or new.group_id is not null) then
    raise exception 'Для отчёта уровня колледжа не указываются отделение и группа';
  elsif new.scope_type='department' and (new.department_id is null or new.group_id is not null) then
    raise exception 'Для отчёта отделения укажи только отделение';
  elsif new.scope_type='group' and (new.department_id is null or new.group_id is null) then
    raise exception 'Для отчёта группы укажи отделение и учебную группу';
  end if;

  select
    count(*)::integer,
    count(*) filter (where d.status='completed')::integer
  into v_planned,v_completed
  from okpt.prevention_communication_hours h
  join okpt.study_groups g
    on g.is_active=true
   and (
     h.scope_type='college'
     or (h.scope_type='department' and g.department_id=h.department_id)
     or (h.scope_type='group' and g.id=h.group_id)
   )
   and (
     coalesce(cardinality(h.target_group_ids),0)=0
     or g.id=any(h.target_group_ids)
   )
  left join okpt.prevention_communication_deliveries d
    on d.hour_id=h.id and d.group_id=g.id
  where h.month_start=new.report_month
    and h.status='approved'
    and (
      new.scope_type='college'
      or (new.scope_type='department' and g.department_id=new.department_id)
      or (new.scope_type='group' and g.id=new.group_id)
    );

  new.planned_hours_count:=coalesce(v_planned,0);
  new.completed_hours_count:=coalesce(v_completed,0);

  if new.status='submitted' and new.submitted_at is null then
    new.submitted_at:=now();
  end if;
  if new.status in ('accepted','returned') then
    new.reviewer_id:=auth.uid();
    new.reviewed_at:=now();
  end if;
  new.updated_by:=auth.uid();
  new.updated_at:=now();
  return new;
end
$$;

commit;
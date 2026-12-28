begin;

drop policy if exists prevention_program_items_insert_scope on okpt.prevention_program_items;
create policy prevention_program_items_insert_scope
on okpt.prevention_program_items
for insert to authenticated
with check (
  created_by=auth.uid()
  and updated_by=auth.uid()
  and exists (
    select 1
    from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
      and (
        p.status <> 'approved'
        or okpt_private.current_role() in ('admin','deputy_director_education')
      )
  )
);

drop policy if exists prevention_program_items_update_scope on okpt.prevention_program_items;
create policy prevention_program_items_update_scope
on okpt.prevention_program_items
for update to authenticated
using (
  exists (
    select 1
    from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
      and (
        p.status <> 'approved'
        or okpt_private.current_role() in ('admin','deputy_director_education')
      )
  )
)
with check (
  updated_by=auth.uid()
  and exists (
    select 1
    from okpt.prevention_program_plans p
    where p.id=prevention_program_items.plan_id
      and okpt_private.can_manage_prevention_program_plan(p.scope_type,p.department_id,p.group_id)
      and (
        p.status <> 'approved'
        or okpt_private.current_role() in ('admin','deputy_director_education')
      )
  )
);

commit;

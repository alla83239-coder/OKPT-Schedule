begin;

drop policy if exists prevention_communication_protocols_insert_scope
  on okpt.prevention_communication_protocols;
create policy prevention_communication_protocols_insert_scope
on okpt.prevention_communication_protocols
for insert to authenticated
with check (
  created_by=(select auth.uid())
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
);

drop policy if exists prevention_communication_protocols_update_scope
  on okpt.prevention_communication_protocols;
create policy prevention_communication_protocols_update_scope
on okpt.prevention_communication_protocols
for update to authenticated
using (
  created_by=(select auth.uid())
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
)
with check (
  created_by=(select auth.uid())
  and updated_by=(select auth.uid())
  and okpt_private.can_manage_prevention_communication_delivery(hour_id,group_id)
);

commit;
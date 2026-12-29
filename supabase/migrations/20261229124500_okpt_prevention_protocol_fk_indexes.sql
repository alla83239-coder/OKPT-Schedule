begin;
create index if not exists prevention_communication_protocols_hour_idx
  on okpt.prevention_communication_protocols(hour_id);
create index if not exists prevention_communication_protocols_created_by_idx
  on okpt.prevention_communication_protocols(created_by);
create index if not exists prevention_communication_protocols_updated_by_idx
  on okpt.prevention_communication_protocols(updated_by);
commit;
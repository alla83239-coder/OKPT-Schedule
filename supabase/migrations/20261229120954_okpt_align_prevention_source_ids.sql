begin;
update okpt.prevention_communication_hours
set source_id='profilaktika55-platform',updated_at=now()
where source_id='profilaktika55' and status='draft';
update okpt.prevention_communication_hours
set source_id='razgovory-spo',updated_at=now()
where source_id='talks-spo' and status='draft';
commit;

begin;

alter table okpt.prevention_program_items
  drop constraint if exists prevention_program_items_context_code_check;
alter table okpt.prevention_program_items
  add constraint prevention_program_items_context_code_check check (context_code in (
    'adaptation','attendance_academic','family_crisis','economic_housing',
    'bullying_conflict','online_harms','substance_use','behavioral_addictions',
    'emotional_crisis','self_harm_concern','aggression_violence',
    'destructive_influence','legal_difficulties','social_isolation',
    'special_support_needs','trauma_loss','coercion_exploitation',
    'transition_independent_living','migration_adaptation','other'
  ));

create or replace function okpt_private.validate_prevention_program_scope()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.scope_type='group' and not exists (
    select 1 from okpt.study_groups g
    where g.id=new.group_id and g.department_id=new.department_id and g.is_active=true
  ) then
    raise exception 'Selected group does not belong to selected department'
      using errcode='23514';
  end if;
  return new;
end
$$;

drop trigger if exists prevention_program_scope_validation on okpt.prevention_program_plans;
create trigger prevention_program_scope_validation
before insert or update of scope_type,department_id,group_id
on okpt.prevention_program_plans
for each row execute function okpt_private.validate_prevention_program_scope();

commit;

-- Playbook: two more rule categories, shown as the dashboard's Rules section
-- ("Psychology" and "Technicals"). Only the allowed values change; RLS, the 2FA
-- policy and grants on trading_rules stay as they are.
alter table public.trading_rules drop constraint trading_rules_category_check;
alter table public.trading_rules add constraint trading_rules_category_check
  check (category in (
    'entry', 'exit', 'risk', 'discipline', 'schedule', 'other', 'psychology', 'technical'
  ));

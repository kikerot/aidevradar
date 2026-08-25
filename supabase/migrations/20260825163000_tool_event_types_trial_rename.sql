-- Extend tool_events vocabulary for plan rename and trial changes (003 Monitor).

alter table public.tool_events
  drop constraint if exists tool_events_type_check;

alter table public.tool_events
  add constraint tool_events_type_check
    check (event_type in (
      'PRICE_INCREASE', 'PRICE_DECREASE',
      'FREE_LIMIT_INCREASE', 'FREE_LIMIT_DECREASE',
      'NEW_FREE_PLAN', 'FREE_PLAN_REMOVED',
      'NEW_PAID_PLAN', 'PLAN_REMOVED',
      'PLAN_RENAMED',
      'FREE_TRIAL_ADDED', 'FREE_TRIAL_REMOVED', 'TRIAL_CHANGED',
      'FEATURE_RELEASE', 'MAJOR_RELEASE',
      'LICENSING_CHANGE', 'OPEN_SOURCE_CHANGE',
      'SELF_HOSTING_CHANGE', 'BYOK_CHANGE',
      'PRODUCT_RENAME', 'ACQUISITION', 'DEPRECATION', 'OTHER'
    ));

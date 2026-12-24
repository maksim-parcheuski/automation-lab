-- Apply after operations.sql. Expedition IDs and requirements are permanent payout keys.
begin;
alter table public.qa_teams drop constraint qa_teams_route_check;
alter table public.qa_teams add constraint qa_teams_route_check
  check (route in ('step','radar-edge','color','git-start','pw-scope','memory-trace'));

create or replace function public.qa_completed_routes(progress jsonb) returns text[]
language sql immutable set search_path = '' as $$
  with passed as (
    select array_agg(key) as ids from jsonb_each(progress)
    where jsonb_typeof(value->'passed')='number' and value->>'passed' ~ '^[1-9][0-9]*$'
  )
  select array(
    select route from (values
      ('step','step route loop color probe test radar-edge'),
      ('radar-edge','radar-edge radar-band radar-type radar-pair radar-zero radar-sort radar-state radar-final radar-counter radar-text radar-list'),
      ('color','color charge rows quotes power pair threshold formula double switchLight powerUp echo'),
      ('git-start','git-start git-status git-stage git-snapshot git-ignore git-branch git-fetch git-conflict git-revert git-publish'),
      ('pw-scope','pw-scope pw-priority pw-locator pw-action pw-wait pw-dialog pw-files pw-frame pw-tabs pw-network pw-privacy pw-device pw-final'),
      ('memory-trace','memory-trace memory-predict memory-review memory-swap types-trace types-predict types-review types-checkout math-trace math-predict math-probe math-bill compare-equal compare-order compare-edge compare-stock logic-both logic-either logic-probe logic-default logic-access')
    ) as catalog(route,missions), passed
    where string_to_array(missions,' ') <@ passed.ids order by route
  );
$$;

-- Stored expressions are not refreshed by CREATE OR REPLACE. Pending invitations
-- have no progress and guard_members forbids updating them before acceptance.
update public.qa_members set progress=progress
  where pilot is not null and completed_routes is distinct from public.qa_completed_routes(progress);
commit;

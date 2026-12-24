-- Apply after profiles.sql and operations.sql. Do not rewrite existing snapshots.
begin;
alter table public.qa_profiles add constraint qa_snapshot_quota
  check (octet_length(snapshot::text)<=1048576) not valid;

create or replace function public.qa_save_profile(owner_id uuid, expected bigint, content jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  previous public.qa_profiles%rowtype;
  log jsonb;
  last_checkpoint timestamptz;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then raise exception 'Account changed'; end if;
  if expected is null then return null; end if;
  if expected<>0 then
    select * into previous from public.qa_profiles where account=owner_id for update;
    if not found or previous.revision is distinct from expected then return null; end if;
    if previous.snapshot=content then return previous.revision; end if;
  end if;
  if octet_length(content::text)>1048576 then
    raise exception 'Private profile exceeds 1 MiB. Shorten drafts or notes to sync.';
  end if;
  log := (content->>'journal:1')::jsonb;
  if (log->>'type'='report' and jsonb_typeof(log->'entries')='object'
      and (log->>'pilot')::uuid is not null and log->>'version'='1') is not true
    then raise exception 'Invalid profile'; end if;
  if expected=0 then
    insert into public.qa_profiles(account,revision,snapshot) values(owner_id,1,content)
      on conflict do nothing;
    if found then return 1; end if;
    return null;
  end if;

  -- The profile lock serializes checkpoint selection across tabs and devices.
  select max(saved_at) into last_checkpoint from public.qa_profile_history where account=owner_id;
  if last_checkpoint is null or previous.saved_at>=last_checkpoint+interval '10 minutes' then
    insert into public.qa_profile_history values(owner_id,previous.revision,previous.snapshot,previous.saved_at);
  end if;
  -- Keep recent checkpoints today, then only the last checkpoint per previous UTC day.
  with ranked as (
    select revision, (saved_at at time zone 'UTC')::date as day,
      row_number() over (partition by (saved_at at time zone 'UTC')::date order by revision desc) as daily
    from public.qa_profile_history where account=owner_id
  )
  delete from public.qa_profile_history h using ranked r
    where h.account=owner_id and h.revision=r.revision and
      (r.day<(now() at time zone 'UTC')::date-7 or
       r.daily>case when r.day=(now() at time zone 'UTC')::date then 5 else 1 end);
  update public.qa_profiles set snapshot=content,revision=expected+1,saved_at=now() where account=owner_id;
  return expected+1;
end;
$$;

-- Keep sender IDs out of the Realtime feed. A single atomic upsert also covers parallel calls.
create table public.qa_signal_limits (
  team uuid references public.qa_teams on delete cascade,
  account uuid references auth.users on delete cascade,
  sent timestamptz not null,
  primary key(team,account)
);
alter table public.qa_signal_limits enable row level security;
revoke all on public.qa_signal_limits from public,anon,authenticated;
create function public.qa_limit_signal() returns trigger
language plpgsql set search_path = '' as $$
begin
  insert into public.qa_signal_limits as limits values(new.team,auth.uid(),clock_timestamp())
    on conflict(team,account) do update set sent=excluded.sent
    where limits.sent<=excluded.sent-interval '5 seconds';
  if not found then raise exception 'Wait 5 seconds between team signals.'; end if;
  return new;
end;
$$;
revoke all on function public.qa_limit_signal() from public,anon,authenticated;
create trigger limit_signal before insert on public.qa_events
  for each row when (new.kind in ('wave','thanks','help')) execute function public.qa_limit_signal();
commit;

-- Apply once after operations.sql. Personal saves are never captain reports.
begin;
create table public.qa_profiles (
  account uuid primary key references auth.users on delete cascade,
  revision bigint not null check (revision > 0),
  snapshot jsonb not null check (
    (jsonb_typeof(snapshot)='object' and jsonb_typeof(snapshot->'journal:1')='string') is true
    and octet_length(snapshot::text)<=8000000
  ),
  saved_at timestamptz not null default now()
);
create table public.qa_profile_history (
  account uuid references public.qa_profiles on delete cascade,
  revision bigint not null,
  snapshot jsonb not null,
  saved_at timestamptz not null,
  primary key(account,revision)
);
alter table public.qa_profiles enable row level security;
alter table public.qa_profile_history enable row level security;
revoke all on public.qa_profiles,public.qa_profile_history from public,anon,authenticated;
grant select on public.qa_profiles,public.qa_profile_history to authenticated;
create policy own_save on public.qa_profiles for select to authenticated using (account=(select auth.uid()));
create policy own_history on public.qa_profile_history for select to authenticated using (account=(select auth.uid()));

create function public.qa_save_profile(owner_id uuid, expected bigint, content jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  previous public.qa_profiles%rowtype;
  log jsonb := (content->>'journal:1')::jsonb;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then raise exception 'Account changed'; end if;
  if (log->>'type'='report' and jsonb_typeof(log->'entries')='object'
      and (log->>'pilot')::uuid is not null and log->>'version'='1') is not true
    then raise exception 'Invalid profile'; end if;
  if expected=0 then
    insert into public.qa_profiles(account,revision,snapshot) values(owner_id,1,content)
      on conflict do nothing;
    if found then return 1; end if;
    return null;
  end if;
  select * into previous from public.qa_profiles where account=owner_id for update;
  if not found or previous.revision is distinct from expected then return null; end if;
  if previous.snapshot=content then return previous.revision; end if;
  insert into public.qa_profile_history values(owner_id,previous.revision,previous.snapshot,previous.saved_at);
  delete from public.qa_profile_history where account=owner_id and revision<=expected-5;
  update public.qa_profiles set snapshot=content,revision=expected+1,saved_at=now() where account=owner_id;
  return expected+1;
end;
$$;
revoke all on function public.qa_save_profile(uuid,bigint,jsonb) from public,anon;
grant execute on function public.qa_save_profile(uuid,bigint,jsonb) to authenticated;
commit;

-- Apply once after russian-access.sql. Existing one-to-one reports stay separate.
begin;
create table public.qa_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 60),
  captain uuid not null references auth.users(id),
  route text check (route in ('step','radar-edge','color','git-start','pw-scope'))
);
create table public.qa_members (
  team uuid references public.qa_teams(id) on delete cascade,
  learner uuid references auth.users(id) on delete cascade,
  pilot uuid,
  callsign text not null default '' check (length(callsign)<=40),
  progress jsonb not null default '{}' check (jsonb_typeof(progress)='object' and octet_length(progress::text)<=100000),
  revision bigint not null default 0 check (revision>=0),
  primary key (team,learner)
);
create table public.qa_project_notes (
  team uuid not null,
  learner uuid not null,
  mission text not null check (length(mission) between 1 and 80),
  note text not null check (length(trim(note)) between 1 and 1200),
  sos boolean not null default false,
  answer text not null default '' check (length(answer)<=1200),
  sync_revision uuid not null default gen_random_uuid(),
  primary key (team,learner,mission),
  foreign key (team,learner) references public.qa_members on delete cascade
);

create index qa_teams_by_captain on public.qa_teams(captain,id);
create index qa_members_by_learner on public.qa_members(learner,team);
create index qa_reports_by_captain on public.qa_reports(captain,pilot);
create index qa_replies_by_captain on public.qa_replies(captain,pilot);

-- Two uploads can have the same client timestamp but different code-sharing settings.
alter table public.qa_reports add column sync_revision uuid not null default gen_random_uuid();
alter table public.qa_replies add column sync_revision uuid not null default gen_random_uuid();
create function public.qa_mark_sync_revision() returns trigger language plpgsql
set search_path = '' as $$
begin
  new.sync_revision := gen_random_uuid();
  return new;
end;
$$;
create trigger mark_report_revision before insert or update on public.qa_reports
  for each row execute function public.qa_mark_sync_revision();
create trigger mark_reply_revision before insert or update on public.qa_replies
  for each row execute function public.qa_mark_sync_revision();
create trigger mark_note_revision before insert or update on public.qa_project_notes
  for each row execute function public.qa_mark_sync_revision();

-- Avoid cyclic team/member policies; never trust a client-supplied captain ID.
create function public.qa_leads(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.qa_teams where id=t and captain=auth.uid());
$$;
create function public.qa_enrolled(t uuid,l uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.qa_members where team=t and learner=l and pilot is not null
    and (l=auth.uid() or public.qa_leads(t)));
$$;
revoke all on function public.qa_leads(uuid), public.qa_enrolled(uuid,uuid) from public,anon;
grant execute on function public.qa_leads(uuid), public.qa_enrolled(uuid,uuid) to authenticated;

alter table public.qa_teams enable row level security;
alter table public.qa_members enable row level security;
alter table public.qa_project_notes enable row level security;
revoke all on public.qa_teams,public.qa_members,public.qa_project_notes from public,anon,authenticated;
grant select,insert,update(route) on public.qa_teams to authenticated;
grant select,insert(team,learner),delete,update(pilot,callsign,progress,revision) on public.qa_members to authenticated;
grant select,insert(team,learner,mission,note,sos),update(note,sos,answer) on public.qa_project_notes to authenticated;

create policy team_read on public.qa_teams for select using (
  public.qa_is_language_owner() or captain=auth.uid() or exists(
    select 1 from public.qa_members where team=id and learner=auth.uid()));
create policy team_create on public.qa_teams for insert with check (public.qa_is_language_owner());
create policy team_dispatch on public.qa_teams for update using (captain=auth.uid() or public.qa_is_language_owner());
create policy member_read on public.qa_members for select using (
  learner=auth.uid() or public.qa_leads(team) or public.qa_is_language_owner());
create policy member_invite on public.qa_members for insert with check (
  public.qa_leads(team) or public.qa_is_language_owner());
create policy member_share on public.qa_members for update using (learner=auth.uid());
create policy member_remove on public.qa_members for delete using (
  learner=auth.uid() or public.qa_leads(team) or public.qa_is_language_owner());
create policy note_read on public.qa_project_notes for select using (public.qa_enrolled(team,learner));
create policy note_send on public.qa_project_notes for insert with check (
  learner=auth.uid() and public.qa_enrolled(team,learner));
create policy note_update on public.qa_project_notes for update using (public.qa_enrolled(team,learner));

create function public.qa_guard_project_update() returns trigger language plpgsql
set search_path = '' as $$
begin
  if tg_table_name='qa_members' then
    if new.pilot is null or (old.pilot is not null and new.pilot<>old.pilot) or new.revision<old.revision then
      raise exception 'Invalid pilot or stale progress';
    end if;
  elsif new.learner=auth.uid() then
    if new.answer<>old.answer then raise exception 'Only the captain can reply'; end if;
    if new.note<>old.note then new.answer := ''; end if;
  elsif new.note<>old.note or new.sos<>old.sos then
    raise exception 'Only the learner can change their note or SOS';
  end if;
  return new;
end;
$$;
create trigger guard_members before update on public.qa_members
  for each row execute function public.qa_guard_project_update();
create trigger guard_notes before update on public.qa_project_notes
  for each row execute function public.qa_guard_project_update();

create function public.qa_change_captain(t uuid, successor uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.qa_is_language_owner() then raise exception 'Commander only'; end if;
  update public.qa_teams set captain=successor where id=t;
  if not found then raise exception 'Unknown team'; end if;
end;
$$;
revoke all on function public.qa_change_captain(uuid,uuid) from public,anon;
grant execute on function public.qa_change_captain(uuid,uuid) to authenticated;
commit;

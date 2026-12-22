begin;

create policy captain_remove_report on public.qa_reports for delete to authenticated
  using (captain=auth.uid());

-- Keep moderation independent of card visibility, renames and rejoining.
create table public.qa_hidden_callsigns (
  captain uuid references auth.users(id) on delete cascade,
  learner uuid references auth.users(id) on delete cascade,
  primary key (captain,learner)
);
alter table public.qa_hidden_callsigns enable row level security;
revoke all on public.qa_hidden_callsigns from public,anon,authenticated;

create function public.qa_moderate_callsign(p uuid, hide boolean default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  student uuid;
begin
  select owner into student from public.qa_reports where pilot=p and captain=auth.uid();
  if not found then raise exception 'Crew captain required'; end if;
  if hide then
    insert into public.qa_hidden_callsigns values (auth.uid(),student) on conflict do nothing;
  elsif not hide then
    delete from public.qa_hidden_callsigns where captain=auth.uid() and learner=student;
  end if;
  return exists(select 1 from public.qa_hidden_callsigns where captain=auth.uid() and learner=student);
end;
$$;
revoke all on function public.qa_moderate_callsign(uuid,boolean) from public,anon;
grant execute on function public.qa_moderate_callsign(uuid,boolean) to authenticated;

-- Public cards belong to one mentoring relationship, never to a private profile.
create table public.qa_crew_cards (
  pilot uuid primary key references public.qa_reports(pilot) on delete cascade,
  callsign text not null check (length(callsign)<=40),
  hull text not null check (hull in ('rocket','saucer','shuttle','freighter')),
  paint integer not null check (paint between 0 and 4),
  stage integer not null check (stage between 0 and 4),
  achievements integer not null check (achievements between 0 and 1000),
  seen timestamptz not null default now()
);
alter table public.qa_crew_cards enable row level security;
revoke all on public.qa_crew_cards from public,anon,authenticated;

create function public.qa_crew_card(cmd text, card jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  p uuid;
begin
  select pilot into p from public.qa_reports where owner=auth.uid() and pilot=(card->>'pilot')::uuid;
  if not found then
    if cmd in ('ping','status') then return false; end if;
    raise exception 'Crew membership required';
  end if;
  if cmd='status' then
    return exists(select 1 from public.qa_crew_cards where pilot=p);
  elsif cmd='hide' then
    delete from public.qa_crew_cards where pilot=p;
    return false;
  elsif cmd='share' then
    insert into public.qa_crew_cards(pilot,callsign,hull,paint,stage,achievements)
      values(p,card->>'name',card->>'hull',(card->>'paint')::int,(card->>'stage')::int,(card->>'achievements')::int)
      on conflict (pilot) do nothing;
  elsif cmd is distinct from 'ping' then
    raise exception 'Unknown crew action';
  end if;
  update public.qa_crew_cards set callsign=card->>'name',hull=card->>'hull',paint=(card->>'paint')::int,
    stage=(card->>'stage')::int,achievements=(card->>'achievements')::int,seen=now() where pilot=p;
  return found;
end;
$$;

create function public.qa_crew_directory() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'captain',left(r.captain::text,8),
    'sharing',bool_or(r.owner=auth.uid() and c.pilot is not null),
    'private',count(*) filter (where c.pilot is null),
    'pilots',coalesce(jsonb_agg(jsonb_build_object(
      'self',r.owner=auth.uid(),'name',case when h.learner is null then c.callsign end,'hull',c.hull,'paint',c.paint,
      'online',c.seen>now()-interval '60 seconds','stage',c.stage,'achievements',c.achievements,
      'confirmed',(select count(*) from public.qa_ledger where account=r.owner and kind='mission')
    ) order by (c.seen>now()-interval '60 seconds') desc,case when h.learner is null then c.callsign end,c.pilot)
      filter (where c.pilot is not null),'[]'))
  from public.qa_reports r left join public.qa_crew_cards c on c.pilot=r.pilot
  left join public.qa_hidden_callsigns h on h.captain=r.captain and h.learner=r.owner
  where r.captain=(select captain from public.qa_reports where owner=auth.uid())
  group by r.captain;
$$;
revoke all on function public.qa_crew_card(text,jsonb),public.qa_crew_directory() from public,anon;
grant execute on function public.qa_crew_card(text,jsonb),public.qa_crew_directory() to authenticated;
commit;

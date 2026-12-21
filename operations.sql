-- Apply after economy.sql. Only public team events are streamed, never reports or notes.
begin;
alter table public.qa_ledger drop constraint qa_ledger_kind_check;
alter table public.qa_ledger add check (kind in ('welcome','mission','purchase','contract','raid','expedition'));

-- Compute once per progress write, rather than reading every full report on each heartbeat.
create function public.qa_completed_routes(progress jsonb) returns text[]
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
      ('pw-scope','pw-scope pw-priority pw-locator pw-action pw-wait pw-dialog pw-files pw-frame pw-tabs pw-network pw-privacy pw-device pw-final')
    ) as catalog(route,missions), passed
    where string_to_array(missions,' ') <@ passed.ids order by route
  );
$$;
revoke all on function public.qa_completed_routes(jsonb) from public,anon;
grant execute on function public.qa_completed_routes(jsonb) to authenticated;

alter table public.qa_members
  add column completed_routes text[] generated always as (public.qa_completed_routes(progress)) stored,
  add column contract text,
  add column specialty text,
  add column contracted boolean not null default false;

create table public.qa_beacons (
  team uuid not null references public.qa_teams on delete cascade,
  account uuid not null references auth.users on delete cascade,
  beacon uuid not null default gen_random_uuid() unique,
  location text not null,
  paint integer not null check (paint between 0 and 4),
  hull text not null check (hull in ('rocket','saucer','shuttle','freighter')),
  seen timestamptz not null default now(),
  primary key(team,account)
);
create table public.qa_events (
  id bigint generated always as identity primary key,
  team uuid not null references public.qa_teams on delete cascade,
  actor text not null,
  kind text not null,
  detail text,
  sent timestamptz not null default now()
);
create index qa_team_feed on public.qa_events(team,id desc);
create table public.qa_raids (
  team uuid not null references public.qa_teams on delete cascade,
  season text not null,
  seed integer not null,
  hits uuid[] not null default '{}',
  primary key(team,season)
);
create table public.qa_attempts (
  team uuid not null,
  learner uuid not null,
  retry_at timestamptz not null,
  primary key(team,learner),
  foreign key(team,learner) references public.qa_members on delete cascade
);
alter table public.qa_events enable row level security;
alter table public.qa_beacons enable row level security;
alter table public.qa_raids enable row level security;
alter table public.qa_attempts enable row level security;
revoke all on public.qa_events,public.qa_beacons,public.qa_raids,public.qa_attempts from public,anon,authenticated;
grant select on public.qa_events to authenticated;
create policy team_events on public.qa_events for select to authenticated using
  (public.qa_leads(team) or public.qa_enrolled(team,auth.uid()));
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.qa_events;
  end if;
end;
$$;

-- The captain's existing award transaction is the only source of contract completion.
create function public.qa_finish_contract() returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  if new.contract is not null and not new.contracted and new.contract=any(new.awarded)
    and not (new.contract=any(old.awarded)) then
    insert into public.qa_ledger(account,kind,reference,amount)
      values(new.learner,'contract',new.contract,25);
    new.contracted := true;
    insert into public.qa_events(team,actor,kind,detail)
      values(new.team,coalesce(nullif(new.callsign,''),'Pilot'),'contract',new.contract);
  end if;
  return new;
end;
$$;
create trigger complete_contract before update of awarded on public.qa_members
  for each row execute function public.qa_finish_contract();

create function public.qa_dispatch(t uuid, student uuid, job text, specialty_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.qa_leads(t) or student=auth.uid() then raise exception 'Captain only'; end if;
  if job is not null and (job !~ '^[a-zA-Z0-9-]{1,80}$' or specialty_name is null
      or specialty_name not in ('analyst','engineer','reviewer')) then raise exception 'Invalid contract'; end if;
  if exists(select 1 from public.qa_ledger where account=student and kind='mission' and reference=job)
    then raise exception 'Already confirmed'; end if;
  update public.qa_members set contract=job,specialty=specialty_name,contracted=false
    where team=t and learner=student and pilot is not null and (job is null or not job=any(awarded));
  if not found then raise exception 'No eligible learner'; end if;
end;
$$;

create function public.qa_needs_relay(t uuid,hits uuid[]) returns boolean
language sql stable set search_path = '' as $$
  select hits[1]=auth.uid() and hits[2]=auth.uid() and exists(
    select 1 from public.qa_members m join public.qa_teams g on g.id=m.team
    where m.team=t and m.learner not in (auth.uid(),g.captain) and m.pilot is not null);
$$;
revoke all on function public.qa_needs_relay(uuid,uuid[]) from public,anon,authenticated;

create function public.qa_orbit(t uuid, cmd text default 'read', payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  lead boolean := public.qa_leads(t);
  member boolean := public.qa_enrolled(t,me);
  actor_name text;
  target_name text;
  month_id text := to_char(now() at time zone 'UTC','YYYY-MM');
  raid public.qa_raids%rowtype;
  stage integer;
  expected integer;
  result text;
  retry timestamptz;
  route_id text;
  participants uuid[];
  finished integer;
  unpaid integer;
  my_contract text;
  handoff boolean := false;
begin
  if not (lead or member) then raise exception 'Team access required'; end if;
  select coalesce(nullif(callsign,''),'Pilot'),case when not contracted then contract end
    into actor_name,my_contract from public.qa_members
    where team=t and learner=me;
  if lead then actor_name := 'Captain'; end if;
  if cmd='expedition' then
    select route into route_id from public.qa_teams where id=t and captain=me for update;
    if not found then raise exception 'Captain only'; end if;
    if route_id is null or route_id is distinct from payload->>'route' then raise exception 'Refresh expedition'; end if;
  else
    select route into route_id from public.qa_teams where id=t;
  end if;
  if route_id is not null then
    select array_agg(m.learner order by m.learner),
      count(*) filter (where route_id=any(m.completed_routes)),
      count(*) filter (where l.account is null)
      into participants,finished,unpaid
      from public.qa_members m join public.qa_teams g on g.id=m.team
      left join public.qa_ledger l on l.account=m.learner and l.kind='expedition' and l.reference=route_id
      where m.team=t and m.pilot is not null and m.learner<>g.captain;
  end if;
  if cmd='expedition' then
    if finished=0 or finished is distinct from cardinality(participants) then raise exception 'Expedition incomplete'; end if;
    insert into public.qa_ledger(account,kind,reference,amount)
      select id,'expedition',route_id,200 from unnest(participants) as crew(id) order by id
      on conflict do nothing;
    if not found then raise exception 'Expedition already rewarded'; end if;
    unpaid := 0;
    insert into public.qa_events(team,actor,kind,detail) values(t,actor_name,'expedition',route_id);
  elsif cmd='ping' then
    if length(payload->>'location')>80 then raise exception 'Invalid location'; end if;
    insert into public.qa_beacons(team,account,location,paint,hull)
      values(t,me,payload->>'location',(payload->>'paint')::integer,coalesce(payload->>'hull','rocket'))
      on conflict(team,account) do update set seen=now(),location=excluded.location,paint=excluded.paint,hull=excluded.hull;
  elsif cmd='leave' then
    delete from public.qa_beacons where team=t and account=me;
    return '{}'::jsonb;
  elsif cmd in ('wave','help','thanks') then
    select case when public.qa_teams.captain=b.account then 'Captain' else coalesce(nullif(m.callsign,''),'Pilot') end
      into target_name from public.qa_beacons b join public.qa_teams on qa_teams.id=b.team
      left join public.qa_members m on m.team=b.team and m.learner=b.account
      where b.team=t and b.account<>me and b.beacon=(payload->>'target')::uuid
        and b.seen>now()-interval '60 seconds' and (m.pilot is not null or qa_teams.captain=b.account);
    if not found then raise exception 'Pilot offline'; end if;
    insert into public.qa_events(team,actor,kind,detail) values(t,actor_name,cmd,target_name);
  elsif cmd='launch' then
    if not lead then raise exception 'Captain only'; end if;
    insert into public.qa_raids(team,season,seed) values(t,month_id,10+floor(random()*80)::int);
    insert into public.qa_events(team,actor,kind,detail) values(t,actor_name,'launch',month_id);
  elsif cmd='strike' then
    if not member or lead then raise exception 'Learners only'; end if;
    select * into raid from public.qa_raids where team=t and season=month_id for update;
    stage := cardinality(raid.hits);
    if not found or stage>=3 or raid.seed is distinct from (payload->>'seed')::integer
      or stage is distinct from (payload->>'stage')::integer or month_id is distinct from payload->>'season'
      then raise exception 'Refresh raid'; end if;
    select retry_at into retry from public.qa_attempts where team=t and learner=me;
    if retry>now() then raise exception 'Retry after cooldown'; end if;
    -- Boundary mutation, zero-based locator index, then a staged snapshot.
    expected := case stage when 0 then raid.seed when 1 then raid.seed+1 else raid.seed-3 end;
    if (payload->>'answer')::integer is distinct from expected then
      insert into public.qa_attempts values(t,me,now()+interval '30 seconds')
        on conflict(team,learner) do update set retry_at=excluded.retry_at;
      result := 'miss';
    else
      if stage=2 and public.qa_needs_relay(t,raid.hits) then raise exception 'Another pilot must finish'; end if;
      update public.qa_raids set hits=array_append(hits,me),seed=10+floor(random()*80)::int
        where team=t and season=month_id returning * into raid;
      result := case when stage=2 then 'victory' else 'hit' end;
      insert into public.qa_events(team,actor,kind,detail) values(t,actor_name,result,month_id);
      if stage=2 then
        insert into public.qa_ledger(account,kind,reference,amount)
          select learner,'raid',month_id,100 from public.qa_members
          where team=t and pilot is not null and learner=any(raid.hits) on conflict do nothing;
        insert into public.qa_equipment(account,item)
          select learner,'nova' from public.qa_members
          where team=t and pilot is not null and learner=any(raid.hits) on conflict do nothing;
        update public.qa_teams set energy=energy+3 where id=t;
      end if;
    end if;
  elsif cmd is distinct from 'read' then raise exception 'Unknown operation';
  end if;
  select * into raid from public.qa_raids where team=t and season=month_id;
  select retry_at into retry from public.qa_attempts where team=t and learner=me;
  if cardinality(raid.hits)=2 then handoff := public.qa_needs_relay(t,raid.hits); end if;
  return jsonb_build_object(
    'route',route_id,'finished',finished,'participants',coalesce(cardinality(participants),0),
    'canReward',lead and unpaid>0 and finished=cardinality(participants),
    'rewarded',exists(select 1 from public.qa_ledger where account=me and kind='expedition' and reference=route_id),
    'contract',my_contract,'handoff',handoff,
    'season',month_id,'lead',lead,'result',result,'seed',raid.seed,'stage',cardinality(raid.hits),
    'cooldown',greatest(0,ceil(extract(epoch from retry-now()))),
    'energy',(select energy from public.qa_teams where id=t),
    'pilots',coalesce((select jsonb_agg(jsonb_build_object(
      'id',b.beacon,'self',b.account=me,'name',case when b.account=g.captain then 'Captain' else coalesce(nullif(m.callsign,''),'Pilot') end,
      'location',b.location,'paint',b.paint,'hull',b.hull,'role',m.specialty,
      'confirmed',(select count(*) from public.qa_ledger where account=b.account and kind='mission'),
      'items',array(select item from public.qa_equipment where account=b.account)
    ) order by b.beacon) from public.qa_beacons b join public.qa_teams g on g.id=b.team
      left join public.qa_members m on m.team=b.team and m.learner=b.account
      where b.team=t and b.seen>now()-interval '60 seconds' and (m.pilot is not null or b.account=g.captain)),'[]'),
    'events',coalesce((select jsonb_agg(e order by e.id desc) from
      (select id,actor,kind,detail,sent from public.qa_events where team=t order by id desc limit 20) e),'[]'));
end;
$$;
revoke all on function public.qa_orbit(uuid,text,jsonb),public.qa_dispatch(uuid,uuid,text,text) from public,anon;
grant execute on function public.qa_orbit(uuid,text,jsonb),public.qa_dispatch(uuid,uuid,text,text) to authenticated;
commit;

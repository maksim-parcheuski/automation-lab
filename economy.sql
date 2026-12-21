-- Apply once after fleet.sql.
begin;
alter table public.qa_teams add column energy integer not null default 0;
alter table public.qa_members add column awarded text[] not null default '{}';
-- Team creation must not allow setting the initial energy.
revoke insert on public.qa_teams from authenticated;
grant insert(name,captain) on public.qa_teams to authenticated;

create table public.qa_ledger (
  account uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('welcome','mission','purchase')),
  reference text not null,
  amount integer not null,
  created_at timestamptz not null default now(),
  primary key(account,kind,reference)
);
create table public.qa_equipment (
  account uuid not null references auth.users on delete cascade,
  item text not null,
  primary key(account,item)
);
alter table public.qa_ledger enable row level security;
alter table public.qa_equipment enable row level security;
revoke all on public.qa_ledger,public.qa_equipment from public,anon,authenticated;

create function public.qa_award(t uuid, student uuid, mission text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() = student or not public.qa_leads(t) then raise exception 'Captain only'; end if;
  update public.qa_members set awarded=array_append(awarded,mission)
    where team=t and learner=student and pilot is not null
    and mission ~ '^[a-zA-Z0-9-]{1,80}$' and (progress->mission->>'passed')::bigint > 0;
  if not found then raise exception 'Mission not completed'; end if;
  insert into public.qa_ledger(account,kind,reference,amount) values(student,'mission',mission,50);
  update public.qa_teams set energy=energy+1 where id=t and captain=auth.uid();
  if not found then raise exception 'Captain changed'; end if;
end;
$$;

create function public.qa_wallet(operation text default 'read', sku text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  player uuid := auth.uid();
  prices jsonb := '{"ion":100,"aegis":150,"delta":250,"orbit":400}';
  cost integer := (prices->>sku)::integer;
begin
  if player is null then raise exception 'Sign in required'; end if;
  -- Serialize spending for this account, including simultaneous purchases in different tabs.
  perform pg_advisory_xact_lock(hashtextextended(player::text,0));
  insert into public.qa_ledger(account,kind,reference,amount) values(player,'welcome','start',100)
    on conflict do nothing;
  if operation='buy' and cost is not null then
    if (select sum(amount) from public.qa_ledger where account=player) < cost then
      raise exception 'Insufficient QC';
    end if;
    insert into public.qa_ledger(account,kind,reference,amount) values(player,'purchase',sku,-cost);
    insert into public.qa_equipment values(player,sku);
  elsif operation='equip' and exists(select 1 from public.qa_ledger
    where account=player and kind='purchase' and reference=sku) then
    insert into public.qa_equipment values(player,sku) on conflict do nothing;
  elsif operation='remove' then
    delete from public.qa_equipment where account=player and item=sku;
  elsif operation is distinct from 'read' then raise exception 'Invalid wallet action';
  end if;
  return jsonb_build_object(
    'prices',prices,
    'balance',(select sum(amount) from public.qa_ledger where account=player),
    'equipped',array(select item from public.qa_equipment where account=player),
    'history',(select jsonb_agg(jsonb_build_object('kind',kind,'ref',reference,'amount',amount,'date',created_at)
      order by created_at desc) from public.qa_ledger where account=player));
end;
$$;
revoke all on function public.qa_wallet(text,text), public.qa_award(uuid,uuid,text) from public,anon;
grant execute on function public.qa_wallet(text,text), public.qa_award(uuid,uuid,text) to authenticated;
commit;

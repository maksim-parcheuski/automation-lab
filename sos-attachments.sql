-- Apply after crew.sql. No webhook or external network access is enabled here.
begin;
alter table public.qa_project_notes add column sos_attachment jsonb;
grant insert(sos_attachment),update(sos_attachment) on public.qa_project_notes to authenticated;

create function public.qa_valid_sos_attachment(snapshot jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select (jsonb_typeof(snapshot)='object'
    and jsonb_typeof(snapshot->'code')='string' and length(snapshot->>'code')<=20000
    and jsonb_typeof(snapshot->'error')='string' and length(snapshot->>'error')<=1000
    and snapshot=jsonb_build_object('code',snapshot->'code','error',snapshot->'error')) is true;
$$;
alter table public.qa_project_notes add constraint valid_sos_attachment
  check (sos_attachment is null or (sos and public.qa_valid_sos_attachment(sos_attachment)));

-- Runs after guard_notes. A reply preserves the learner's snapshot, a close removes it.
create function public.qa_guard_sos_attachment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.learner is distinct from auth.uid() then
    if new.sos_attachment is distinct from old.sos_attachment then
      raise exception 'Only the learner can change an SOS attachment';
    end if;
  elsif not new.sos then
    new.sos_attachment := null;
  elsif not old.sos or new.sos_attachment is distinct from old.sos_attachment then
    new.answer := '';
  end if;
  return new;
end;
$$;
create trigger guard_sos_attachment before update on public.qa_project_notes
  for each row execute function public.qa_guard_sos_attachment();

-- Never copy private report names, notes, code or errors to the webhook.
create table public.qa_sos_alerts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('personal','team')),
  callsign text check (length(callsign)<=40),
  mission text not null check (mission ~ '^[A-Za-z0-9_-]{1,80}$'),
  created_at timestamptz not null default now()
);
alter table public.qa_sos_alerts enable row level security;
revoke all on public.qa_sos_alerts from public,anon,authenticated;
create index qa_sos_alerts_age on public.qa_sos_alerts(created_at);

create function public.qa_open_sos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  mission_id text;
  item jsonb;
  previous jsonb := '{}';
  opened integer := 0;
begin
  if tg_table_name='qa_reports' then
    if tg_op='UPDATE' then previous := old.packet->'entries'; end if;
    for mission_id,item in select * from jsonb_each(new.packet->'entries') loop
      if item ? 'sosAttachment' and (item->'sos' is distinct from 'true'::jsonb
        or not public.qa_valid_sos_attachment(item->'sosAttachment')) then
        raise exception 'Invalid SOS attachment';
      end if;
      -- Bound webhook fan-out even if a client uploads a very large fabricated report.
      if opened<25 and item->'sos'='true'::jsonb and previous->mission_id->'sos' is distinct from 'true'::jsonb
        and mission_id ~ '^[A-Za-z0-9_-]{1,80}$' then
        insert into public.qa_sos_alerts(kind,mission,callsign) values ('personal',mission_id,
          (select c.callsign from public.qa_crew_cards c where c.pilot=new.pilot
            and not exists (select 1 from public.qa_hidden_callsigns h
              where h.captain=new.captain and h.learner=new.owner)));
        opened := opened+1;
      end if;
    end loop;
  elsif new.sos and (tg_op='INSERT' or not old.sos) and new.mission ~ '^[A-Za-z0-9_-]{1,80}$' then
    insert into public.qa_sos_alerts(kind,mission,callsign) values ('team',new.mission,
      (select m.callsign from public.qa_members m where m.team=new.team and m.learner=new.learner));
  end if;
  delete from public.qa_sos_alerts where created_at<now()-interval '1 day';
  return new;
end;
$$;
revoke all on function public.qa_open_sos() from public,anon,authenticated;
create trigger report_sos after insert or update on public.qa_reports
  for each row execute function public.qa_open_sos();
create trigger project_sos after insert or update on public.qa_project_notes
  for each row execute function public.qa_open_sos();
commit;

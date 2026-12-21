begin;
create table public.qa_reports (
  pilot uuid primary key,
  owner uuid not null unique references auth.users(id) on delete cascade,
  captain uuid not null references auth.users(id) on delete cascade,
  packet jsonb not null,
  unique (pilot,captain),
  check (owner <> captain),
  check ((packet->>'type' = 'report' and packet->>'pilot' = pilot::text
    and jsonb_typeof(packet->'entries') = 'object' and jsonb_typeof(packet->'updated') = 'number') is true),
  check (octet_length(packet::text) <= 5000000)
);
create table public.qa_replies (
  pilot uuid primary key,
  captain uuid not null,
  packet jsonb not null,
  foreign key (pilot,captain) references public.qa_reports(pilot,captain) on delete cascade,
  check ((packet->>'type' = 'reply' and packet->>'pilot' = pilot::text
    and jsonb_typeof(packet->'entries') = 'object' and jsonb_typeof(packet->'updated') = 'number') is true),
  check (octet_length(packet::text) <= 5000000)
);
alter table public.qa_reports enable row level security;
alter table public.qa_replies enable row level security;
revoke all on public.qa_reports,public.qa_replies from public,anon,authenticated;
grant select,insert,update,delete on public.qa_reports to authenticated;
grant select,insert,update on public.qa_replies to authenticated;
create policy read_report on public.qa_reports for select to authenticated
  using (auth.uid() in (owner,captain));
create policy send_report on public.qa_reports for insert to authenticated
  with check (auth.uid() = owner);
create policy revise_report on public.qa_reports for update to authenticated
  using (auth.uid() = owner) with check (auth.uid() = owner);
create policy withdraw_report on public.qa_reports for delete to authenticated
  using (auth.uid() = owner);
create policy read_reply on public.qa_replies for select to authenticated
  using (auth.uid() = captain or exists (
    select 1 from public.qa_reports r where r.pilot = qa_replies.pilot and r.owner = auth.uid()
  ));
create policy send_reply on public.qa_replies for insert to authenticated
  with check (auth.uid() = captain);
create policy revise_reply on public.qa_replies for update to authenticated
  using (auth.uid() = captain) with check (auth.uid() = captain);

create function public.qa_check_revision() returns trigger language plpgsql
set search_path = '' as $$
begin
  if new.pilot <> old.pilot or new.captain <> old.captain then
    raise exception 'Для смены капитана сначала отзови доступ';
  end if;
  if (new.packet->>'updated')::numeric < (old.packet->>'updated')::numeric then
    raise exception 'В облаке есть более новая версия';
  end if;
  return new;
end;
$$;
create trigger check_report before update on public.qa_reports
  for each row execute function public.qa_check_revision();
create trigger check_reply before update on public.qa_replies
  for each row execute function public.qa_check_revision();
commit;

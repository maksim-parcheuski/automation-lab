begin;

create table public.qa_russian_access (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.qa_russian_access enable row level security;
revoke all on public.qa_russian_access from public, anon, authenticated;
grant select, insert, delete on public.qa_russian_access to authenticated;

-- Use the GitHub provider ID, not editable user_metadata or the pilot alias.
create function public.qa_is_language_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.identities
    where user_id = auth.uid() and provider = 'github' and provider_id = '91889214'
  );
$$;
revoke all on function public.qa_is_language_owner() from public, anon;
grant execute on function public.qa_is_language_owner() to authenticated;

create policy read_language_access on public.qa_russian_access for select to authenticated
  using (user_id = (select auth.uid()) or (select public.qa_is_language_owner()));
create policy grant_language_access on public.qa_russian_access for insert to authenticated
  with check ((select public.qa_is_language_owner()));
create policy revoke_language_access on public.qa_russian_access for delete to authenticated
  using ((select public.qa_is_language_owner()));
commit;

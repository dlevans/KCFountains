-- Fountain Hop KC: accounts (18+ only) and saved progress.
-- Paste this whole file into Supabase > SQL Editor > New query, and press Run.
-- Safe to run more than once.

-- True only for people who ticked "I'm 18 or older" when they signed up.
create or replace function public.is_adult() returns boolean
language sql stable as $$
  select coalesce((auth.jwt() -> 'user_metadata' ->> 'adult')::boolean, false)
$$;

-- One row per explorer holding their whole save game.
create table if not exists public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  visits     jsonb not null default '{}'::jsonb,  -- { placeId: { at, verified } }
  riddles    jsonb not null default '{}'::jsonb,  -- { riddleId: { hint, revealed, solved } }
  trail      jsonb not null default '[]'::jsonb,  -- [[lat, lng], ...]
  pins       jsonb not null default '[]'::jsonb,  -- mystery pins they charted (photo stored in the photos bucket)
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

-- Let signed-in players reach the table (the policy below still limits them to their own row).
grant select, insert, update, delete on public.saves to authenticated;
revoke all on public.saves from anon;

drop policy if exists "own save, adults only" on public.saves;
create policy "own save, adults only" on public.saves
  for all to authenticated
  using (user_id = auth.uid() and public.is_adult())
  with check (user_id = auth.uid() and public.is_adult());

-- Private photo bucket. Each explorer can only touch files in their own folder: <user id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "own photos, adults only" on storage.objects;
create policy "own photos, adults only" on storage.objects
  for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_adult())
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_adult());

-- "Delete my account" button: removes the login and (by cascade) the save.
-- The app removes the person's photos first.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

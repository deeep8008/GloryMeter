-- GloryMeter Optional Cloud Sync Schema (Supabase Postgres)
-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.glorymeter_vaults (
  user_id uuid primary key references auth.users(id) on delete cascade,
  playlists jsonb not null default '[]'::jsonb,
  dsa_topics jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.glorymeter_vaults enable row level security;

drop policy if exists "Users can read their own vault" on public.glorymeter_vaults;
create policy "Users can read their own vault"
  on public.glorymeter_vaults
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own vault" on public.glorymeter_vaults;
create policy "Users can insert their own vault"
  on public.glorymeter_vaults
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own vault" on public.glorymeter_vaults;
create policy "Users can update their own vault"
  on public.glorymeter_vaults
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own vault" on public.glorymeter_vaults;
create policy "Users can delete their own vault"
  on public.glorymeter_vaults
  for delete
  using (auth.uid() = user_id);

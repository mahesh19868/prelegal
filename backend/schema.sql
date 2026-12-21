-- Run once in the Supabase SQL Editor to create the Prelegal schema.
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- Only the backend (secret key) may access this table.
alter table public.users enable row level security;

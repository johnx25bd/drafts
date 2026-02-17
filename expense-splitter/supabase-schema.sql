-- Run this in Supabase SQL Editor to set up the database
create table expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  paid_by text not null,
  total numeric(10,2) not null,
  items jsonb not null default '[]',
  created_at timestamptz default now()
);

-- Allow all operations (simple setup - no real auth needed for 3 friends)
alter table expenses enable row level security;
create policy "Allow all" on expenses
  for all using (true) with check (true);

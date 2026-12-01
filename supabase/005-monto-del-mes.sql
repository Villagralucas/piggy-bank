-- Piggy Bank: monto con el que arrancás cada mes
-- Pegalo en Supabase (proyecto piggy-bank) > SQL Editor > New query y tocá Run.
-- No toca ningún dato existente: solo crea una tabla nueva.

create table if not exists public.month_starts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'), -- ej. 2026-12
  amount numeric(14, 2) not null check (amount >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.month_starts enable row level security;

drop policy if exists "month_starts_select_own" on public.month_starts;
drop policy if exists "month_starts_insert_own" on public.month_starts;
drop policy if exists "month_starts_update_own" on public.month_starts;
drop policy if exists "month_starts_delete_own" on public.month_starts;
create policy "month_starts_select_own" on public.month_starts for select using (auth.uid() = user_id);
create policy "month_starts_insert_own" on public.month_starts for insert with check (auth.uid() = user_id);
create policy "month_starts_update_own" on public.month_starts for update using (auth.uid() = user_id);
create policy "month_starts_delete_own" on public.month_starts for delete using (auth.uid() = user_id);

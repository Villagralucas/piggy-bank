-- Piggy Bank: cada meta de ahorro pertenece a una cuenta.
-- Correr en Supabase > SQL Editor. Se puede correr más de una vez.
--
-- Solo agrega columnas: las metas que ya existen quedan "sin cuenta" y se les
-- elige una desde la app. Si se borra una cuenta, sus metas no se borran:
-- vuelven a quedar sin cuenta. La moneda se guarda en la meta para que una
-- meta en dólares siga en dólares aunque se borre su cuenta.

alter table public.savings_goals
  add column if not exists account_id uuid references public.accounts (id) on delete set null,
  add column if not exists currency text not null default 'ARS';

create index if not exists savings_goals_account_idx on public.savings_goals (account_id);

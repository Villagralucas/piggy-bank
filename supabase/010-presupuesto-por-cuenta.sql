-- Piggy Bank: cada cuenta tiene su propio presupuesto.
-- Correr en Supabase > SQL Editor. Se puede correr más de una vez.
--
-- Solo agrega dos columnas a las cuentas. El presupuesto general y los topes
-- por categoría que ya estaban cargados no se tocan: la app los ofrece como
-- punto de partida al definir el presupuesto de cada cuenta.
--
-- category_budgets guarda { "<id de categoría>": monto }. Al estar en la
-- cuenta, la papelera también los guarda y los restaura. Tiene que aceptar
-- null para poder restaurar cuentas borradas antes de este cambio.

alter table public.accounts
  add column if not exists monthly_budget numeric(14, 2)
    check (monthly_budget is null or monthly_budget >= 0),
  add column if not exists category_budgets jsonb;

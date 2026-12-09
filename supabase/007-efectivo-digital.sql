-- Piggy Bank: efectivo o digital en cada movimiento.
-- Correr en Supabase > SQL Editor. Se puede correr más de una vez.
--
-- Solo agrega una columna: no toca ningún dato. Los movimientos viejos
-- quedan vacíos (null) y la app los cuenta según el tipo de cuenta:
-- cuentas de tipo "Efectivo" como efectivo, el resto como digital.
-- Queda null-able a propósito, para que la papelera pueda restaurar
-- movimientos guardados antes de este cambio.

alter table public.transactions
  add column if not exists medium text check (medium in ('cash', 'digital'));

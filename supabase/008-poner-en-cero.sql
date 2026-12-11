-- Piggy Bank: "Poner en $ 0" guarda desde cuándo cuenta el saldo.
-- Correr en Supabase > SQL Editor. Se puede correr más de una vez.
--
-- Antes, poner una cuenta en $ 0 ajustaba el saldo inicial para compensar
-- los movimientos viejos. Si después se borraba uno de esos movimientos, el
-- saldo volvía a cambiar (por ejemplo, aparecía de nuevo un millón).
-- Ahora la cuenta guarda el momento en que se puso en $ 0 y el saldo solo
-- suma los movimientos cargados después. Solo agrega una columna.

alter table public.accounts
  add column if not exists reset_at timestamptz;

-- Piggy Bank: papelera para cuentas borradas.
-- Correr en Supabase > SQL Editor. Se puede correr más de una vez.
--
-- Antes de borrar una cuenta, la base guarda una copia de la cuenta, sus
-- movimientos y sus gastos fijos en public.trash. Desde la app se puede
-- restaurar durante 30 días (después la app limpia la papelera sola).

create table if not exists public.trash (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('account')),
  label text not null,
  data jsonb not null,
  deleted_at timestamptz not null default now()
);

create index if not exists trash_user_deleted_idx on public.trash (user_id, deleted_at desc);

alter table public.trash enable row level security;

-- Solo se lee y se borra desde la app; las filas las crea el trigger de abajo.
drop policy if exists "trash_select_own" on public.trash;
drop policy if exists "trash_delete_own" on public.trash;
create policy "trash_select_own" on public.trash for select using (auth.uid() = user_id);
create policy "trash_delete_own" on public.trash for delete using (auth.uid() = user_id);

-- Copia la cuenta y todo lo que se va a borrar en cascada.
create or replace function public.account_to_trash()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Si se está borrando el usuario entero, no hay nada que guardar.
  if not exists (select 1 from auth.users where id = old.user_id) then
    return old;
  end if;

  insert into public.trash (user_id, kind, label, data)
  values (
    old.user_id,
    'account',
    old.name,
    jsonb_build_object(
      'account', to_jsonb(old),
      'transactions', coalesce(
        (select jsonb_agg(to_jsonb(t)) from public.transactions t where t.account_id = old.id),
        '[]'::jsonb
      ),
      'recurring', coalesce(
        (select jsonb_agg(to_jsonb(r)) from public.recurring_transactions r where r.account_id = old.id),
        '[]'::jsonb
      )
    )
  );
  return old;
end;
$$;

drop trigger if exists accounts_to_trash on public.accounts;
create trigger accounts_to_trash
  before delete on public.accounts
  for each row execute function public.account_to_trash();

-- Vuelve a poner la cuenta con sus movimientos y gastos fijos.
-- Corre con los permisos del usuario (RLS), así que solo restaura lo propio.
create or replace function public.restore_from_trash(trash_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  item public.trash;
  acc public.accounts;
begin
  select * into item from public.trash where id = trash_id;
  if not found then
    raise exception 'No encontramos eso en la papelera';
  end if;

  acc := jsonb_populate_record(null::public.accounts, item.data -> 'account');
  if exists (select 1 from public.accounts where id = acc.id) then
    raise exception 'Esa cuenta ya está restaurada';
  end if;
  insert into public.accounts select acc.*;

  -- Si una categoría se borró mientras tanto, el movimiento queda sin categoría.
  insert into public.recurring_transactions
  select (jsonb_populate_record(
    null::public.recurring_transactions,
    case when exists (select 1 from public.categories c where c.id = (e ->> 'category_id')::uuid)
      then e else e - 'category_id' end
  )).*
  from jsonb_array_elements(item.data -> 'recurring') e;

  -- Igual con el gasto fijo que lo generó, por si ya no existe.
  insert into public.transactions
  select (jsonb_populate_record(null::public.transactions, b.e2)).*
  from jsonb_array_elements(item.data -> 'transactions') e
  cross join lateral (
    select case when exists (select 1 from public.categories c where c.id = (e ->> 'category_id')::uuid)
      then e else e - 'category_id' end as e1
  ) a
  cross join lateral (
    select case when exists (select 1 from public.recurring_transactions r where r.id = (a.e1 ->> 'recurring_id')::uuid)
      then a.e1 else a.e1 - 'recurring_id' end as e2
  ) b;

  delete from public.trash where id = trash_id;
end;
$$;

grant execute on function public.restore_from_trash(uuid) to authenticated;

import type { SupabaseClient } from "@supabase/supabase-js";
import type { TrashItem } from "@/lib/types";

/** Days a deleted account stays in the trash before it is gone for good. */
export const TRASH_DAYS = 30;

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** "12 movimientos y 2 gastos fijos" */
export function whatGoesWith(transactions: number, recurring: number) {
  const parts = [plural(transactions, "movimiento", "movimientos")];
  if (recurring > 0) parts.push(plural(recurring, "gasto fijo", "gastos fijos"));
  return parts.join(" y ");
}

/**
 * The user's trashed accounts, newest first. Anything older than TRASH_DAYS
 * is cleaned up first. `enabled` is false when the trash table does not exist
 * yet (supabase/006-papelera.sql not run): deletes are then permanent.
 */
export async function fetchTrash(
  supabase: SupabaseClient
): Promise<{ enabled: boolean; items: TrashItem[] }> {
  const cutoff = new Date(Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from("trash").delete().lt("deleted_at", cutoff);

  const { data, error } = await supabase
    .from("trash")
    .select("id, label, deleted_at, transactions:data->transactions, recurring:data->recurring")
    .order("deleted_at", { ascending: false });
  if (error) return { enabled: false, items: [] };

  const items = (data ?? []).map((row) => {
    const r = row as { id: string; label: string; deleted_at: string; transactions: unknown; recurring: unknown };
    return {
      id: r.id,
      label: r.label,
      deleted_at: r.deleted_at,
      transactions: Array.isArray(r.transactions) ? r.transactions.length : 0,
      recurring: Array.isArray(r.recurring) ? r.recurring.length : 0,
    };
  });
  return { enabled: true, items };
}

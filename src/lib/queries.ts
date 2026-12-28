import type { SupabaseClient } from "@supabase/supabase-js";
import type { Transaction } from "@/lib/types";

const PAGE = 1000;

/**
 * Every transaction of the signed-in user. Supabase returns at most 1000 rows
 * per request, so this pages through them to keep balances right over time.
 */
export async function fetchAllTransactions(
  supabase: SupabaseClient,
  { ascending = false }: { ascending?: boolean } = {}
): Promise<Transaction[]> {
  const all: Transaction[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("occurred_at", { ascending })
      .order("created_at", { ascending })
      .range(from, from + PAGE - 1);
    if (error || !data) break;
    all.push(...(data as Transaction[]));
    if (data.length < PAGE) break;
  }
  return all;
}

/**
 * One account's movements between two dates (both included), oldest first.
 * Null if any request failed, so a report never comes out incomplete.
 */
export async function fetchAccountTransactions(
  supabase: SupabaseClient,
  accountId: string,
  from: string,
  to: string
): Promise<Transaction[] | null> {
  const all: Transaction[] = [];
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("account_id", accountId)
      .gte("occurred_at", from)
      .lte("occurred_at", to)
      .order("occurred_at")
      .order("created_at")
      .order("id")
      .range(start, start + PAGE - 1);
    if (error || !data) return null;
    all.push(...(data as Transaction[]));
    if (data.length < PAGE) return all;
  }
}

import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";

/** Monthly spending budget for the current user, or null if not set (or the table doesn't exist yet). */
export async function getMonthlyBudget(): Promise<number | null> {
  if (await isDemo()) return demoStore.getMonthlyBudget();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("monthly_budget")
    .maybeSingle();

  if (error || !data || data.monthly_budget === null) return null;
  return Number(data.monthly_budget);
}

/**
 * Amount the user started each month with, keyed by "YYYY-MM".
 * Months without a value are simply missing (and so is everything if the table doesn't exist yet).
 */
export async function getMonthStarts(months: string[]): Promise<Record<string, number>> {
  if (await isDemo()) return demoStore.getMonthStarts();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("month_starts")
    .select("month, amount")
    .in("month", months);

  if (error || !data) return {};
  return Object.fromEntries(data.map((r) => [r.month as string, Number(r.amount)]));
}

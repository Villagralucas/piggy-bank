import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";

/**
 * The general budget from before each account had its own, or null. It no longer
 * applies to anything: it's only offered when defining an account's budget.
 */
export async function getGeneralBudget(): Promise<number | null> {
  if (await isDemo()) return demoStore.getGeneralBudget();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("monthly_budget")
    .maybeSingle();

  if (error || !data || data.monthly_budget === null) return null;
  return Number(data.monthly_budget);
}

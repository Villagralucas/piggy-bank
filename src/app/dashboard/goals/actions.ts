"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import type { ActionResult } from "@/lib/action-error";
import type { SavingsGoal } from "@/lib/types";

const MISSING_SQL = "Falta agregar la cuenta de las metas en Supabase (corré el SQL 009).";

/** The savings show up in Metas and in the Resumen card. */
function revalidateGoals() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/goals");
}

function isMissingColumn(error: { code?: string }) {
  return error.code === "42703" || error.code === "PGRST204";
}

export async function createGoal(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const target_amount = Number(formData.get("target_amount") ?? 0);
  const target_date = String(formData.get("target_date") ?? "") || null;
  const account_id = String(formData.get("account_id") ?? "") || null;

  if (!name) throw new Error("El nombre de la meta es obligatorio");
  if (!target_amount || target_amount <= 0)
    throw new Error("La meta debe ser mayor a 0");

  if (await isDemo()) {
    const currency = demoStore.getAccounts().find((a) => a.id === account_id)?.currency ?? "ARS";
    demoStore.createGoal({ name, target_amount, target_date, account_id, currency });
    revalidateGoals();
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  // The goal is in its account's currency.
  let currency = "ARS";
  if (account_id) {
    const { data: account } = await supabase
      .from("accounts")
      .select("currency")
      .eq("id", account_id)
      .maybeSingle();
    if (!account) throw new Error("No encontramos esa cuenta");
    currency = account.currency;
  }

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    name,
    target_amount,
    target_date,
    account_id,
    currency,
  });

  if (error) throw new Error(isMissingColumn(error) ? MISSING_SQL : error.message);

  revalidateGoals();
}

/** Moves a goal to another account of the same currency, keeping what's saved in it. */
export async function setGoalAccount(goalId: string, accountId: string): Promise<ActionResult> {
  const mismatch = "La cuenta tiene que ser de la misma moneda que la meta";

  if (await isDemo()) {
    const goal = demoStore.getGoals().find((g) => g.id === goalId);
    const account = demoStore.getAccounts().find((a) => a.id === accountId);
    if (!goal || !account) return { error: "No encontramos esa meta o esa cuenta" };
    if ((goal.currency ?? "ARS") !== account.currency) return { error: mismatch };
    demoStore.setGoalAccount(goalId, accountId);
    revalidateGoals();
    return {};
  }

  const supabase = await createClient();
  const [{ data: goalRow }, { data: account }] = await Promise.all([
    supabase.from("savings_goals").select("*").eq("id", goalId).maybeSingle(),
    supabase.from("accounts").select("currency").eq("id", accountId).maybeSingle(),
  ]);
  const goal = goalRow as SavingsGoal | null;
  if (!goal || !account) return { error: "No encontramos esa meta o esa cuenta" };
  if ((goal.currency ?? "ARS") !== account.currency) return { error: mismatch };

  const { error } = await supabase
    .from("savings_goals")
    .update({ account_id: accountId })
    .eq("id", goalId);
  if (error) return { error: isMissingColumn(error) ? MISSING_SQL : error.message };

  revalidateGoals();
  return {};
}

export async function addContribution(goalId: string, amount: number) {
  if (await isDemo()) {
    demoStore.addContribution(goalId, amount);
    revalidateGoals();
    return;
  }

  const supabase = await createClient();

  const { data: goal, error: fetchError } = await supabase
    .from("savings_goals")
    .select("current_amount")
    .eq("id", goalId)
    .single();

  if (fetchError) throw new Error(fetchError.message);

  const newAmount = Number(goal.current_amount) + amount;

  const { error } = await supabase
    .from("savings_goals")
    .update({ current_amount: Math.max(0, newAmount) })
    .eq("id", goalId);

  if (error) throw new Error(error.message);

  revalidateGoals();
}

export async function deleteGoal(goalId: string) {
  if (await isDemo()) {
    demoStore.deleteGoal(goalId);
    revalidateGoals();
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", goalId);

  if (error) throw new Error(error.message);

  revalidateGoals();
}

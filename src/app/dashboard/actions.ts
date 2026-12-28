"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";

const MISSING_ACCOUNT_BUDGETS =
  "Falta agregar el presupuesto por cuenta en Supabase (corré el SQL 010).";

async function updateAccountBudget(
  accountId: string,
  values: { monthly_budget: number | null } | { category_budgets: Record<string, number> }
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .update(values)
    .eq("id", accountId)
    .select("id");
  if (error) {
    throw new Error(
      error.code === "42703" || error.code === "PGRST204" ? MISSING_ACCOUNT_BUDGETS : error.message
    );
  }
  if (!data?.length) throw new Error("No encontramos esa cuenta");
}

/** Saves an account's monthly budget; null removes it. */
export async function setMonthlyBudget(accountId: string, amount: number | null) {
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
    throw new Error("Ingresá un monto válido");
  }

  if (await isDemo()) demoStore.setAccountBudget(accountId, amount);
  else await updateAccountBudget(accountId, { monthly_budget: amount });

  revalidatePath("/dashboard");
}

/** Saves the amount the user starts `month` ("YYYY-MM") with; null removes it. */
export async function setMonthStart(month: string, amount: number | null) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Mes inválido");
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
    throw new Error("Ingresá un monto válido");
  }

  if (await isDemo()) {
    demoStore.setMonthStart(month, amount);
    revalidatePath("/dashboard");
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { error } =
    amount === null
      ? await supabase.from("month_starts").delete().eq("user_id", user.id).eq("month", month)
      : await supabase.from("month_starts").upsert({
          user_id: user.id,
          month,
          amount,
          updated_at: new Date().toISOString(),
        });

  if (error) {
    throw new Error(
      error.code === "42P01" || error.code === "PGRST205" || error.message.includes("month_starts")
        ? "Falta crear la tabla del monto del mes en Supabase (corré el SQL 005)."
        : error.message
    );
  }

  revalidatePath("/dashboard");
}

export async function setDollarKind(kind: "blue" | "oficial") {
  const { cookies } = await import("next/headers");
  const { DOLLAR_COOKIE } = await import("@/lib/dollar");
  const store = await cookies();
  store.set(DOLLAR_COOKIE, kind === "oficial" ? "oficial" : "blue", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/dashboard", "layout");
}

/** Saves an account's limit per category; categories left out have none. */
export async function setCategoryBudgets(accountId: string, budgets: Record<string, number>) {
  for (const amount of Object.values(budgets)) {
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Ingresá montos válidos");
  }

  if (await isDemo()) demoStore.setCategoryBudgets(accountId, budgets);
  else await updateAccountBudget(accountId, { category_budgets: budgets });

  revalidatePath("/dashboard", "layout");
}

/** Shows this account's numbers across the app. */
export async function selectAccount(accountId: string) {
  const { cookies } = await import("next/headers");
  const { ACCOUNT_COOKIE } = await import("@/lib/selected-account");
  const store = await cookies();
  store.set(ACCOUNT_COOKIE, accountId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/dashboard", "layout");
}

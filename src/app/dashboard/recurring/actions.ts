"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import { argentinaNow, monthKey, syncRecurring } from "@/lib/recurring";
import type { ActionResult } from "@/lib/action-error";
import type { TransactionType } from "@/lib/types";

// These actions return `{ error }` instead of throwing: in production a thrown
// message never reaches the browser (it shows up as "Minified React error #441").

function revalidateAll() {
  revalidatePath("/dashboard", "layout");
}

const MISSING_TABLE =
  "Falta crear la tabla de gastos fijos en Supabase. Corré el archivo supabase/003-gastos-fijos.sql en el SQL Editor.";

function dbError(error: { code?: string; message: string }) {
  if (error.code === "42P01" || error.code === "PGRST205") return MISSING_TABLE;
  console.error("recurring_transactions:", error);
  return "No se pudo guardar en la base de datos. Probá de nuevo en un rato.";
}

export async function createRecurring(formData: FormData): Promise<ActionResult> {
  const account_id = String(formData.get("account_id") ?? "");
  const category_id = String(formData.get("category_id") ?? "") || null;
  const type = String(formData.get("type") ?? "expense") as TransactionType;
  const amount = Number(formData.get("amount") ?? 0);
  const description = String(formData.get("description") ?? "").trim();
  const day_of_month = Math.trunc(Number(formData.get("day_of_month") ?? 1));
  const includeThisMonth = formData.get("include_this_month") === "on";

  if (!description) return { error: "Poné un nombre, ej. Alquiler" };
  if (!account_id) return { error: "Seleccioná una cuenta" };
  if (!amount || amount <= 0) return { error: "El monto debe ser mayor a 0" };
  if (!(day_of_month >= 1 && day_of_month <= 31)) return { error: "El día tiene que ser entre 1 y 31" };

  // If this month's day already passed and the user doesn't want it loaded
  // (they probably already paid it), start counting from next month.
  const today = argentinaNow();
  const last_generated_month =
    !includeThisMonth && day_of_month <= today.getDate() ? monthKey(today) : null;

  const rule = { account_id, category_id, type, amount, description, day_of_month, last_generated_month };

  if (await isDemo()) {
    demoStore.createRecurring(rule);
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tu sesión venció. Volvé a iniciar sesión." };

    const { error } = await supabase.from("recurring_transactions").insert({ user_id: user.id, ...rule });
    if (error) return { error: dbError(error) };
  }

  await syncRecurring();
  revalidateAll();
  return {};
}

export async function setRecurringActive(ruleId: string, active: boolean): Promise<ActionResult> {
  // Resuming a paused rule shouldn't load the months it was paused.
  const patch: { active: boolean; last_generated_month?: string } = { active };
  if (active) {
    const today = argentinaNow();
    const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    patch.last_generated_month = monthKey(prev);
  }

  if (await isDemo()) {
    const rule = demoStore.getRecurring().find((r) => r.id === ruleId);
    if (active && rule?.last_generated_month && rule.last_generated_month > patch.last_generated_month!) {
      delete patch.last_generated_month;
    }
    demoStore.updateRecurring(ruleId, patch);
  } else {
    const supabase = await createClient();
    if (active) {
      const { data } = await supabase
        .from("recurring_transactions")
        .select("last_generated_month")
        .eq("id", ruleId)
        .maybeSingle();
      if (data?.last_generated_month && data.last_generated_month > patch.last_generated_month!) {
        delete patch.last_generated_month;
      }
    }
    const { error } = await supabase.from("recurring_transactions").update(patch).eq("id", ruleId);
    if (error) return { error: dbError(error) };
  }

  await syncRecurring();
  revalidateAll();
  return {};
}

export async function deleteRecurring(ruleId: string): Promise<ActionResult> {
  if (await isDemo()) {
    demoStore.deleteRecurring(ruleId);
  } else {
    const supabase = await createClient();
    const { error } = await supabase.from("recurring_transactions").delete().eq("id", ruleId);
    if (error) return { error: dbError(error) };
  }
  revalidateAll();
  return {};
}

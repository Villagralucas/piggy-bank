"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import type { AccountType } from "@/lib/types";
import type { ActionResult } from "@/lib/action-error";
import { selectAccount } from "@/app/dashboard/actions";

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/transactions");
}

export async function createAccount(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "cash") as AccountType;
  const currency = String(formData.get("currency") ?? "ARS").trim() || "ARS";
  const initial_balance = Number(formData.get("initial_balance") || 0);

  if (!name) throw new Error("El nombre de la cuenta es obligatorio");

  if (await isDemo()) {
    const account = demoStore.createAccount({ name, type, currency, initial_balance });
    await selectAccount(account.id);
    revalidateAll();
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      user_id: user.id,
      name,
      type,
      currency,
      initial_balance,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  // A new account starts on its own: the app switches to it, so its numbers
  // start from its initial balance instead of mixing in the other accounts.
  if (data?.id) await selectAccount(data.id);

  revalidateAll();
}

export async function deleteAccount(accountId: string) {
  if (await isDemo()) {
    demoStore.deleteAccount(accountId);
    revalidateAll();
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", accountId);

  if (error) throw new Error(error.message);

  revalidateAll();
}

/** Brings an account back from the trash, with its movements and fixed expenses. */
export async function restoreAccount(trashId: string): Promise<ActionResult> {
  if (await isDemo()) {
    demoStore.restoreFromTrash(trashId);
    revalidateAll();
    revalidatePath("/dashboard/recurring");
    return {};
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_from_trash", { trash_id: trashId });
  if (error) return { error: error.message };

  revalidateAll();
  revalidatePath("/dashboard/recurring");
  return {};
}

/** Deletes a trashed account for good. */
export async function purgeAccount(trashId: string): Promise<ActionResult> {
  if (await isDemo()) {
    demoStore.purgeFromTrash(trashId);
    revalidatePath("/dashboard/accounts");
    return {};
  }

  const supabase = await createClient();
  const { error } = await supabase.from("trash").delete().eq("id", trashId);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/accounts");
  return {};
}

/** Puts accounts at $ 0 without deleting movements: all of them, or only `accountId`. */
export async function resetAccountBalances(accountId?: string) {
  if (await isDemo()) {
    const resetAt = new Date().toISOString();
    for (const account of demoStore.getAccounts().filter((a) => !accountId || a.id === accountId)) {
      demoStore.resetAccount(account.id, resetAt);
    }
    revalidateAll();
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  // The balance starts at 0 and only counts movements loaded from now on.
  // (Before, the initial balance was adjusted to cancel the old movements, so
  // deleting one of them later brought its amount back.)
  let query = supabase
    .from("accounts")
    .update({ initial_balance: 0, reset_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (accountId) query = query.eq("id", accountId);
  const { error } = await query;
  if (error) throw new Error(error.message);

  revalidateAll();
}

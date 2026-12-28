import { cookies } from "next/headers";
import type { Account } from "@/lib/types";

/** Cookie with the account the user is looking at. */
export const ACCOUNT_COOKIE = "pb_cuenta";

/**
 * The account chosen in the account switcher. Accounts are never added up, so
 * there is always one: without a choice, or if that account was deleted, it's
 * the oldest one. Null only when the user has no accounts.
 */
export async function getSelectedAccount(accounts: Account[]): Promise<Account | null> {
  const store = await cookies();
  const id = store.get(ACCOUNT_COOKIE)?.value;
  // Pages load the accounts in different orders: sort so they all fall back to the same one.
  const oldest = [...accounts].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id)
  )[0];
  return accounts.find((a) => a.id === id) ?? oldest ?? null;
}

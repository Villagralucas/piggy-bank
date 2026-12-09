import { cookies } from "next/headers";
import type { Account } from "@/lib/types";

/** Cookie with the account the user is looking at ("" or missing = all accounts). */
export const ACCOUNT_COOKIE = "pb_cuenta";

/**
 * The account chosen in the account switcher, or null to show all of them.
 * An id that no longer exists (deleted account) falls back to all.
 */
export async function getSelectedAccount(accounts: Account[]): Promise<Account | null> {
  const store = await cookies();
  const id = store.get(ACCOUNT_COOKIE)?.value;
  return (id && accounts.find((a) => a.id === id)) || null;
}

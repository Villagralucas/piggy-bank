import { countsForBalance } from "@/lib/balances";
import type { Account, Medium, Transaction } from "@/lib/types";

export const MEDIUM_LABELS: Record<Medium, string> = { cash: "Efectivo", digital: "Digital" };

/** What a new movement in this account is, unless the user changes it. */
export function defaultMedium(account: Pick<Account, "type"> | undefined): Medium {
  return account?.type === "cash" ? "cash" : "digital";
}

/**
 * Efectivo or digital for a movement. Movements saved before this existed
 * have none: they count as the account's default (cash accounts → efectivo).
 */
export function mediumOf(t: Pick<Transaction, "medium">, account: Pick<Account, "type"> | undefined): Medium {
  return t.medium ?? defaultMedium(account);
}

/**
 * An account's balance split into efectivo and digital. The initial balance
 * goes to the account's default side.
 */
export function balanceByMedium(account: Account, transactions: Transaction[]): Record<Medium, number> {
  const split: Record<Medium, number> = { cash: 0, digital: 0 };
  split[defaultMedium(account)] += Number(account.initial_balance);
  for (const t of transactions) {
    if (!countsForBalance(account, t)) continue;
    const amount = Number(t.amount);
    split[mediumOf(t, account)] += t.type === "income" ? amount : -amount;
  }
  return split;
}

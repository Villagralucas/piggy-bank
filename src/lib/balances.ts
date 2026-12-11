import type { Account, Transaction } from "@/lib/types";

/**
 * Whether a movement counts for the account's balance. After "Poner en $ 0"
 * only movements loaded after that moment count, so deleting or editing an
 * older one doesn't move the balance again.
 */
export function countsForBalance(account: Account, t: Transaction) {
  if (t.account_id !== account.id) return false;
  if (!account.reset_at) return true;
  return Date.parse(t.created_at) > Date.parse(account.reset_at);
}

export function accountBalance(account: Account, transactions: Transaction[]) {
  return transactions
    .filter((t) => countsForBalance(account, t))
    .reduce((balance, t) => {
      return t.type === "income" ? balance + Number(t.amount) : balance - Number(t.amount);
    }, Number(account.initial_balance));
}

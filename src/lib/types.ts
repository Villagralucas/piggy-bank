export type AccountType = "cash" | "bank" | "card" | "savings" | "other";
export type TransactionType = "income" | "expense";
export type CategoryKind = "income" | "expense";
/** Where the money of a movement went or came from, inside its account. */
export type Medium = "cash" | "digital";

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  currency: string;
  initial_balance: number;
  created_at: string;
  /** When the account was put at $ 0: only movements loaded after this count for its balance. */
  reset_at?: string | null;
  /** Monthly spending limit of this account, in its currency. */
  monthly_budget?: number | null;
  /** Monthly limit per expense category in this account, by category id. */
  category_budgets?: Record<string, number> | null;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  created_at: string;
  /** General limit from before budgets were per account. See withAccountBudgets(). */
  monthly_budget?: number | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  description: string | null;
  occurred_at: string;
  created_at: string;
  recurring_id?: string | null;
  /** Efectivo o digital. Null on movements from before this existed: see mediumOf(). */
  medium?: Medium | null;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  /** Account the goal belongs to. Null on goals nobody assigned yet (or whose account was deleted). */
  account_id?: string | null;
  /** Missing until supabase/009 is run: pesos. */
  currency?: string;
  created_at: string;
}

export interface RecurringTransaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  day_of_month: number;
  active: boolean;
  /** Last month already generated, as "YYYY-MM". */
  last_generated_month: string | null;
  created_at: string;
}

/** An account in the trash, with what gets restored along with it. */
export interface TrashItem {
  id: string;
  label: string;
  deleted_at: string;
  transactions: number;
  recurring: number;
}

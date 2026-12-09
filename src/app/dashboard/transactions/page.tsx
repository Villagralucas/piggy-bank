import { createClient } from "@/lib/supabase/server";
import { fetchAllTransactions } from "@/lib/queries";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import { syncRecurring } from "@/lib/recurring";
import type { Account, Category, Transaction } from "@/lib/types";
import { MEDIUM_LABELS, mediumOf } from "@/lib/medium";
import { getSelectedAccount } from "@/lib/selected-account";
import { AccountSwitcher } from "@/components/accounts/account-switcher";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { BackupButtons } from "@/components/backup/backup-buttons";
import { TransactionsDataTable } from "@/components/transactions/data-table";
import type { TransactionRow } from "@/components/transactions/columns";
import {
  deleteTransaction,
  deleteTransactions,
} from "@/app/dashboard/transactions/actions";

export default async function TransactionsPage() {
  await syncRecurring();
  let accountsList: Account[];
  let categoriesList: Category[];
  let transactionsList: Transaction[];

  if (await isDemo()) {
    accountsList = [...demoStore.getAccounts()].sort((a, b) => a.name.localeCompare(b.name));
    categoriesList = [...demoStore.getCategories()].sort((a, b) => a.name.localeCompare(b.name));
    transactionsList = [...demoStore.getTransactions()].sort((a, b) =>
      b.occurred_at.localeCompare(a.occurred_at)
    );
  } else {
    const supabase = await createClient();
    const [{ data: accounts }, { data: categories }, { data: transactions }] =
      await Promise.all([
        supabase.from("accounts").select("*").order("name"),
        supabase.from("categories").select("*").order("name"),
        fetchAllTransactions(supabase).then((data) => ({ data })),
      ]);
    accountsList = (accounts ?? []) as Account[];
    categoriesList = (categories ?? []) as Category[];
    transactionsList = (transactions ?? []) as Transaction[];
  }

  // Only the movements of the account picked in the switcher, if any.
  const selected = await getSelectedAccount(accountsList);
  if (selected) transactionsList = transactionsList.filter((t) => t.account_id === selected.id);

  const accountMap = new Map(accountsList.map((a) => [a.id, a]));
  const categoryMap = new Map(categoriesList.map((c) => [c.id, c]));

  const rows: TransactionRow[] = transactionsList.map((t) => ({
    ...t,
    accountName: accountMap.get(t.account_id)?.name ?? "—",
    mediumLabel: MEDIUM_LABELS[mediumOf(t, accountMap.get(t.account_id))],
    currency: accountMap.get(t.account_id)?.currency ?? "ARS",
    category: t.category_id ? categoryMap.get(t.category_id) : undefined,
  }));

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
    <AccountSwitcher accounts={accountsList} selectedId={selected?.id ?? null} />
    <Card className="finance-card">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="font-heading text-xl">Movimientos</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <BackupButtons />
          <TransactionDialog accounts={accountsList} categories={categoriesList} defaultAccountId={selected?.id ?? null} />
        </div>
      </CardHeader>
      <CardContent>
        {accountsList.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Primero crea una cuenta en el Resumen para poder registrar
            movimientos.
          </p>
        ) : transactionsList.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {selected
              ? `Todavía no hay movimientos en ${selected.name}.`
              : "Todavía no hay movimientos registrados."}
          </p>
        ) : (
          <TransactionsDataTable
            data={rows}
            accounts={accountsList}
            categories={categoriesList}
            deleteTransaction={deleteTransaction}
            deleteTransactions={deleteTransactions}
          />
        )}
      </CardContent>
    </Card>
    </div>
  );
}

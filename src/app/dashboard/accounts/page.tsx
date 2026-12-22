import { createClient } from "@/lib/supabase/server";
import { fetchAllTransactions } from "@/lib/queries";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import { syncRecurring } from "@/lib/recurring";
import type { Account, AccountType, Transaction, TrashItem } from "@/lib/types";
import { accountBalance } from "@/lib/balances";
import { balanceByMedium } from "@/lib/medium";
import { formatCurrency } from "@/lib/utils";
import { getDollarRates, toPesos } from "@/lib/dollar";
import { DollarQuotes } from "@/components/dollar/dollar-quotes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AccountDialog } from "@/components/accounts/account-dialog";
import { ResetAccountsDialog } from "@/components/accounts/reset-accounts-dialog";
import { ResetBalanceButton } from "@/components/accounts/reset-balance-button";
import { DeleteButton } from "@/components/delete-button";
import { deleteAccount } from "@/app/dashboard/accounts/actions";
import { TrashList } from "@/components/accounts/trash-list";
import { TRASH_DAYS, fetchTrash, whatGoesWith } from "@/lib/trash";
import { getSelectedAccount } from "@/lib/selected-account";
import { ViewAccountButton } from "@/components/accounts/view-account-button";
import { cn } from "@/lib/utils";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Efectivo",
  bank: "Banco",
  card: "Tarjeta",
  savings: "Ahorros",
  other: "Otro",
};

export default async function AccountsPage() {
  await syncRecurring();
  let accountsList: Account[];
  let transactionsList: Transaction[];
  let recurringAccountIds: string[];
  let trash: { enabled: boolean; items: TrashItem[] };

  if (await isDemo()) {
    accountsList = demoStore.getAccounts();
    transactionsList = demoStore.getTransactions();
    recurringAccountIds = demoStore.getRecurring().map((r) => r.account_id);
    trash = { enabled: true, items: demoStore.getTrash() };
  } else {
    const supabase = await createClient();
    const [{ data: accounts }, { data: transactions }, { data: recurring }, trashResult] = await Promise.all([
      supabase.from("accounts").select("*").order("created_at", { ascending: true }),
      fetchAllTransactions(supabase).then((data) => ({ data })),
      supabase.from("recurring_transactions").select("account_id"),
      fetchTrash(supabase),
    ]);
    accountsList = (accounts ?? []) as Account[];
    transactionsList = (transactions ?? []) as Transaction[];
    recurringAccountIds = ((recurring ?? []) as { account_id: string }[]).map((r) => r.account_id);
    trash = trashResult;
  }

  const countBy = (ids: string[]) =>
    ids.reduce((m, id) => m.set(id, (m.get(id) ?? 0) + 1), new Map<string, number>());
  const txCount = countBy(transactionsList.map((t) => t.account_id));
  const recurringCount = countBy(recurringAccountIds);

  const [rates, selected] = await Promise.all([getDollarRates(), getSelectedAccount(accountsList)]);
  const balances = new Map(accountsList.map((a) => [a.id, accountBalance(a, transactionsList)]));
  const splits = new Map(accountsList.map((a) => [a.id, balanceByMedium(a, transactionsList)]));
  // At $ 0 in total and in both cash and digital: nothing left to reset.
  const isZero = (id: string) =>
    [balances.get(id)!, splits.get(id)!.cash, splits.get(id)!.digital].every((n) => Math.round(n * 100) === 0);
  const hasUsd = accountsList.some((a) => a.currency === "USD");
  const totalPesos = accountsList.reduce(
    (sum, a) => (a.currency === "USD" && !rates ? sum : sum + toPesos(balances.get(a.id)!, a.currency, rates)),
    0
  );

  return (
    <div className="flex flex-col gap-6">
    <Card className="finance-card">
      <CardContent className="grid gap-4 md:grid-cols-[1fr_minmax(0,26rem)] md:items-center">
        <div>
          <p className="finance-label">Total en pesos</p>
          <p className="mt-2 font-heading text-3xl font-semibold tracking-tight tabular-nums">
            {formatCurrency(totalPesos)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {!hasUsd
              ? "Si tenés ahorros en dólares, creá una cuenta en USD y la sumamos en pesos."
              : rates
                ? `Tus dólares convertidos al ${rates.selected.kind === "blue" ? "blue" : "oficial"} compra (${formatCurrency(rates.selected.buy)}).`
                : "No pudimos traer la cotización: el total no incluye tus cuentas en dólares."}
          </p>
        </div>
        {rates ? (
          <DollarQuotes rates={rates} />
        ) : (
          <p className="text-sm text-muted-foreground">Cotización del dólar no disponible ahora.</p>
        )}
      </CardContent>
    </Card>
    <Card className="finance-card">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="font-heading text-xl">Cuentas</CardTitle>
        <div className="flex items-center gap-2">
          {accountsList.length > 0 && (
            <ResetAccountsDialog
              accounts={accountsList.map((a) => ({
                id: a.id,
                name: a.name,
                currency: a.currency,
                balance: balances.get(a.id)!,
                isZero: isZero(a.id),
              }))}
            />
          )}
          <AccountDialog />
        </div>
      </CardHeader>
      <CardContent>
        {accountsList.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no tienes cuentas. Crea una para empezar a registrar movimientos.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {accountsList.map((account) => (
              <div
                key={account.id}
                className={cn(
                  "finance-panel flex flex-col gap-3 rounded-lg p-4",
                  selected?.id === account.id && "ring-2 ring-primary"
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">{account.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {ACCOUNT_TYPE_LABELS[account.type]} · {account.currency}
                    </p>
                  </div>
                  <DeleteButton
                    id={account.id}
                    action={deleteAccount}
                    title={`¿Eliminar "${account.name}"?`}
                    warning={
                      trash.enabled
                        ? `Junto con la cuenta se van a la papelera ${whatGoesWith(txCount.get(account.id) ?? 0, recurringCount.get(account.id) ?? 0)}. Podés restaurar todo durante ${TRASH_DAYS} días.`
                        : `Junto con la cuenta se borran para siempre ${whatGoesWith(txCount.get(account.id) ?? 0, recurringCount.get(account.id) ?? 0)}. No se puede deshacer.`
                    }
                    confirmLabel={trash.enabled ? "Mandar a la papelera" : "Borrar todo"}
                    successMessage={trash.enabled ? "Cuenta en la papelera" : "Cuenta eliminada"}
                  />
                </div>
                <div>
                  <p className="font-heading text-2xl font-semibold tracking-tight">
                    {formatCurrency(balances.get(account.id)!, account.currency)}
                  </p>
                  {account.currency === "USD" && rates && (
                    <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                      ≈ {formatCurrency(toPesos(balances.get(account.id)!, "USD", rates))} al{" "}
                      {rates.selected.kind === "blue" ? "blue" : "oficial"}
                    </p>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-2 border-t pt-3 text-sm">
                  {(["cash", "digital"] as const).map((m) => (
                    <div key={m}>
                      <dt className="text-xs text-muted-foreground">{m === "cash" ? "Efectivo" : "Digital"}</dt>
                      <dd className="font-medium tabular-nums">
                        {formatCurrency(splits.get(account.id)![m], account.currency)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex items-center justify-between gap-2">
                  {accountsList.length > 1 ? (
                    <ViewAccountButton id={account.id} active={selected?.id === account.id} />
                  ) : (
                    <span />
                  )}
                  {!isZero(account.id) && (
                    <ResetBalanceButton account={{ id: account.id, name: account.name }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
    {trash.items.length > 0 && (
      <Card className="finance-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Papelera</CardTitle>
          <p className="text-sm text-muted-foreground">
            Cuentas que borraste. Al restaurarlas vuelven con sus movimientos y gastos fijos.
          </p>
        </CardHeader>
        <CardContent>
          <TrashList items={trash.items} />
        </CardContent>
      </Card>
    )}
    </div>
  );
}

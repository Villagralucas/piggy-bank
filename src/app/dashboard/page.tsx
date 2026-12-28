import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fetchAllTransactions } from "@/lib/queries";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import { syncRecurring } from "@/lib/recurring";
import { getMonthStarts, getMonthlyBudget } from "@/lib/settings";
import { getDollarRates, toPesos } from "@/lib/dollar";
import { ALERT_THRESHOLD, categoryBudgetStatus } from "@/lib/budget-alerts";
import { CategoryBudgetsDialog } from "@/components/dashboard/category-budgets-dialog";
import { categoryShade } from "@/lib/palette";
import { DollarQuotes } from "@/components/dollar/dollar-quotes";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";
import { AccountSwitcher } from "@/components/accounts/account-switcher";
import { getSelectedAccount } from "@/lib/selected-account";
import { plural } from "@/lib/trash";
import { accountBalance } from "@/lib/balances";
import type { Account, Category, SavingsGoal, Transaction } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { BudgetDialog } from "@/components/dashboard/budget-dialog";
import { TrendCard, type TrendPoint } from "@/components/dashboard/trend-card";
import { StatCarousel } from "@/components/dashboard/stat-carousel";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  PiggyBank,
  Scale,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";

const MONTH_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MONTH_LONG = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function monthKeyOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function sumBy(list: Transaction[], type: Transaction["type"]) {
  return list.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
}

/** % change vs. previous value, or null when there's nothing to compare against. */
function percentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { nuevo, bienvenida } = await searchParams;
  await syncRecurring();
  let accountsList: Account[];
  let transactionsList: Transaction[];
  let categoriesList: Category[];
  let goalsList: SavingsGoal[];

  if (await isDemo()) {
    accountsList = demoStore.getAccounts();
    transactionsList = demoStore.getTransactions();
    categoriesList = demoStore.getCategories();
    goalsList = demoStore.getGoals();
  } else {
    const supabase = await createClient();
    const [{ data: accounts }, { data: transactions }, { data: categories }, { data: goals }] =
      await Promise.all([
        supabase.from("accounts").select("*").order("name", { ascending: true }),
        fetchAllTransactions(supabase).then((data) => ({ data })),
        supabase.from("categories").select("*").order("name", { ascending: true }),
        supabase.from("savings_goals").select("*"),
      ]);
    accountsList = (accounts ?? []) as Account[];
    transactionsList = (transactions ?? []) as Transaction[];
    categoriesList = (categories ?? []) as Category[];
    goalsList = (goals ?? []) as SavingsGoal[];
  }
  const now = new Date();
  const thisKey = monthKeyOf(now);
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = monthKeyOf(prevDate);
  const [budget, rates, monthStarts, selected] = await Promise.all([
    getMonthlyBudget(),
    getDollarRates(),
    getMonthStarts([thisKey]),
    getSelectedAccount(accountsList),
  ]);

  const currencyOf = new Map(accountsList.map((a) => [a.id, a.currency]));
  // With an account picked in the switcher, every number here is only that
  // account's, in its own currency. With "Todas", everything is added up in
  // pesos: movements of USD accounts are converted at the chosen dollar (or
  // left out if there's no quote today).
  const allTransactions = selected
    ? transactionsList.filter((t) => t.account_id === selected.id)
    : transactionsList;
  const displayCurrency = selected?.currency ?? "ARS";
  const money = (n: number) => formatCurrency(n, displayCurrency);
  transactionsList = selected
    ? allTransactions.map((t) => ({ ...t, amount: Number(t.amount) }))
    : allTransactions
        .filter((t) => rates || currencyOf.get(t.account_id) !== "USD")
        .map((t) => ({ ...t, amount: toPesos(Number(t.amount), currencyOf.get(t.account_id) ?? "ARS", rates) }));

  const thisMonth = transactionsList.filter((t) => t.occurred_at.startsWith(thisKey));
  const prevMonth = transactionsList.filter((t) => t.occurred_at.startsWith(prevKey));

  const monthIncome = sumBy(thisMonth, "income");
  const monthExpense = sumBy(thisMonth, "expense");
  const monthBalance = monthIncome - monthExpense;
  // Each month starts from zero: what the user loaded for the month, plus
  // this month's income, minus this month's spending.
  // For a single account, what's left is simply its balance (initial balance
  // plus all its income minus all its spending): a new account starts at its
  // initial balance, 0 by default.
  const monthStart = selected ? null : (monthStarts[thisKey] ?? null);
  const monthAvailable = selected ? accountBalance(selected, transactionsList) : (monthStart ?? 0) + monthBalance;
  const incomeChange = percentChange(monthIncome, sumBy(prevMonth, "income"));
  const expenseChange = percentChange(monthExpense, sumBy(prevMonth, "expense"));

  // Savings follow the account too: only its goals, or all of them in pesos.
  const goalsInView = selected
    ? goalsList.filter((g) => g.account_id === selected.id)
    : goalsList.filter((g) => rates || g.currency !== "USD");
  const sumGoals = (key: "current_amount" | "target_amount") =>
    goalsInView.reduce(
      (s, g) => s + (selected ? Number(g[key]) : toPesos(Number(g[key]), g.currency ?? "ARS", rates)),
      0
    );
  const totalSaved = sumGoals("current_amount");
  const totalGoalTarget = sumGoals("target_amount");
  const goalsWithoutAccount = goalsList.filter((g) => !g.account_id).length;

  const budgetLeft = budget !== null ? budget - monthExpense : null;
  const budgetUsed = budget ? Math.min(100, Math.round((monthExpense / budget) * 100)) : 0;

  // Spending by category this month, biggest first
  const categoryMap = new Map(categoriesList.map((c) => [c.id, c]));
  const byCategory = new Map<string, { name: string; color: string; value: number; budget: number | null }>();
  for (const t of thisMonth.filter((t) => t.type === "expense")) {
    const c = t.category_id ? categoryMap.get(t.category_id) : undefined;
    const key = c?.name ?? "Sin categoría";
    const entry = byCategory.get(key) ?? {
      name: key,
      color: c?.color ?? "#94a3b8",
      value: 0,
      budget: c?.monthly_budget ? Number(c.monthly_budget) : null,
    };
    entry.value += Number(t.amount);
    byCategory.set(key, entry);
  }
  const categoryRanking = [...byCategory.values()]
    .sort((a, b) => b.value - a.value)
    .map((c, i, all) => ({ ...c, color: categoryShade(i, all.length) }));
  const topCategory = categoryRanking[0]?.value ?? 0;

  // Budget alerts: categories at 80%+ of their limit, and the overall budget.
  const budgetStatus = categoryBudgetStatus(categoriesList, thisMonth);
  const spentById: Record<string, number> = {};
  for (const t of thisMonth) {
    if (t.type === "expense" && t.category_id) {
      spentById[t.category_id] = (spentById[t.category_id] ?? 0) + Number(t.amount);
    }
  }
  const alerts = budgetStatus
    .filter((b) => b.ratio >= ALERT_THRESHOLD)
    .sort((a, b) => b.ratio - a.ratio);

  // Last 12 months for the trend chart
  const trend: TrendPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthTx = transactionsList.filter((t) => t.occurred_at.startsWith(monthKeyOf(d)));
    trend.push({
      month: `${MONTH_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      Ingresos: sumBy(monthTx, "income"),
      Gastos: sumBy(monthTx, "expense"),
    });
  }

  const recentTransactions = [...allTransactions]
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    .slice(0, 6);

  return (
    <div className="page-fill flex flex-col gap-4 lg:gap-5">
      {bienvenida === "1" && <WelcomeBanner hasAccounts={accountsList.length > 0} />}

      <AccountSwitcher accounts={accountsList} selectedId={selected?.id ?? null} />

      {/* Dollar quotes on phones (the sidebar shows them on desktop) */}
      {rates && <DollarQuotes rates={rates} className="lg:hidden" />}
      {/* The trigger lives in the nav (sidebar / bottom "+"); this opens on QUICK_ADD_EVENT. */}
      <div className="hidden">
        <TransactionDialog
          accounts={accountsList}
          categories={categoriesList}
          triggerLabel="Agregar movimiento"
          size="lg"
          defaultOpen={nuevo === "gasto" || nuevo === "ingreso"}
          defaultType={nuevo === "ingreso" ? "income" : "expense"}
          listenQuickAdd
          defaultAccountId={selected?.id ?? null}
        />
      </div>

      {/* Budget alerts */}
      {(alerts.length > 0 || (budget && monthExpense / budget >= ALERT_THRESHOLD)) && (
        <div className="finance-card flex flex-col gap-2 rounded-2xl border p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <TriangleAlert className="size-4 text-warning" />
            Ojo con el presupuesto
          </p>
          <ul className="flex flex-col gap-1.5 text-sm">
            {budget !== null && budget > 0 && monthExpense / budget >= ALERT_THRESHOLD && (
              <AlertRow name="Total del mes" ratio={monthExpense / budget} spent={monthExpense} limit={budget} currency={displayCurrency} />
            )}
            {alerts.map((a) => (
              <AlertRow key={a.id} name={a.name} ratio={a.ratio} spent={a.spent} limit={a.budget} currency={displayCurrency} />
            ))}
          </ul>
        </div>
      )}

      {/* Stat cards */}
      <StatCarousel>
        <StatCard
          icon={Scale}
          label={selected ? `Te queda en ${selected.name}` : `Te queda en ${MONTH_LONG[now.getMonth()]}`}
          dataTour="disponible"
          value={money(monthAvailable)}
          valueClassName={monthAvailable >= 0 ? "text-success" : "text-destructive"}
          footer={
            <span className={monthAvailable >= 0 ? "text-success" : "text-destructive"}>
              {selected
                ? monthAvailable >= 0
                  ? "Saldo de la cuenta"
                  : "La cuenta está en rojo"
                : monthAvailable >= 0
                  ? "Cerrás en verde"
                  : "Vas en rojo este mes"}
            </span>
          }
          note={
            selected
              ? selected.reset_at
                ? `Desde que la pusiste en $ 0 el ${formatDate(selected.reset_at.slice(0, 10))}: ingresos menos gastos`
                : Number(selected.initial_balance) > 0
                ? `Arrancó con ${money(Number(selected.initial_balance))}, más ingresos, menos gastos`
                : "Arrancó en 0: ingresos menos gastos de esta cuenta"
              : monthStart
              ? `Arrancaste con ${money(monthStart)}, más ingresos, menos gastos`
              : "Ingresos menos gastos del mes"
          }
        />
        <StatCard
          icon={TrendingUp}
          label="Ingresos"
          value={money(monthIncome)}
          footer={<Change value={incomeChange} goodWhenUp />}
          note="Lo que entró este mes"
        />
        <StatCard
          icon={TrendingDown}
          label="Gastos"
          dataTour="presupuesto"
          value={money(monthExpense)}
          action={<BudgetDialog budget={budget} />}
          footer={
            budget === null ? (
              <Change value={expenseChange} goodWhenUp={false} />
            ) : (
              <span className={budgetLeft! >= 0 ? "text-success" : "text-destructive"}>
                {budgetLeft! >= 0 ? "Dentro del presupuesto" : "Te pasaste del presupuesto"}
              </span>
            )
          }
          note={
            budget === null
              ? "Definí un presupuesto para controlarlo"
              : budgetLeft! >= 0
                ? `Te quedan ${money(budgetLeft!)} de ${money(budget)}`
                : `Gastaste ${money(-budgetLeft!)} de más`
          }
        >
          {budget !== null && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  budgetUsed >= 100 ? "bg-destructive" : budgetUsed >= 80 ? "bg-warning" : "bg-primary"
                )}
                style={{ width: `${budgetUsed}%` }}
              />
            </div>
          )}
        </StatCard>
        <StatCard
          icon={PiggyBank}
          label={selected ? `Ahorro en ${selected.name}` : "Ahorro guardado"}
          value={money(totalSaved)}
          footer={
            <Link href="/dashboard/goals" className="inline-flex items-center gap-1 hover:underline">
              Mis metas <ArrowRight className="size-3.5" />
            </Link>
          }
          note={
            goalsInView.length > 0
              ? `De ${money(totalGoalTarget)} en ${plural(goalsInView.length, "meta", "metas")}`
              : selected && goalsWithoutAccount > 0
                ? `Tenés ${plural(goalsWithoutAccount, "meta", "metas")} sin cuenta: elegile una en Metas`
                : selected
                  ? "Esta cuenta no tiene metas de ahorro"
                  : goalsList.length > 0
                    ? "Sin cotización para sumar tus metas en dólares"
                    : "Todavía no tenés metas de ahorro"
          }
        />
      </StatCarousel>

      {/* Trend + categories + recent: side by side on wide screens so it all fits in one screen */}
      <div className="grid gap-4 lg:grid-cols-5 xl:grid-cols-12">
        <Card className="finance-card lg:col-span-3 xl:col-span-5">
          <CardContent className="flex-1">
            <TrendCard data={trend} currency={displayCurrency} />
          </CardContent>
        </Card>
        <Card className="finance-card lg:col-span-2 xl:col-span-3" data-tour="categorias">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <p className="finance-label">Gastos por categoría</p>
              <CategoryBudgetsDialog categories={categoriesList} spentById={spentById} />
            </div>
            <CardTitle className="font-heading text-xl xl:text-lg">
              En qué se te fue la plata este mes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryRanking.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no hay gastos este mes.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {categoryRanking.slice(0, 5).map((c) => (
                  <li key={c.name}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <span className="font-medium tabular-nums">{money(c.value)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          c.budget && (c.value >= c.budget ? "bg-destructive" : c.value >= c.budget * ALERT_THRESHOLD ? "bg-warning" : "")
                        )}
                        style={{
                          width: `${Math.max(4, Math.min(100, Math.round((c.value / (c.budget ?? topCategory)) * 100)))}%`,
                          backgroundColor:
                            c.budget && c.value >= c.budget * ALERT_THRESHOLD ? undefined : c.color,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {Math.round((c.value / monthExpense) * 100)}% de tus gastos
                      {c.budget !== null &&
                        (c.value > c.budget
                          ? ` · te pasaste ${money(c.value - c.budget)}`
                          : ` · quedan ${money(c.budget - c.value)} de ${money(c.budget)}`)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

      {/* Recent */}
      <Card className="finance-card lg:col-span-5 xl:col-span-4">
        <CardHeader className="flex flex-row items-end justify-between">
          <div>
            <p className="finance-label">Actividad reciente</p>
            <CardTitle className="mt-1 font-heading text-xl xl:text-lg">Últimos movimientos</CardTitle>
          </div>
          <Link
            href="/dashboard/transactions"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver todos <ArrowRight className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {accountsList.length === 0
                ? "Empezá creando una cuenta (efectivo, banco…) en la sección Cuentas."
                : "Todavía no registraste movimientos."}
            </p>
          ) : (
            <div className="grid rounded-xl border px-4 *:border-b [&>*:last-child]:border-b-0 lg:max-xl:grid-cols-2 lg:max-xl:gap-x-8 lg:max-xl:[&>*:nth-last-child(2)]:border-b-0">
              {recentTransactions.map((t) => {
                const c = t.category_id ? categoryMap.get(t.category_id) : undefined;
                return (
                  <div key={t.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full",
                          t.type === "income" ? "bg-primary/12 text-success" : "bg-muted text-muted-foreground"
                        )}
                      >
                        {t.type === "income" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{t.description || "Sin descripción"}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(t.occurred_at)}
                          {c ? ` · ${c.name}` : ""}
                        </p>
                      </div>
                    </div>
                    <p
                      className={cn(
                        "font-heading font-semibold tabular-nums",
                        t.type === "income" ? "text-success" : "text-destructive"
                      )}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatCurrency(Number(t.amount), currencyOf.get(t.account_id))}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  valueClassName,
  footer,
  note,
  action,
  dataTour,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  valueClassName?: string;
  footer: React.ReactNode;
  note: string;
  action?: React.ReactNode;
  dataTour?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="finance-card gap-0 py-4" data-tour={dataTour}>
      <CardContent className="flex h-full flex-col px-4">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Icon className="size-4" />
            {label}
          </span>
          {action}
        </div>
        <p className={cn("mt-2 font-heading text-xl font-semibold sm:text-2xl tracking-tight tabular-nums", valueClassName)}>
          {value}
        </p>
        {children}
        <div className="mt-auto pt-3">
          <p className="text-xs font-medium sm:text-sm">{footer}</p>
          <p className="mt-0.5 text-[0.6875rem] text-muted-foreground sm:text-xs">{note}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Change({ value, goodWhenUp }: { value: number | null; goodWhenUp: boolean }) {
  if (value === null) {
    return <span className="text-muted-foreground">Sin mes anterior para comparar</span>;
  }
  const up = value >= 0;
  const good = up === goodWhenUp;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-1", good ? "text-success" : "text-destructive")}>
      <Arrow className="size-4" />
      {Math.abs(value)}% vs. el mes pasado
    </span>
  );
}

function AlertRow({
  name,
  ratio,
  spent,
  limit,
  currency,
}: {
  name: string;
  ratio: number;
  spent: number;
  limit: number;
  currency?: string;
}) {
  const over = ratio >= 1;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
      <span className="flex items-center gap-2">
        <span className="font-medium">{name}</span>
        <span className={over ? "text-destructive" : "text-warning"}>
          {over ? `te pasaste (${Math.floor(ratio * 100)}%)` : `${Math.floor(ratio * 100)}% usado`}
        </span>
      </span>
      <span className="text-muted-foreground tabular-nums">
        {formatCurrency(spent, currency)} de {formatCurrency(limit, currency)}
      </span>
    </li>
  );
}

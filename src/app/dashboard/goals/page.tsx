import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import type { Account, SavingsGoal } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GoalRing } from "@/components/goals/goal-ring";
import { GoalDialog } from "@/components/goals/goal-dialog";
import { GoalAccountSelect } from "@/components/goals/goal-account-select";
import { AccountSwitcher } from "@/components/accounts/account-switcher";
import { getSelectedAccount } from "@/lib/selected-account";
import { ContributionForm } from "@/components/goals/contribution-form";
import { DeleteButton } from "@/components/delete-button";
import { deleteGoal } from "@/app/dashboard/goals/actions";

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

export default async function GoalsPage() {
  let goalsList: SavingsGoal[];
  let accountsList: Account[];

  if (await isDemo()) {
    goalsList = demoStore.getGoals();
    accountsList = [...demoStore.getAccounts()].sort((a, b) => a.name.localeCompare(b.name));
  } else {
    const supabase = await createClient();
    const [{ data: goals }, { data: accounts }] = await Promise.all([
      supabase.from("savings_goals").select("*").order("created_at", { ascending: true }),
      supabase.from("accounts").select("*").order("name"),
    ]);
    goalsList = (goals ?? []) as SavingsGoal[];
    accountsList = (accounts ?? []) as Account[];
  }

  // Each goal belongs to one account. The ones without an account yet are
  // always listed apart, so they can be given one from any view.
  const selected = await getSelectedAccount(accountsList);
  const assigned = goalsList.filter((g) =>
    selected ? g.account_id === selected.id : g.account_id
  );
  const unassigned = goalsList.filter((g) => !g.account_id);
  const accountOptions = accountsList.map(({ id, name, currency }) => ({ id, name, currency }));

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <AccountSwitcher accounts={accountsList} selectedId={selected?.id ?? null} />
      <Card className="finance-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading text-xl">Metas de ahorro</CardTitle>
          <GoalDialog accounts={accountOptions} defaultAccountId={selected?.id ?? null} />
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {assigned.length > 0 ? (
            <div className={GRID}>
              {assigned.map((goal) => (
                <GoalCard key={goal.id} goal={goal} accounts={accountOptions} />
              ))}
            </div>
          ) : (
            (selected || unassigned.length === 0) && (
              <p className="text-sm text-muted-foreground">
                {selected
                  ? `Todavía no hay metas de ahorro en ${selected.name}.`
                  : "Todavía no tienes metas de ahorro. Crea una para empezar a seguir tu progreso."}
              </p>
            )
          )}
          {unassigned.length > 0 && (
            <section className="flex flex-col gap-3">
              {accountsList.length > 0 && (
                <div>
                  <h2 className="font-medium">Metas sin cuenta</h2>
                  <p className="text-sm text-muted-foreground">
                    Elegí de qué cuenta es cada una para que sume en su ahorro.
                  </p>
                </div>
              )}
              <div className={GRID}>
                {unassigned.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} accounts={accountOptions} />
                ))}
              </div>
            </section>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function GoalCard({
  goal,
  accounts,
}: {
  goal: SavingsGoal;
  accounts: Pick<Account, "id" | "name" | "currency">[];
}) {
  const currency = goal.currency ?? "ARS";
  // Moving a goal to an account in another currency would change what it's worth.
  const options = accounts.filter((a) => a.currency === currency);
  const saved = Number(goal.current_amount);
  const target = Number(goal.target_amount);
  const pct = Math.min(100, Math.floor((saved / target) * 100));
  const missing = Math.max(0, target - saved);
  return (
    <div className="finance-panel flex flex-col gap-3 rounded-xl p-4">
      <div className="flex items-center gap-4">
        <GoalRing pct={pct} label={`${pct}%`} celebrateKey={goal.id} size={88} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-medium">{goal.name}</p>
              {goal.target_date && (
                <p className="text-xs text-muted-foreground">
                  Meta para {formatDate(goal.target_date)}
                </p>
              )}
            </div>
            <DeleteButton
              id={goal.id}
              action={deleteGoal}
              title={`¿Eliminar la meta "${goal.name}"?`}
              description="Se pierde lo que llevás anotado en esta meta. No se puede deshacer."
            />
          </div>
          <p className="mt-2 font-heading text-lg font-semibold tabular-nums">
            {formatCurrency(saved, currency)}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              de {formatCurrency(target, currency)}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {missing > 0 ? (
              <>
                Te faltan{" "}
                <span className="font-medium text-foreground">
                  {formatCurrency(missing, currency)}
                </span>
              </>
            ) : (
              <span className="font-medium text-primary">¡Llegaste a tu meta!</span>
            )}
          </p>
        </div>
      </div>
      {options.length > 0 && (
        <GoalAccountSelect
          goalId={goal.id}
          goalName={goal.name}
          accountId={goal.account_id ?? null}
          accounts={options}
        />
      )}
      <ContributionForm goalId={goal.id} currency={currency} />
    </div>
  );
}

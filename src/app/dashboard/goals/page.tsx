import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import type { SavingsGoal } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GoalRing } from "@/components/goals/goal-ring";
import { GoalDialog } from "@/components/goals/goal-dialog";
import { ContributionForm } from "@/components/goals/contribution-form";
import { DeleteButton } from "@/components/delete-button";
import { deleteGoal } from "@/app/dashboard/goals/actions";

export default async function GoalsPage() {
  let goalsList: SavingsGoal[];

  if (await isDemo()) {
    goalsList = demoStore.getGoals();
  } else {
    const supabase = await createClient();
    const { data: goals } = await supabase
      .from("savings_goals")
      .select("*")
      .order("created_at", { ascending: true });
    goalsList = (goals ?? []) as SavingsGoal[];
  }

  return (
    <Card className="finance-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-heading text-xl">Metas de ahorro</CardTitle>
        <GoalDialog />
      </CardHeader>
      <CardContent>
        {goalsList.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no tienes metas de ahorro. Crea una para empezar a seguir tu
            progreso.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {goalsList.map((goal) => {
              const saved = Number(goal.current_amount);
              const target = Number(goal.target_amount);
              const pct = Math.min(100, Math.floor((saved / target) * 100));
              const missing = Math.max(0, target - saved);
              return (
                <div
                  key={goal.id}
                  className="finance-panel flex flex-col gap-3 rounded-xl p-4"
                >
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
                        {formatCurrency(saved)}{" "}
                        <span className="text-sm font-normal text-muted-foreground">
                          de {formatCurrency(target)}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {missing > 0 ? (
                          <>
                            Te faltan{" "}
                            <span className="font-medium text-foreground">
                              {formatCurrency(missing)}
                            </span>
                          </>
                        ) : (
                          <span className="font-medium text-primary">¡Llegaste a tu meta!</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <ContributionForm goalId={goal.id} />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

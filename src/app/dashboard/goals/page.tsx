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
                  className="finance-panel flex flex-col gap-4 rounded-xl p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{goal.name}</p>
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
                  <GoalRing
                    pct={pct}
                    label={`${pct}%`}
                    celebrateKey={goal.id}
                    className="self-center"
                  />
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Ahorrado</p>
                      <p className="font-heading font-semibold tabular-nums">
                        {formatCurrency(saved)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Objetivo</p>
                      <p className="font-heading font-semibold tabular-nums">
                        {formatCurrency(target)}
                      </p>
                    </div>
                  </div>
                  <p className="text-center text-sm text-muted-foreground">
                    {missing > 0 ? (
                      <>
                        Te faltan{" "}
                        <span className="font-medium text-foreground">
                          {formatCurrency(missing)}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium text-primary">
                        ¡Llegaste! Ya juntaste todo lo que te propusiste.
                      </span>
                    )}
                  </p>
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

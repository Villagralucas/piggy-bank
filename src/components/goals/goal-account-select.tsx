"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setGoalAccount } from "@/app/dashboard/goals/actions";
import { errorMessage } from "@/lib/action-error";
import type { Account } from "@/lib/types";

/** Which account a goal belongs to; picking another one moves the goal there. */
export function GoalAccountSelect({
  goalId,
  goalName,
  accountId,
  accounts,
}: {
  goalId: string;
  goalName: string;
  accountId: string | null;
  /** Accounts the goal can go to (same currency as the goal). */
  accounts: Pick<Account, "id" | "name">[];
}) {
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(accountId);

  function choose(id: string | null) {
    if (!id || id === current) return;
    startTransition(async () => {
      setCurrent(id);
      try {
        const { error } = await setGoalAccount(goalId, id);
        if (error) toast.error(error);
        else toast.success(`"${goalName}" ahora es de ${accounts.find((a) => a.id === id)?.name}`);
      } catch (err) {
        toast.error(errorMessage(err, "No se pudo cambiar la cuenta de la meta"));
      }
    });
  }

  return (
    <Select value={current} onValueChange={(v) => choose(v ? String(v) : null)} disabled={pending}>
      <SelectTrigger size="sm" className="w-full" aria-label={`Cuenta de la meta ${goalName}`}>
        <SelectValue>
          {(value: string | null) => {
            const name = accounts.find((a) => a.id === value)?.name;
            return name ? `Cuenta: ${name}` : "Elegir cuenta";
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {accounts.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/money-input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Account } from "@/lib/types";
import { createGoal } from "@/app/dashboard/goals/actions";
import { Plus } from "lucide-react";
import { errorMessage } from "@/lib/action-error";

export function GoalDialog({
  accounts,
  defaultAccountId,
}: {
  accounts: Pick<Account, "id" | "name" | "currency">[];
  /** The account picked in the account switcher, if any. */
  defaultAccountId: string | null;
}) {
  const [chosenAccountId, setAccountId] = useState<string | null>(null);
  const accountId = chosenAccountId ?? defaultAccountId ?? accounts[0]?.id ?? null;
  const currency = accounts.find((a) => a.id === accountId)?.currency ?? "ARS";
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      try {
        await createGoal(formData);
        toast.success("Meta creada");
        setOpen(false);
        setAccountId(null);
      } catch (err) {
        toast.error(errorMessage(err, "Error al crear la meta"));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus className="size-4" />
            Nueva meta
          </Button>
        }
      />
      <DialogContent>
        <form action={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nueva meta de ahorro</DialogTitle>
            <DialogDescription>
              Define cuánto quieres ahorrar y para cuándo.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Nombre</Label>
              <Input id="name" name="name" placeholder="Ej. Fondo de emergencia" required />
            </div>
            {accounts.length > 0 && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="account_id">Cuenta</Label>
                <Select
                  name="account_id"
                  required
                  value={accountId}
                  onValueChange={(v) => setAccountId(v ? String(v) : null)}
                >
                  <SelectTrigger id="account_id" className="w-full">
                    <SelectValue>
                      {(value: string | null) =>
                        accounts.find((a) => a.id === value)?.name ?? "Selecciona una cuenta"
                      }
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
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="target_amount">Monto objetivo</Label>
              <MoneyInput id="target_amount" name="target_amount" currency={currency} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="target_date">Fecha objetivo (opcional)</Label>
              <Input id="target_date" name="target_date" type="date" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

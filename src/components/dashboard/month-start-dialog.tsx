"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { MoneyInput } from "@/components/money-input";
import { setMonthStart } from "@/app/dashboard/actions";
import { formatCurrency } from "@/lib/utils";

function toClean(n: number) {
  const fixed = Math.round(n * 100) / 100;
  const [i, d] = String(fixed).split(".");
  return d ? `${i},${d}` : i;
}

/** Sets how much money the user starts the month with. */
export function MonthStartDialog({
  month,
  monthName,
  prevMonthName,
  current,
  leftover,
}: {
  /** "YYYY-MM" */
  month: string;
  monthName: string;
  prevMonthName: string;
  current: number | null;
  /** What was left at the end of last month, if positive. */
  leftover: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [clean, setClean] = useState(current !== null ? toClean(current) : "");
  const [pending, startTransition] = useTransition();
  const amount = clean ? Number(clean.replace(",", ".")) : NaN;

  function save(value: number | null) {
    startTransition(async () => {
      try {
        await setMonthStart(month, value);
        toast.success(value === null ? "Monto del mes quitado" : `Arrancás ${monthName} con ${formatCurrency(value)}`);
        setOpen(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo guardar el monto");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setClean(current !== null ? toClean(current) : "");
      }}
    >
      <DialogTrigger
        render={
          <Button size="sm" variant={current === null ? "default" : "outline"} className="h-7 px-2.5 text-xs">
            {current === null ? `Cargar monto de ${monthName}` : "Editar monto del mes"}
          </Button>
        }
      />
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (Number.isFinite(amount)) save(amount);
          }}
        >
          <DialogHeader>
            <DialogTitle>¿Con cuánto arrancás {monthName}?</DialogTitle>
            <DialogDescription>
              Cada mes empieza de cero. Cargá la plata con la que contás para este mes y te mostramos
              cuánto te queda a medida que gastás. Los ingresos que registres en el mes se suman aparte.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <Label htmlFor="month_start">Monto</Label>
            <MoneyInput id="month_start" value={clean} onCleanChange={setClean} allowZero required />
            {leftover !== null && leftover > 0 && (
              <button
                type="button"
                className="self-start text-xs font-medium text-primary hover:underline"
                onClick={() =>
                  setClean(toClean((Number.isFinite(amount) ? amount : 0) + leftover))
                }
              >
                + Sumar lo que te sobró de {prevMonthName} ({formatCurrency(leftover)})
              </button>
            )}
          </div>
          <DialogFooter className="gap-2">
            {current !== null && (
              <Button type="button" variant="ghost" disabled={pending} onClick={() => save(null)}>
                Quitar monto
              </Button>
            )}
            <Button type="submit" disabled={pending || !Number.isFinite(amount)}>
              {pending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

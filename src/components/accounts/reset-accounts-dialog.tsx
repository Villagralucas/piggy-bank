"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resetAccountBalances } from "@/app/dashboard/accounts/actions";
import { cn, formatCurrency } from "@/lib/utils";

export interface ResettableAccount {
  id: string;
  name: string;
  currency: string;
  balance: number;
  /** Already at $ 0, so there is nothing to reset. */
  isZero: boolean;
}

/** Lets the user pick which accounts to put at $ 0. Nothing is picked at first. */
export function ResetAccountsDialog({ accounts }: { accounts: ResettableAccount[] }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const available = accounts.filter((a) => !a.isZero);
  const chosen = available.filter((a) => picked.includes(a.id));
  const allPicked = chosen.length === available.length;

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (next) setPicked([]);
    setOpen(next);
  }

  function toggle(id: string, checked: boolean) {
    setPicked((prev) => (checked ? [...prev, id] : prev.filter((p) => p !== id)));
  }

  function handleReset() {
    startTransition(async () => {
      try {
        await resetAccountBalances(chosen.map((a) => a.id));
        toast.success(
          chosen.length === 1
            ? `Listo, "${chosen[0].name}" arranca de $ 0`
            : `Listo, ${chosen.length} cuentas arrancan de $ 0`
        );
        setOpen(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo poner en $ 0");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" disabled={available.length === 0} />}>
        <RotateCcw className="size-4" />
        Reiniciar
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">¿Qué cuentas querés reiniciar?</DialogTitle>
          <DialogDescription>
            Las que elijas arrancan de $ 0 desde ahora. Las demás quedan como están y no se borra ningún movimiento.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {available.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-fit self-end px-2 text-xs"
              onClick={() => setPicked(allPicked ? [] : available.map((a) => a.id))}
              disabled={pending}
            >
              {allPicked ? "Desmarcar todas" : "Marcar todas"}
            </Button>
          )}
          <ul className="-m-1 flex max-h-[45dvh] flex-col gap-2 overflow-y-auto p-1">
            {accounts.map((account) => (
              <li key={account.id}>
                <label
                  className={cn(
                    "flex items-center gap-3 rounded-lg border p-3 transition-colors",
                    account.isZero
                      ? "opacity-50"
                      : "cursor-pointer hover:bg-muted/50 has-data-checked:border-primary"
                  )}
                >
                  <Checkbox
                    checked={!account.isZero && picked.includes(account.id)}
                    onCheckedChange={(checked) => toggle(account.id, checked)}
                    disabled={account.isZero || pending}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{account.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {account.isZero ? "Ya está en $ 0" : formatCurrency(account.balance, account.currency)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        <DialogFooter className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={handleReset} disabled={pending || chosen.length === 0}>
            {pending ? "Reiniciando..." : chosen.length > 0 ? `Reiniciar (${chosen.length})` : "Reiniciar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

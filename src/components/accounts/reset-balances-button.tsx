"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-dialog";
import { resetAccountBalances } from "@/app/dashboard/accounts/actions";

/**
 * Puts one account (or every account) at $ 0. Movements and history stay as
 * they are: only the account's starting balance is adjusted.
 */
export function ResetBalancesButton({ account }: { account?: { id: string; name: string } }) {
  const [pending, startTransition] = useTransition();
  const confirm = useConfirm();

  async function handleClick() {
    const ok = await confirm({
      title: account ? `¿Poner "${account.name}" en $ 0?` : "¿Poner todas las cuentas en $ 0?",
      description: account
        ? "Solo esta cuenta arranca de cero desde ahora. Las demás quedan como están y no se borra ningún movimiento."
        : "Los saldos de todas tus cuentas arrancan de cero desde ahora. No se borra ningún movimiento ni el historial.",
      confirmLabel: "Poner en $ 0",
      destructive: false,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await resetAccountBalances(account?.id);
        toast.success(account ? `Listo, "${account.name}" arranca de $ 0` : "Listo, tus cuentas arrancan de $ 0");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo poner en $ 0");
      }
    });
  }

  if (account) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="-mr-2 h-7 w-fit px-2 text-xs"
        onClick={handleClick}
        disabled={pending}
      >
        <RotateCcw className="size-3.5" />
        {pending ? "Poniendo en $ 0..." : "Poner en $ 0"}
      </Button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={handleClick} disabled={pending}>
      <RotateCcw className="size-4" />
      {pending ? "Reiniciando..." : "Reiniciar todas"}
    </Button>
  );
}

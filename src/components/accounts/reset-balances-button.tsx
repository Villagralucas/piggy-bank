"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-dialog";
import { resetAccountBalances } from "@/app/dashboard/accounts/actions";

/** Puts every account at $ 0 (movements and history stay as they are). */
export function ResetBalancesButton() {
  const [pending, startTransition] = useTransition();
  const confirm = useConfirm();

  async function handleClick() {
    const ok = await confirm({
      title: "¿Poner todas las cuentas en $ 0?",
      description:
        "Los saldos de tus cuentas arrancan de cero desde ahora. No se borra ningún movimiento ni el historial.",
      confirmLabel: "Poner en $ 0",
      destructive: false,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await resetAccountBalances();
        toast.success("Listo, tus cuentas arrancan de $ 0");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudieron reiniciar las cuentas");
      }
    });
  }

  return (
    <Button variant="outline" size="sm" onClick={handleClick} disabled={pending}>
      <RotateCcw className="size-4" />
      {pending ? "Reiniciando..." : "Reiniciar saldos"}
    </Button>
  );
}

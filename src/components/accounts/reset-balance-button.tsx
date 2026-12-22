"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-dialog";
import { resetAccountBalances } from "@/app/dashboard/accounts/actions";

/** Puts one account at $ 0. Its movements and history stay as they are. */
export function ResetBalanceButton({ account }: { account: { id: string; name: string } }) {
  const [pending, startTransition] = useTransition();
  const confirm = useConfirm();

  async function handleClick() {
    const ok = await confirm({
      title: `¿Poner "${account.name}" en $ 0?`,
      description:
        "Solo esta cuenta arranca de cero desde ahora. Las demás quedan como están y no se borra ningún movimiento.",
      confirmLabel: "Poner en $ 0",
      destructive: false,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await resetAccountBalances([account.id]);
        toast.success(`Listo, "${account.name}" arranca de $ 0`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo poner en $ 0");
      }
    });
  }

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

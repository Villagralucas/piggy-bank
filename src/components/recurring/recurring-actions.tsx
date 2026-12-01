"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Pause, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteRecurring, setRecurringActive } from "@/app/dashboard/recurring/actions";
import { useConfirm } from "@/components/confirm-dialog";
import { errorMessage } from "@/lib/action-error";

export function RecurringActions({ id, active }: { id: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  const confirm = useConfirm();

  function toggle() {
    startTransition(async () => {
      try {
        const { error } = await setRecurringActive(id, !active);
        if (error) {
          toast.error(error);
          return;
        }
        toast.success(active ? "Pausado" : "Reanudado");
      } catch (err) {
        toast.error(errorMessage(err, "No se pudo actualizar"));
      }
    });
  }

  async function remove() {
    const ok = await confirm({
      title: "¿Eliminar este fijo?",
      description: "Deja de cargarse cada mes. Los movimientos que ya se cargaron quedan.",
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        const { error } = await deleteRecurring(id);
        if (error) {
          toast.error(error);
          return;
        }
        toast.success("Eliminado");
      } catch (err) {
        toast.error(errorMessage(err, "No se pudo eliminar"));
      }
    });
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={toggle}
        disabled={pending}
        title={active ? "Pausar" : "Reanudar"}
        aria-label={active ? "Pausar" : "Reanudar"}
      >
        {active ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover:text-destructive"
        onClick={remove}
        disabled={pending}
        aria-label="Eliminar"
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

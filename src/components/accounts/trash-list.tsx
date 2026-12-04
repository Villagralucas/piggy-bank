"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-dialog";
import { purgeAccount, restoreAccount } from "@/app/dashboard/accounts/actions";
import { errorMessage } from "@/lib/action-error";
import { TRASH_DAYS, plural, whatGoesWith } from "@/lib/trash";
import type { TrashItem } from "@/lib/types";

function daysLeft(deletedAt: string) {
  const elapsed = (Date.now() - new Date(deletedAt).getTime()) / (24 * 60 * 60 * 1000);
  return Math.max(0, Math.ceil(TRASH_DAYS - elapsed));
}

function TrashRow({ item }: { item: TrashItem }) {
  const [pending, startTransition] = useTransition();
  const confirm = useConfirm();
  const left = daysLeft(item.deleted_at);

  function restore() {
    startTransition(async () => {
      try {
        const res = await restoreAccount(item.id);
        if (res.error) toast.error(res.error);
        else toast.success(`"${item.label}" volvió a tus cuentas`);
      } catch (err) {
        toast.error(errorMessage(err, "No se pudo restaurar"));
      }
    });
  }

  async function purge() {
    const ok = await confirm({
      title: `¿Borrar "${item.label}" para siempre?`,
      warning: `Se pierden la cuenta y ${whatGoesWith(item.transactions, item.recurring)}. Esto no se puede deshacer.`,
      confirmLabel: "Borrar para siempre",
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        const res = await purgeAccount(item.id);
        if (res.error) toast.error(res.error);
        else toast.success("Borrada para siempre");
      } catch (err) {
        toast.error(errorMessage(err, "No se pudo borrar"));
      }
    });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{item.label}</p>
        <p className="text-xs text-muted-foreground">
          Con {whatGoesWith(item.transactions, item.recurring)} · se borra sola en{" "}
          {plural(left, "día", "días")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={restore} disabled={pending}>
          <RotateCcw className="size-4" />
          Restaurar
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          aria-label={`Borrar "${item.label}" para siempre`}
          onClick={purge}
          disabled={pending}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}

export function TrashList({ items }: { items: TrashItem[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <TrashRow key={item.id} item={item} />
      ))}
    </ul>
  );
}

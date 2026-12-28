"use client";

import { useEffect, useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { selectAccount } from "@/app/dashboard/actions";
import type { Account } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Pills to pick which account to look at, always one at a time. The choice is
 * kept in a cookie, so Resumen, Movimientos, Fijos, Metas and Reportes all follow it.
 */
export function AccountSwitcher({
  accounts,
  selectedId,
  className,
}: {
  accounts: Account[];
  selectedId: string | null;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(selectedId);
  const listRef = useRef<HTMLDivElement>(null);

  // On phones the pills scroll sideways: keep the chosen one in view (e.g. a
  // just-created account, which may be the last one).
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    const list = listRef.current;
    if (el && list) list.scrollLeft = el.offsetLeft - 16;
  }, [current]);

  if (accounts.length < 2) return null;

  function choose(id: string) {
    if (id === current) return;
    startTransition(async () => {
      setCurrent(id);
      try {
        await selectAccount(id);
      } catch {
        toast.error("No se pudo cambiar de cuenta");
      }
    });
  }

  return (
    <div
      ref={listRef}
      role="radiogroup"
      aria-label="Cuenta"
      data-tour="cuentas-filtro"
      className={cn(
        "relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0",
        pending && "opacity-70",
        className
      )}
    >
      {accounts.map((a) => {
        const active = a.id === current;
        return (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(a.id)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            {a.name}
          </button>
        );
      })}
    </div>
  );
}

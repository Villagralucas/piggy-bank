"use client";

import { useEffect, useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { selectAccount } from "@/app/dashboard/actions";
import type { Account } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Pills to look at one account at a time ("Todas" adds them all up). The choice
 * is kept in a cookie, so Resumen, Movimientos and Reportes all follow it.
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

  if (accounts.length < 2 && !selectedId) return null;

  function choose(id: string | null) {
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

  const options = [{ id: null, label: "Todas" }, ...accounts.map((a) => ({ id: a.id, label: a.name }))];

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
      {options.map((o) => {
        const active = o.id === current;
        return (
          <button
            key={o.id ?? "all"}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(o.id)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

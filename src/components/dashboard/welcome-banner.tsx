"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PartyPopper, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startTour } from "@/components/tour/app-tour";

/** Shown once, right after the user confirms their email (?bienvenida=1). */
export function WelcomeBanner({ hasAccounts }: { hasAccounts: boolean }) {
  const router = useRouter();

  return (
    <div className="finance-card relative flex items-start gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
        <PartyPopper className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-1 flex-col gap-1 pr-6">
        <p className="font-heading text-xl font-semibold tracking-tight">¡Bienvenido a Piggy Bank!</p>
        <p className="text-sm text-muted-foreground">
          Tu cuenta ya está confirmada.{" "}
          {hasAccounts
            ? "Cargá tu primer movimiento y empezá a ver a dónde va tu plata."
            : "Empezá creando una cuenta (efectivo, banco, billetera) y después cargá tus movimientos."}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {!hasAccounts && (
            <Button size="sm" nativeButton={false} render={<Link href="/dashboard/accounts" />}>
              Crear mi primera cuenta
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={startTour}>
            Ver el recorrido
          </Button>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-3 right-3"
        aria-label="Cerrar"
        onClick={() => router.replace("/dashboard", { scroll: false })}
      >
        <X />
      </Button>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  ChartPie,
  ChevronLeft,
  House,
  Plus,
  ReceiptText,
  Target,
} from "lucide-react";
import { GoalRing } from "@/components/goals/goal-ring";
import { cn } from "@/lib/utils";

const TARGET = 1_500_000;
const START_PCT = 72;

function money(n: number) {
  return `$ ${Math.round(n).toLocaleString("es-AR")}`;
}

/**
 * A phone drawn with CSS for the landing hero, showing the savings goal screen
 * with sample numbers. The ring fills up and then reaches the goal, so visitors
 * see the "¡Meta alcanzada!" moment. It never reads real data.
 */
export function HeroPhone({ className }: { className?: string }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const fill = setTimeout(() => setPct(START_PCT), reduce ? 0 : 400);
    // Reduced motion: stay at the sample progress, no celebration.
    const reach = reduce ? undefined : setTimeout(() => setPct(100), 3200);
    return () => {
      clearTimeout(fill);
      clearTimeout(reach);
    };
  }, []);

  const saved = (TARGET * pct) / 100;

  return (
    <div aria-hidden="true" className={cn("relative", className)}>
      {/* green glow behind the phone */}
      <div className="absolute -inset-10 -z-10 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative h-[580px] w-[284px] rounded-[2.75rem] border border-white/15 bg-zinc-900 p-2.5 shadow-2xl shadow-black/60">
        <div className="flex h-full flex-col overflow-hidden rounded-[2.2rem] bg-background text-foreground">
          {/* status bar + dynamic island */}
          <div className="relative flex items-center justify-between px-6 pt-3 pb-1 text-[11px] font-semibold">
            <span>9:41</span>
            <span className="absolute top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded-[2px] border border-current" />
            </span>
          </div>

          {/* app header */}
          <div className="flex items-center gap-2 px-4 pt-3">
            <ChevronLeft className="size-4 text-muted-foreground" />
            <p className="font-heading text-sm font-semibold">
              Metas de ahorro
            </p>
          </div>

          {/* goal */}
          <div className="flex flex-1 flex-col items-center px-4 pt-6">
            <GoalRing pct={pct} label={`${pct}%`} size={176} />
            <p className="mt-4 font-heading text-base font-semibold">
              Fondo de emergencia
            </p>
            <p className="text-[11px] text-muted-foreground">
              {pct >= 100
                ? "¡Lo lograste!"
                : `Te faltan ${money(TARGET - saved)}`}
            </p>

            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl border bg-card p-2.5">
                <p className="text-[10px] text-muted-foreground">Ahorrado</p>
                <p className="font-heading text-sm font-semibold tabular-nums">
                  {money(saved)}
                </p>
              </div>
              <div className="rounded-xl border bg-card p-2.5 text-right">
                <p className="text-[10px] text-muted-foreground">Objetivo</p>
                <p className="font-heading text-sm font-semibold tabular-nums">
                  {money(TARGET)}
                </p>
              </div>
            </div>

            <span className="mt-4 w-full rounded-full bg-primary py-2.5 text-center text-xs font-semibold text-primary-foreground">
              + Ahorrar
            </span>
          </div>

          {/* bottom nav */}
          <div className="mt-4 flex items-center justify-around border-t px-3 pt-2.5 pb-5 text-muted-foreground">
            <House className="size-4" />
            <ReceiptText className="size-4" />
            <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
              <Plus className="size-4" />
            </span>
            <ChartPie className="size-4" />
            <Target className="size-4 text-primary" />
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PiggyBank } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { categoryOpacity, categoryShade } from "@/lib/palette";

export interface CategorySlice {
  name: string;
  value: number;
  color: string;
}

export function SpendingByCategoryChart({
  data: raw,
  currency = "ARS",
}: {
  data: CategorySlice[];
  currency?: string;
}) {
  // Biggest category in the full accent, the rest in lighter shades of it.
  const data = raw
    .slice()
    .sort((a, b) => b.value - a.value)
    .map((d, i, all) => ({ ...d, color: categoryShade(i, all.length), opacity: categoryOpacity(i, all.length) }));
  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No hay gastos este mes todavía.
      </p>
    );
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      {/* Donut with the piggy bank and the month's total in the middle */}
      <div className="relative size-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="72%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 2 : 0}
              cornerRadius={4}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill="var(--primary)" fillOpacity={entry.opacity} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatCurrency(Number(value), currency)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <PiggyBank className="size-7 text-primary" strokeWidth={1.75} aria-hidden="true" />
          <span className="mt-1 font-heading text-sm font-semibold tabular-nums">{formatCurrency(total, currency)}</span>
          <span className="text-[0.6875rem] text-muted-foreground">en total</span>
        </div>
      </div>
      <ul className="flex w-full max-w-sm flex-col gap-2.5">
        {data.map((entry) => (
          <li key={entry.name} className="flex items-center gap-3 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full bg-primary"
              style={{ opacity: entry.opacity }}
            />
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
              {Math.round((entry.value / total) * 100)}%
            </span>
            <span className="w-24 text-right font-medium tabular-nums">{formatCurrency(entry.value, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

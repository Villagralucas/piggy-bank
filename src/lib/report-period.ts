import { argentinaNow } from "@/lib/recurring";

export const REPORT_PERIODS = ["semana", "semana-pasada", "mes"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export const PERIOD_LABELS: Record<ReportPeriod, string> = {
  semana: "Esta semana",
  "semana-pasada": "Semana pasada",
  mes: "Este mes",
};

export function isReportPeriod(value: string | null): value is ReportPeriod {
  return REPORT_PERIODS.includes(value as ReportPeriod);
}

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** First and last day ("YYYY-MM-DD", both included) of a period. Weeks go from Monday to Sunday. */
export function periodRange(period: ReportPeriod, today = argentinaNow()) {
  const year = today.getFullYear();
  const month = today.getMonth();
  if (period === "mes") {
    return { from: toISO(new Date(year, month, 1)), to: toISO(new Date(year, month + 1, 0)) };
  }
  const sinceMonday = (today.getDay() + 6) % 7;
  const monday = today.getDate() - sinceMonday - (period === "semana-pasada" ? 7 : 0);
  return { from: toISO(new Date(year, month, monday)), to: toISO(new Date(year, month, monday + 6)) };
}

/** "21 dic al 27 dic" */
export function formatRange({ from, to }: { from: string; to: string }) {
  const day = (iso: string) =>
    new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(new Date(`${iso}T00:00:00`));
  return `${day(from)} al ${day(to)}`;
}

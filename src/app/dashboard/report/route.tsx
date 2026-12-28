import type { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo-mode";
import { demoStore } from "@/lib/demo/store";
import { fetchAccountTransactions } from "@/lib/queries";
import { isReportPeriod, PERIOD_LABELS, periodRange } from "@/lib/report-period";
import { ReportPdf } from "@/components/reports/report-pdf";
import type { Account, Category, Transaction } from "@/lib/types";

/** Downloads a PDF with one account's movements in a period: ?cuenta=<id>&periodo=semana|semana-pasada|mes */
export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get("cuenta");
  const period = request.nextUrl.searchParams.get("periodo");
  if (!accountId || !isReportPeriod(period)) return new Response("Reporte inválido", { status: 400 });
  const { from, to } = periodRange(period);

  let account: Account | null;
  let categories: Category[];
  let transactions: Transaction[];

  if (await isDemo()) {
    account = demoStore.getAccounts().find((a) => a.id === accountId) ?? null;
    categories = demoStore.getCategories();
    transactions = demoStore
      .getTransactions()
      .filter((t) => t.account_id === accountId && t.occurred_at >= from && t.occurred_at <= to)
      .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return new Response("No autenticado", { status: 401 });

    const [a, c, t] = await Promise.all([
      supabase.from("accounts").select("*").eq("id", accountId).maybeSingle(),
      supabase.from("categories").select("*"),
      fetchAccountTransactions(supabase, accountId, from, to),
    ]);
    // Better no report than one with missing movements.
    if (a.error || c.error || !t) return new Response("No se pudo armar el reporte", { status: 500 });
    account = a.data as Account | null;
    categories = c.data as Category[];
    transactions = t;
  }

  if (!account) return new Response("Esa cuenta no existe", { status: 404 });

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const pdf = await renderToBuffer(
    <ReportPdf
      account={account.name}
      currency={account.currency}
      periodLabel={PERIOD_LABELS[period]}
      ofPeriod={period === "mes" ? "del mes" : "de la semana"}
      from={from}
      to={to}
      movements={transactions.map((t) => ({
        id: t.id,
        date: t.occurred_at,
        type: t.type,
        description: t.description ?? "",
        category: (t.category_id && categoryNames.get(t.category_id)) || "Sin categoría",
        amount: Number(t.amount),
      }))}
    />
  );

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="piggy-bank-reporte-${from}-al-${to}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

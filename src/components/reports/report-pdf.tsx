import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCurrency, formatDate } from "@/lib/utils";

export interface ReportMovement {
  id: string;
  date: string;
  type: "income" | "expense";
  description: string;
  category: string;
  amount: number;
}

export interface ReportData {
  account: string;
  currency: string;
  periodLabel: string;
  /** How the total names the period: "de la semana" or "del mes". */
  ofPeriod: string;
  from: string;
  to: string;
  movements: ReportMovement[];
}

const GREEN = "#0f9f6e";
const INK = "#18181b";
const MUTED = "#71717a";
const LINE = "#e4e4e7";

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 40, fontSize: 10, fontFamily: "Helvetica", color: INK },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  brand: { fontSize: 11, fontFamily: "Helvetica-Bold", color: GREEN },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  muted: { color: MUTED },
  stats: { flexDirection: "row", gap: 10, marginBottom: 24 },
  stat: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 12 },
  statValue: { fontSize: 15, fontFamily: "Helvetica-Bold", marginTop: 6 },
  section: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 8 },
  category: { marginBottom: 9 },
  categoryRow: { flexDirection: "row", marginBottom: 4 },
  track: { height: 5, borderRadius: 2.5, backgroundColor: "#f1f1f3" },
  bar: { height: 5, borderRadius: 2.5, backgroundColor: GREEN },
  row: { flexDirection: "row", gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: LINE },
  tableHead: { flexDirection: "row", gap: 10, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: "#f4f4f5", fontSize: 9, color: MUTED },
  tableTotal: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 6, backgroundColor: "#e7f6f0", fontFamily: "Helvetica-Bold", fontSize: 12 },
  totalNote: { marginTop: 4, fontFamily: "Helvetica", fontSize: 9, color: "#52525b" },
  date: { width: 72 },
  description: { flex: 1 },
  categoryCol: { width: 110 },
  amount: { width: 100, textAlign: "right" },
  footer: { position: "absolute", bottom: 28, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: MUTED },
});

/** The PDF's built-in font has no emojis or other alphabets: drop them instead of printing garbage. */
function printable(text: string) {
  return text.normalize("NFC").replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, "").trim();
}

/** "mié 16 dic" */
function formatDay(date: string) {
  return new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", month: "short" })
    .format(new Date(`${date}T00:00:00`))
    .replace(",", "");
}

/** Day, description, category and amount of each expense, with the total at the end. */
function ExpensesTable({
  from,
  to,
  totalLabel,
  total,
  currency,
  movements,
}: {
  from: string;
  to: string;
  totalLabel: string;
  total: number;
  currency: string;
  movements: ReportMovement[];
}) {
  if (movements.length === 0) return null;
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={s.section} minPresenceAhead={60}>Detalle de gastos</Text>
      {/* fixed: the column names repeat when the table continues on another page */}
      <View style={s.tableHead} fixed>
        <Text style={s.date}>Día</Text>
        <Text style={s.description}>Descripción</Text>
        <Text style={s.categoryCol}>Categoría</Text>
        <Text style={s.amount}>Monto</Text>
      </View>
      {movements.map((m) => (
        <View key={m.id} style={s.row} wrap={false}>
          <Text style={[s.muted, s.date]}>{formatDay(m.date)}</Text>
          <Text style={s.description}>{printable(m.description) || "Sin descripción"}</Text>
          <Text style={[s.muted, s.categoryCol]}>{printable(m.category)}</Text>
          <Text style={s.amount}>{formatCurrency(m.amount, currency)}</Text>
        </View>
      ))}
      <View style={s.tableTotal} wrap={false}>
        <View style={{ flex: 1 }}>
          <Text>{totalLabel}</Text>
          <Text style={s.totalNote}>
            Suma de {movements.length === 1 ? "1 gasto" : `${movements.length} gastos`}, del {formatDate(from)} al {formatDate(to)}
          </Text>
        </View>
        <Text style={{ fontSize: 15 }}>{formatCurrency(total, currency)}</Text>
      </View>
    </View>
  );
}

export function ReportPdf({ account, currency, periodLabel, ofPeriod, from, to, movements }: ReportData) {
  const sum = (type: ReportMovement["type"]) =>
    movements.reduce((total, m) => (m.type === type ? total + m.amount : total), 0);
  const income = sum("income");
  const expenses = sum("expense");

  const byCategory = new Map<string, number>();
  for (const m of movements) {
    if (m.type === "expense") byCategory.set(m.category, (byCategory.get(m.category) ?? 0) + m.amount);
  }
  const categories = [...byCategory].sort((a, b) => b[1] - a[1]);

  const stats = [
    { label: "Entró", value: income, color: GREEN },
    { label: "Gastaste", value: expenses, color: INK },
    { label: "Diferencia", value: income - expenses, color: INK },
  ];

  return (
    <Document title={`Reporte ${printable(account)}`} author="Piggy Bank" language="es">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{printable(account) || "Cuenta"}</Text>
            <Text style={s.muted}>
              {periodLabel}: del {formatDate(from)} al {formatDate(to)}
            </Text>
          </View>
          <Text style={s.brand}>Piggy Bank</Text>
        </View>

        <View style={s.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={s.stat}>
              <Text style={s.muted}>{stat.label}</Text>
              <Text style={[s.statValue, { color: stat.color }]}>{formatCurrency(stat.value, currency)}</Text>
            </View>
          ))}
        </View>

        {expenses === 0 && <Text style={s.muted}>No hay gastos en estas fechas.</Text>}

        {categories.length > 0 && (
          <View style={{ marginBottom: 18 }}>
            <Text style={s.section} minPresenceAhead={40}>En qué se te fue</Text>
            {categories.map(([name, value]) => (
              <View key={name} style={s.category} wrap={false}>
                <View style={s.categoryRow}>
                  <Text style={{ flex: 1 }}>{printable(name)}</Text>
                  <Text style={[s.muted, { width: 40, textAlign: "right" }]}>
                    {Math.round((value / expenses) * 100)}%
                  </Text>
                  <Text style={s.amount}>{formatCurrency(value, currency)}</Text>
                </View>
                <View style={s.track}>
                  <View style={[s.bar, { width: `${(value / expenses) * 100}%` }]} />
                </View>
              </View>
            ))}
          </View>
        )}

        <ExpensesTable
          from={from}
          to={to}
          totalLabel={`Total de gastos ${ofPeriod}`}
          total={expenses}
          currency={currency}
          movements={movements.filter((m) => m.type === "expense")}
        />

        <View style={s.footer} fixed>
          <Text>{printable(account)}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

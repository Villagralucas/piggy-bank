// Reads the "Dinero en cuenta" / "Todas las transacciones" report that
// Mercado Pago lets you download from mercadopago.com.ar/balance/reports.
// The file has uppercase technical headers (TRANSACTION_DATE,
// TRANSACTION_TYPE, SETTLEMENT_NET_AMOUNT, ...). Negative amounts are money
// that left the account (what you paid), positive ones money that came in.

import type { CsvMovement } from "@/lib/csv";

export const MP_ACCOUNT = "Mercado Pago";

/** Operations that move money to your own bank: not spending, so they're left out. */
const OWN_TRANSFERS = new Set(["WITHDRAWAL", "WITHDRAWAL_CANCEL", "PAYOUT"]);

const TYPE_LABELS: Record<string, string> = {
  SETTLEMENT: "Pago",
  REFUND: "Devolución",
  CASHBACK: "Reintegro",
  CHARGEBACK: "Contracargo",
  DISPUTE: "Reclamo",
  SETTLEMENT_SHIPPING: "Envío",
  REFUND_SHIPPING: "Devolución de envío",
};

// Keywords → category. Names match the categories every new account starts with.
const RULES: { category: string; words: string[] }[] = [
  {
    category: "Comida",
    words: [
      "rappi", "pedidosya", "pedidos ya", "mcdonald", "burger", "mostaza", "starbucks", "havanna", "cafe",
      "carrefour", "coto", "jumbo", "disco", "vea", "supermercado", "super", "chango", "changomas",
      "panaderia", "verduleria", "carniceria", "almacen", "kiosco", "restaurant", "resto", "pizzeria",
      "parrilla", "heladeria", "grido", "freddo", "delivery", "comida",
    ],
  },
  {
    category: "Transporte",
    words: [
      "sube", "uber", "cabify", "didi", "ypf", "shell", "axion", "puma energy", "nafta", "combustible",
      "peaje", "autopista", "estacionamiento", "parking", "subte", "colectivo", "tren", "aerolineas",
      "flybondi", "jetsmart", "despegar",
    ],
  },
  {
    category: "Servicios",
    words: [
      "edenor", "edesur", "epec", "metrogas", "naturgy", "camuzzi", "aysa", "telecentro", "fibertel",
      "personal", "claro", "movistar", "tuenti", "flow", "directv", "abl", "arba", "agip", "afip", "arca",
      "recarga", "celular", "internet", "luz", "gas natural", "agua", "seguro",
    ],
  },
  {
    category: "Entretenimiento",
    words: [
      "netflix", "spotify", "disney", "hbo", "max.com", "prime video", "amazon prime", "youtube", "paramount",
      "steam", "playstation", "xbox", "nintendo", "cinemark", "hoyts", "cine", "ticketek", "allaccess",
      "passline", "eventbrite", "teatro", "recital",
    ],
  },
  {
    category: "Salud",
    words: [
      "farmacia", "farmacity", "osde", "swiss medical", "galeno", "omint", "medife", "medico", "clinica",
      "hospital", "odonto", "dentista", "optica", "laboratorio",
    ],
  },
  {
    category: "Vivienda",
    words: ["alquiler", "expensas", "sodimac", "easy", "ferreteria", "pintureria", "mueble", "inmobiliaria"],
  },
];

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole-word match, so "sube" doesn't fire on "subestacion".
const MATCHERS = RULES.map((r) => ({
  category: r.category,
  re: new RegExp(`(^|[^a-z0-9])(${r.words.map(escape).join("|")})($|[^a-z0-9])`),
}));

/** Guesses an expense category from the text of a movement. */
export function guessCategory(text: string, type: CsvMovement["type"]) {
  if (type === "income") return "Otros ingresos";
  const t = normalize(text);
  for (const m of MATCHERS) if (m.re.test(t)) return m.category;
  return "Otros gastos";
}

/** True when the header row looks like a Mercado Pago report. */
export function isMercadoPagoHeader(header: string[]) {
  const h = header.map((c) => c.trim().toUpperCase());
  return h.includes("TRANSACTION_TYPE") && (h.includes("SETTLEMENT_NET_AMOUNT") || h.includes("TRANSACTION_AMOUNT"));
}

export interface MpParseResult {
  movements: CsvMovement[];
  skipped: number;
  /** Withdrawals to your own bank, left out on purpose. */
  ownTransfers: number;
}

/** Turns the rows of a Mercado Pago report (header first) into movements. */
export function mercadoPagoToMovements(
  rows: string[][],
  parseAmount: (raw: string) => number,
  parseDate: (raw: string) => string | null
): MpParseResult {
  const header = rows[0].map((c) => c.trim().toUpperCase());
  const col = (...names: string[]) => {
    for (const n of names) {
      const i = header.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const iDate = col("TRANSACTION_DATE_SHORT", "TRANSACTION_DATE", "SETTLEMENT_DATE_SHORT", "SETTLEMENT_DATE", "DATE");
  const iType = col("TRANSACTION_TYPE");
  const iAmount = col("SETTLEMENT_NET_AMOUNT", "REAL_AMOUNT", "TRANSACTION_AMOUNT");
  const iCurrency = col("SETTLEMENT_CURRENCY", "TRANSACTION_CURRENCY");
  // Columns that may name who you paid or what you bought, best first.
  const textCols = ["STORE_NAME", "POS_NAME", "SALE_DETAIL", "PAYER_NAME", "POI_WALLET_NAME", "DESCRIPTION"]
    .map((n) => col(n))
    .filter((i) => i >= 0);

  const movements: CsvMovement[] = [];
  let skipped = 0;
  let ownTransfers = 0;
  for (const row of rows.slice(1)) {
    const txType = (row[iType] ?? "").trim().toUpperCase();
    if (OWN_TRANSFERS.has(txType)) {
      ownTransfers++;
      continue;
    }
    const date = iDate >= 0 ? parseDate((row[iDate] ?? "").slice(0, 10)) : null;
    const raw = iAmount >= 0 ? parseAmount(row[iAmount] ?? "") : NaN;
    if (!date || !Number.isFinite(raw) || raw === 0) {
      skipped++;
      continue;
    }
    const type: CsvMovement["type"] = raw < 0 ? "expense" : "income";
    const detail = textCols
      .map((i) => (row[i] ?? "").trim())
      .find((v) => v !== "" && v.toUpperCase() !== "INSTALLMENT");
    const label = TYPE_LABELS[txType] ?? (type === "expense" ? "Pago" : "Cobro");
    const description = detail ?? `${label} Mercado Pago`;
    movements.push({
      occurred_at: date,
      type,
      amount: Math.abs(raw),
      currency: ((iCurrency >= 0 ? row[iCurrency] : "") || "ARS").trim().toUpperCase(),
      account: MP_ACCOUNT,
      category: guessCategory(textCols.map((i) => row[i] ?? "").join(" "), type),
      description,
    });
  }
  return { movements, skipped, ownTransfers };
}

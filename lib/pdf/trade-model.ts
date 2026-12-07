// Turns a saved trade into the text shown in its PDF. Pure and unit-tested; the
// layout itself lives in trade-pdf.tsx. Uses the same formatters as the app, so
// the PDF always matches the trade page.

import { formatInTimeZone } from "date-fns-tz";

import { PIP_LABEL, pipsBetween, savedTradeResult } from "@/lib/calculations/rr";
import { formatSignedCurrency } from "@/lib/format/currency";
import { formatPrice, formatR } from "@/lib/format/number";
import { BIAS_LABELS, type TradeSymbol } from "@/lib/trades/constants";

export type PdfTrade = {
  symbol: string;
  direction: string;
  bias: string | null;
  entry_time: string;
  entry_price: number;
  stop_loss: number | null;
  take_profit: number | null;
  net_pnl: number | null;
  r_multiple: number | null;
  strategy: string | null;
  tags: string[];
  notes: string | null;
  rating: number | null;
  account: { name: string; currency: string; broker?: string | null } | null;
};

export type Tone = "profit" | "loss" | "neutral";

export type TradePdfModel = {
  symbol: string;
  direction: "Long" | "Short";
  bias: string | null;
  result: "Win" | "Loss" | "Breakeven" | "Open";
  when: string;
  timezone: string;
  pnl: { text: string; tone: Tone };
  rr: { text: string; tone: Tone };
  pips: { text: string; tone: Tone };
  rating: number | null;
  details: [string, string][];
  confluences: string[];
  notes: string | null;
  /** File name, e.g. "TradeLedger-NQ-2026-12-05-1430.pdf". */
  fileName: string;
};

const MINUS = "−";
const tone = (n: number | null): Tone =>
  n === null || n === 0 ? "neutral" : n > 0 ? "profit" : "loss";
const signed = (s: string) =>
  s.startsWith("-") ? `${MINUS}${s.slice(1)}` : s === "0" ? "0" : `+${s}`;

export function tradePdfModel(t: PdfTrade, timezone: string): TradePdfModel {
  const entry = String(t.entry_price);
  const unit = t.symbol in PIP_LABEL ? PIP_LABEL[t.symbol as TradeSymbol] : "";
  const level = (price: number | null) => {
    if (price === null) return "—";
    const pips = pipsBetween(t.symbol, entry, String(price));
    return pips
      ? `${formatPrice(price)}  ·  ${signed(pips).replace(/^\+/, "")} ${unit}`
      : formatPrice(price);
  };
  const net = t.net_pnl === null ? null : Number(t.net_pnl);
  const r = t.r_multiple === null ? null : Number(t.r_multiple);
  const resultPips = savedTradeResult(t).pips;
  const currency = t.account?.currency ?? "EUR";

  return {
    symbol: t.symbol,
    direction: t.direction === "short" ? "Short" : "Long",
    bias: t.bias ? (BIAS_LABELS[t.bias] ?? null) : null,
    result: net === null ? "Open" : net > 0 ? "Win" : net < 0 ? "Loss" : "Breakeven",
    when: formatInTimeZone(t.entry_time, timezone, "EEEE d MMMM yyyy, HH:mm"),
    timezone,
    pnl: { text: net === null ? "Open" : formatSignedCurrency(net, currency), tone: tone(net) },
    rr: { text: formatR(r), tone: tone(r) },
    pips: {
      text: resultPips === null ? "—" : `${signed(resultPips)} ${unit}`.trim(),
      tone: tone(resultPips === null ? null : Number(resultPips)),
    },
    rating: t.rating,
    details: [
      ["Account", t.account?.name ?? "—"],
      ...(t.account?.broker
        ? ([["Broker / prop firm", t.account.broker]] as [string, string][])
        : []),
      ["Symbol", t.symbol],
      ["Direction", t.direction === "short" ? "Short" : "Long"],
      ["Bias", t.bias ? (BIAS_LABELS[t.bias] ?? "—") : "—"],
      ["Entry time", formatInTimeZone(t.entry_time, timezone, "EEE d MMM yyyy, HH:mm")],
      ["Entry price", formatPrice(t.entry_price)],
      ["Stop loss (SL)", level(t.stop_loss)],
      ["Take profit (TP)", level(t.take_profit)],
      ["Strategy / setup", t.strategy ?? "—"],
      ["Status", net === null ? "Open" : "Closed"],
    ],
    confluences: t.tags,
    notes: t.notes?.trim() ? t.notes : null,
    fileName: `TradeLedger-${t.symbol.replace(/[^A-Za-z0-9]/g, "")}-${formatInTimeZone(
      t.entry_time,
      timezone,
      "yyyy-MM-dd-HHmm",
    )}.pdf`,
  };
}

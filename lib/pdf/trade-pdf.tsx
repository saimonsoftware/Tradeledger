import "server-only";

import path from "node:path";

import {
  Document,
  Font,
  Image,
  Page,
  Polygon,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

import type { Tone, TradePdfModel } from "./trade-model";

// One trade as an A4 PDF: a white, print-friendly version of the trade page
// (results, details, confluences, notes and every screenshot). Built on the
// server with @react-pdf/renderer, in the app's own font (Geist, SIL OFL licence,
// files in lib/pdf/fonts). Notes are drawn as plain text, never as markup.

const FONT_DIR = path.join(process.cwd(), "lib/pdf/fonts");
let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "Geist",
    fonts: [
      { src: path.join(FONT_DIR, "Geist-Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "Geist-SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "GeistMono", src: path.join(FONT_DIR, "GeistMono-SemiBold.ttf") });
  // Keep words whole (the default hyphenation splits words like "liquid-ity").
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

const C = {
  ink: "#0a0a0a",
  muted: "#6b7280",
  faint: "#9ca3af",
  border: "#e5e7eb",
  surface: "#f9fafb",
  profit: "#047857",
  profitBg: "#ecfdf5",
  loss: "#be123c",
  lossBg: "#fff1f2",
  accent: "#2563eb",
};
const toneColor = (t: Tone) => (t === "profit" ? C.profit : t === "loss" ? C.loss : C.ink);

const s = StyleSheet.create({
  page: {
    fontFamily: "Geist",
    fontSize: 10,
    color: C.ink,
    paddingTop: 36,
    paddingBottom: 54,
    paddingHorizontal: 40,
    // No page-wide lineHeight: it makes @react-pdf drop `render` text (the page
    // numbers). Text that needs extra spacing (notes) sets its own.
  },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandName: { fontSize: 11, fontWeight: 600 },
  small: { fontSize: 8, color: C.muted },
  rule: { height: 1, backgroundColor: C.border, marginVertical: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  symbol: { fontFamily: "GeistMono", fontSize: 24, lineHeight: 1.15, marginRight: 4 },
  pill: {
    fontSize: 8.5,
    fontWeight: 600,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  sub: { marginTop: 8, color: C.muted, fontSize: 9.5 },
  tiles: { flexDirection: "row", gap: 8, marginTop: 16 },
  tile: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    padding: 10,
    backgroundColor: C.surface,
  },
  tileLabel: { fontSize: 8, color: C.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  tileValue: { marginTop: 4, fontSize: 14, fontWeight: 600 },
  sectionTitle: {
    fontSize: 8.5,
    fontWeight: 600,
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 6,
  },
  table: { borderWidth: 1, borderColor: C.border, borderRadius: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  rowLast: { borderBottomWidth: 0 },
  key: { color: C.muted },
  value: { fontWeight: 600, textAlign: "right", maxWidth: "65%" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  chip: {
    fontSize: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  notes: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 10,
    lineHeight: 1.55,
  },
  empty: { color: C.faint },
  shot: { marginTop: 10 },
  shotImage: { width: "100%", borderRadius: 6, borderWidth: 1, borderColor: C.border },
  shotCaption: { marginTop: 4, fontSize: 8, color: C.muted },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: C.faint,
  },
});

/** The TradeLedger mark: three rising candles on a black tile. */
function Logo() {
  return (
    <Svg width={18} height={18} viewBox="0 0 32 32">
      <Rect x={0} y={0} width={32} height={32} rx={7.5} fill="#000" />
      <Rect x={8.25} y={17} width={1.5} height={6} fill="#fff" />
      <Rect x={7.5} y={18.5} width={3} height={3.5} rx={0.75} fill="#fff" />
      <Rect x={15.25} y={11} width={1.5} height={12} fill="#fff" />
      <Rect x={14.5} y={13} width={3} height={6.5} rx={0.75} fill="#fff" />
      <Rect x={22.25} y={7} width={1.5} height={11} fill="#fff" />
      <Rect x={21.5} y={8.5} width={3} height={6.5} rx={0.75} fill="#fff" />
    </Svg>
  );
}

const STAR = "12,2 15,9 22,9.3 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.3 9,9";
function Stars({ rating }: { rating: number | null }) {
  if (!rating) return <Text style={[s.tileValue, { color: C.faint }]}>Not rated</Text>;
  return (
    <View style={{ flexDirection: "row", gap: 2, marginTop: 6 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Svg key={n} width={13} height={13} viewBox="0 0 24 24">
          <Polygon
            points={STAR}
            fill={n <= rating ? C.accent : "none"}
            stroke={n <= rating ? C.accent : C.faint}
            strokeWidth={1.5}
          />
        </Svg>
      ))}
    </View>
  );
}

export type PdfScreenshot = { data: Buffer };

function TradePdf({
  m,
  screenshots,
  generatedAt,
}: {
  m: TradePdfModel;
  screenshots: PdfScreenshot[];
  generatedAt: string;
}) {
  const resultTone: Tone = m.result === "Win" ? "profit" : m.result === "Loss" ? "loss" : "neutral";
  return (
    <Document
      title={`${m.symbol} ${m.direction} · ${m.when}`}
      author="TradeLedger"
      creator="TradeLedger"
      producer="TradeLedger"
      subject="Trade report"
    >
      <Page size="A4" style={s.page}>
        <View style={s.brandRow}>
          <View style={s.brand}>
            <Logo />
            <Text style={s.brandName}>TradeLedger</Text>
          </View>
          <Text style={s.small}>Trade report</Text>
        </View>
        <View style={s.rule} />

        <View style={s.titleRow}>
          <Text style={s.symbol}>{m.symbol}</Text>
          <Text style={s.pill}>{m.direction === "Long" ? "↗ Long" : "↘ Short"}</Text>
          {m.bias && <Text style={s.pill}>{m.bias}</Text>}
          <Text
            style={[
              s.pill,
              resultTone === "profit"
                ? { color: C.profit, backgroundColor: C.profitBg, borderColor: C.profitBg }
                : resultTone === "loss"
                  ? { color: C.loss, backgroundColor: C.lossBg, borderColor: C.lossBg }
                  : {},
            ]}
          >
            {m.result}
          </Text>
        </View>
        <Text style={s.sub}>
          {m.when} · times in {m.timezone}
        </Text>

        <View style={s.tiles} wrap={false}>
          <View style={s.tile}>
            <Text style={s.tileLabel}>Profit / loss</Text>
            <Text style={[s.tileValue, { color: toneColor(m.pnl.tone) }]}>{m.pnl.text}</Text>
          </View>
          <View style={s.tile}>
            <Text style={s.tileLabel}>Trade RR</Text>
            <Text style={[s.tileValue, { color: toneColor(m.rr.tone) }]}>{m.rr.text}</Text>
          </View>
          <View style={s.tile}>
            <Text style={s.tileLabel}>Result</Text>
            <Text style={[s.tileValue, { color: toneColor(m.pips.tone) }]}>{m.pips.text}</Text>
          </View>
          <View style={s.tile}>
            <Text style={s.tileLabel}>Execution</Text>
            <Stars rating={m.rating} />
          </View>
        </View>

        <Text style={s.sectionTitle}>Details</Text>
        <View style={s.table} wrap={false}>
          {m.details.map(([k, v], i) => (
            <View key={k} style={[s.row, i === m.details.length - 1 ? s.rowLast : {}]}>
              <Text style={s.key}>{k}</Text>
              <Text style={s.value}>{v}</Text>
            </View>
          ))}
        </View>

        <Text style={s.sectionTitle}>Confluences</Text>
        {m.confluences.length ? (
          <View style={s.chips}>
            {m.confluences.map((c) => (
              <Text key={c} style={s.chip}>
                {c}
              </Text>
            ))}
          </View>
        ) : (
          <Text style={s.empty}>None recorded.</Text>
        )}

        <Text style={s.sectionTitle}>Notes</Text>
        {m.notes ? (
          <Text style={s.notes}>{m.notes}</Text>
        ) : (
          <Text style={s.empty}>No notes for this trade.</Text>
        )}

        {screenshots.length > 0 && (
          <>
            <Text style={s.sectionTitle} break={screenshots.length > 0}>
              Screenshots ({screenshots.length})
            </Text>
            {screenshots.map((shot, i) => (
              <View key={i} style={s.shot} wrap={false}>
                {/* A PDF image has no alt property; the caption below describes it. */}
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={shot.data} style={s.shotImage} />
                <Text style={s.shotCaption}>
                  Screenshot {i + 1} of {screenshots.length}
                </Text>
              </View>
            ))}
          </>
        )}
        {/* Repeated on every page. */}
        <View style={s.footer} fixed>
          <Text>
            {m.symbol} {m.direction} · {m.when}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Generated ${generatedAt} · Private to you · Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderTradePdf(
  m: TradePdfModel,
  screenshots: PdfScreenshot[],
  generatedAt: string,
): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<TradePdf m={m} screenshots={screenshots} generatedAt={generatedAt} />);
}

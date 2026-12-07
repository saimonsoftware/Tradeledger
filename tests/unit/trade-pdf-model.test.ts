import { describe, expect, it } from "vitest";

import { tradePdfModel, type PdfTrade } from "@/lib/pdf/trade-model";

const win: PdfTrade = {
  symbol: "NQ",
  direction: "long",
  bias: "pro",
  entry_time: "2026-12-04T14:35:00Z",
  entry_price: 21480,
  stop_loss: 21460,
  take_profit: 21520,
  net_pnl: 123.5,
  r_multiple: 2,
  strategy: "FBOs",
  tags: ["Liquidity sweep", "London range"],
  notes: "Waited for the sweep.\nClean entry.",
  rating: 4,
  account: { name: "FTMO 100k", currency: "USD", broker: "FTMO" },
};

describe("tradePdfModel", () => {
  it("shows a winning trade like the trade page does", () => {
    const m = tradePdfModel(win, "Europe/Dublin");
    expect(m.result).toBe("Win");
    expect(m.direction).toBe("Long");
    expect(m.bias).toBe("Pro bias");
    expect(m.pnl).toEqual({ text: "+US$123.50", tone: "profit" });
    expect(m.rr).toEqual({ text: "+2.00R", tone: "profit" });
    expect(m.pips).toEqual({ text: "+40 points", tone: "profit" });
    expect(m.when).toBe("Friday 4 December 2026, 14:35");
    expect(Object.fromEntries(m.details)).toMatchObject({
      Account: "FTMO 100k",
      "Broker / prop firm": "FTMO",
      "Entry price": "21,480",
      "Stop loss (SL)": "21,460  ·  20 points",
      "Take profit (TP)": "21,520  ·  40 points",
      "Strategy / setup": "FBOs",
      Bias: "Pro bias",
      Status: "Closed",
    });
    expect(m.confluences).toEqual(["Liquidity sweep", "London range"]);
    expect(m.notes).toContain("\n");
    expect(m.fileName).toBe("TradeLedger-NQ-2026-12-04-1435.pdf");
  });

  it("uses true minus signs for a loss, and the user's timezone for the date", () => {
    const m = tradePdfModel(
      {
        ...win,
        direction: "short",
        net_pnl: -80,
        r_multiple: -1,
        stop_loss: 21500,
        take_profit: 21440,
      },
      "America/New_York",
    );
    expect(m.result).toBe("Loss");
    expect(m.pnl).toEqual({ text: "−US$80.00", tone: "loss" });
    expect(m.rr.text).toBe("−1.00R");
    expect(m.pips.text).toBe("−20 points");
    expect(m.fileName).toBe("TradeLedger-NQ-2026-12-04-0935.pdf");
  });

  it("handles an open trade with nothing optional filled in", () => {
    const m = tradePdfModel(
      {
        ...win,
        symbol: "EURUSD",
        bias: null,
        net_pnl: null,
        r_multiple: null,
        stop_loss: null,
        take_profit: null,
        strategy: null,
        tags: [],
        notes: "  ",
        rating: null,
        account: { name: "Demo", currency: "EUR", broker: null },
      },
      "UTC",
    );
    expect(m.result).toBe("Open");
    expect(m.pnl.text).toBe("Open");
    expect(m.rr.text).toBe("—");
    expect(m.pips.text).toBe("—");
    expect(m.notes).toBeNull();
    expect(Object.fromEntries(m.details)).not.toHaveProperty("Broker / prop firm");
    expect(Object.fromEntries(m.details)).toMatchObject({ Bias: "—", Status: "Open" });
  });
});

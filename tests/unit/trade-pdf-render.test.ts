import fs from "node:fs";

import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

import { tradePdfModel } from "@/lib/pdf/trade-model";

// The PDF module is server-only; in tests it runs in Node, which is the same thing.
vi.mock("server-only", () => ({}));

describe("renderTradePdf", () => {
  it("builds a real PDF with the trade and its screenshots", async () => {
    const { renderTradePdf } = await import("@/lib/pdf/trade-pdf");
    const { toPdfImage } = await import("@/lib/pdf/images");
    const chart = await sharp({
      create: { width: 1600, height: 900, channels: 3, background: "#0b0b0b" },
    })
      .webp()
      .toBuffer();
    const image = await toPdfImage(chart);
    expect(image?.subarray(0, 2).toString("hex")).toBe("ffd8"); // WebP became a JPEG
    expect(await toPdfImage(Buffer.from("not an image"))).toBeNull();

    const model = tradePdfModel(
      {
        symbol: "NQ",
        direction: "long",
        bias: "pro",
        entry_time: "2026-12-04T14:35:00Z",
        entry_price: 21480,
        stop_loss: 21460,
        take_profit: 21520,
        net_pnl: 800,
        r_multiple: 2,
        strategy: "FBOs",
        tags: ["Liquidity sweep", "Fair value gap", "London range"],
        notes:
          "Waited for the sweep of the Asia high, then entered on the FVG retest.\nManaged it calmly and took TP at 40 points. € £ ↗",
        rating: 4,
        account: { name: "FTMO 100k", currency: "USD", broker: "FTMO" },
      },
      "Europe/Dublin",
    );
    const pdf = await renderTradePdf(
      model,
      [{ data: image! }, { data: image! }],
      "7 Dec 2026, 10:00",
    );
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    // Details on page 1, screenshots from page 2.
    expect(
      (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length,
    ).toBeGreaterThanOrEqual(2);
    if (process.env.PDF_OUT) fs.writeFileSync(process.env.PDF_OUT, pdf);
  }, 30_000);
});

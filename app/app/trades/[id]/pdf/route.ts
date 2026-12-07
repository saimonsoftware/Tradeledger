import { formatInTimeZone } from "date-fns-tz";

import { requireUser } from "@/lib/auth/dal";
import { toPdfImage } from "@/lib/pdf/images";
import { tradePdfModel } from "@/lib/pdf/trade-model";
import { renderTradePdf } from "@/lib/pdf/trade-pdf";
import { getProfile } from "@/lib/profile/data";
import { downloadTradeScreenshots } from "@/lib/screenshots/storage";
import { createClient } from "@/lib/supabase/server";
import { getTrade } from "@/lib/trades/data";
import { idSchema } from "@/lib/validation/accounts";

// GET /app/trades/<id>/pdf → the trade as a downloadable PDF.
// The proxy already requires a login for /app/*; this checks again (rule 3.1.6),
// and every read runs with the user's own session, so RLS only ever returns
// their own trade and screenshots. Another user's id simply isn't found.

export const maxDuration = 60;

export async function GET(_req: Request, ctx: RouteContext<"/app/trades/[id]/pdf">) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return new Response("Not found", { status: 404 });

  const [trade, { timezone }] = await Promise.all([getTrade(id), getProfile()]);
  if (!trade) return new Response("Not found", { status: 404 });

  const supabase = await createClient();
  const files = await downloadTradeScreenshots(supabase, user.id, trade.id);
  const images = (await Promise.all(files.map(toPdfImage))).flatMap((data) =>
    data ? [{ data }] : [],
  );

  const model = tradePdfModel(trade, timezone);
  const pdf = await renderTradePdf(
    model,
    images,
    formatInTimeZone(new Date(), timezone, "d MMM yyyy, HH:mm"),
  );

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${model.fileName}"`,
      // Private financial data: never stored by browsers or shared caches.
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

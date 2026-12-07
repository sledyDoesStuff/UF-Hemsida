import { NextResponse } from "next/server";

import { isUuid, readJson } from "@/lib/api";
import { data } from "@/lib/data";

/**
 * POST /api/stats/view { companyId, productId? } – one storefront visit or
 * product click for the Plus statistics. Counted per day only (no cookies,
 * no personal data); the storefront de-duplicates per browser tab session.
 */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { companyId?: unknown; productId?: unknown } | null;
  if (!isUuid(body?.companyId)) return new NextResponse(null, { status: 400 });
  const productId = body.productId == null ? null : body.productId;
  if (productId !== null && !isUuid(productId)) return new NextResponse(null, { status: 400 });
  try {
    await data.recordStorefrontView(body.companyId, productId);
  } catch (error) {
    console.error("[stats] record view failed", error);
  }
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

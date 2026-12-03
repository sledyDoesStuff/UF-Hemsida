import type { NextRequest } from "next/server";

import { badRequest, isUuid, json, jsonError } from "@/lib/api";
import { data } from "@/lib/data";

/** GET /api/checkout/options?companyId=… – live prices, stock and payment options for the cart's store. */
export async function GET(request: NextRequest) {
  const companyId = request.nextUrl.searchParams.get("companyId");
  if (!isUuid(companyId)) return badRequest("Ogiltigt UF-företag.");
  try {
    const info = await data.getCheckoutInfo(companyId);
    if (!info) return json({ error: "Butiken finns inte längre eller är inte publicerad." }, { status: 404 });
    return json(info);
  } catch (error) {
    return jsonError(error, "Kunde inte hämta kassan just nu.");
  }
}

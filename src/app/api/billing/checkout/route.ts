import { badRequest, json, jsonError, readJson, requestOrigin } from "@/lib/api";
import { startBillingCheckout } from "@/lib/billing";
import { isBillingKind } from "@/lib/plans";
import { siteUrl } from "@/lib/env";

/**
 * POST /api/billing/checkout { kind: "listing_fee" | "plus" } → { url }
 * Registration fee (card or Swish) or the Plus subscription (card), paid to UF-Torget.
 */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { kind?: unknown } | null;
  if (!isBillingKind(body?.kind)) return badRequest("Okänd betalning.");
  try {
    const url = await startBillingCheckout(body.kind, siteUrl(requestOrigin(request)));
    return json({ url });
  } catch (error) {
    return jsonError(error, "Kunde inte starta betalningen. Försök igen.");
  }
}

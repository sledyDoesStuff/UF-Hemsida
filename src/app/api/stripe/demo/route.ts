import { badRequest, isUuid, json, jsonError, readJson } from "@/lib/api";
import { data } from "@/lib/data";
import { isStripeSimulated } from "@/lib/stripe";

/**
 * POST /api/stripe/demo – completes a simulated card/Klarna payment.
 * Only exists in pure demo mode (no Supabase, no Stripe keys); otherwise 404.
 */
export async function POST(request: Request) {
  if (!isStripeSimulated()) return json({ error: "Finns inte." }, { status: 404 });

  const body = (await readJson(request)) as { orderId?: unknown } | null;
  if (!isUuid(body?.orderId)) return badRequest("Ogiltig order.");

  try {
    const paid = await data.markStripeOrderPaid(body.orderId, `pi_demo_${crypto.randomUUID().slice(0, 12)}`);
    return json({ paid, url: `/kassa/tack/${body.orderId}` });
  } catch (error) {
    return jsonError(error, "Kunde inte slutföra demobetalningen.");
  }
}

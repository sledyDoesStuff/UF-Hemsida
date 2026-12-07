import { badRequest, isUuid, json, jsonError, readJson } from "@/lib/api";
import { data } from "@/lib/data";
import { getStripe, isStripeSimulated } from "@/lib/stripe";

/**
 * POST /api/stripe/cancel – the buyer came back from Checkout via "Tillbaka".
 * Expires the open Checkout Session and releases the reserved stock right away
 * instead of waiting for the session to time out.
 */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { orderId?: unknown } | null;
  if (!isUuid(body?.orderId)) return badRequest("Ogiltig order.");
  const orderId = body.orderId;

  try {
    const info = await data.getOrderPaymentInfo(orderId);
    if (!info || info.paymentMethod !== "stripe" || info.status !== "pending") return json({ cancelled: false });

    if (isStripeSimulated()) {
      await data.cancelUnpaidStripeOrder(orderId);
      return json({ cancelled: true });
    }

    if (info.stripeCheckoutSessionId && info.stripeAccountId) {
      // Direct charges: the session lives on the UF company's connected account.
      const stripe = getStripe();
      const options = { stripeAccount: info.stripeAccountId };
      const session = await stripe.checkout.sessions.retrieve(info.stripeCheckoutSessionId, {}, options);
      if (session.payment_status === "paid") return json({ cancelled: false });
      if (session.status === "open") await stripe.checkout.sessions.expire(session.id, {}, options);
    }
    await data.cancelUnpaidStripeOrder(orderId);
    return json({ cancelled: true });
  } catch (error) {
    return jsonError(error, "Kunde inte avbryta betalningen.");
  }
}

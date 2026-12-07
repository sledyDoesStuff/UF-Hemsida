import type Stripe from "stripe";

import { badRequest, json, jsonError, readJson, requestOrigin } from "@/lib/api";
import { STRIPE_MIN_TOTAL_SEK } from "@/lib/constants";
import { DataError, data } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { cardFeeOre } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getStripe, isPlaceholderStripeAccount, isStripeSimulated, toOre } from "@/lib/stripe";
import { checkoutRequestSchema, fieldErrors, firstError } from "@/lib/validation";

/**
 * POST /api/stripe/checkout – "Betala direkt med Kort / Klarna".
 * 1. place_order() creates a `pending` order (server-side prices, stock reserved)
 * 2. a Stripe Checkout Session is created as a *direct charge* on the UF
 *    company's own connected account (card + Klarna). The UF company is the
 *    merchant of record and pays Stripe's fees itself; UF-Torget only takes
 *    its application fee (5 % on Bas, 2 % on Plus – src/lib/plans.ts).
 * 3. the Connect webhook (or the thank-you page) marks the order as paid.
 */
export async function POST(request: Request) {
  const parsed = checkoutRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(firstError(parsed.error), fieldErrors(parsed.error));
  const input = parsed.data;

  try {
    const account = await data.getCompanyPaymentAccount(input.companyId);
    if (!account) throw new DataError("not_found", "UF-företaget finns inte eller är inte publicerat.");
    if (!account.acceptsStripe || !account.stripeAccountId) {
      throw new DataError("invalid", "Kortbetalning är inte aktiverad för det här UF-företaget.");
    }
    const simulated = isStripeSimulated();
    if (!simulated && isPlaceholderStripeAccount(account.stripeAccountId)) {
      throw new DataError(
        "unavailable",
        "Det här UF-företaget har bara ett demokonto hos Stripe. Välj Swish eller kontakta UF-företaget.",
      );
    }

    await enforceRateLimit("order", request.headers);
    const order = await data.placeOrder({ ...input, paymentMethod: "stripe" });

    if (order.totalSek < STRIPE_MIN_TOTAL_SEK) {
      await data.cancelUnpaidStripeOrder(order.orderId);
      throw new DataError("invalid", `Kortbetalning kräver minst ${STRIPE_MIN_TOTAL_SEK} kr.`);
    }

    if (simulated) {
      // Pure demo mode: a local stand-in for Stripe Checkout.
      return json({ orderId: order.orderId, url: `/kassa/demo-betalning/${order.orderId}` }, { status: 201 });
    }

    const details = await data.getPublicOrder(order.orderId);
    if (!details) throw new DataError("unavailable", "Kunde inte läsa den nya ordern.");

    const origin = siteUrl(requestOrigin(request));
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = details.items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: "sek",
        unit_amount: toOre(item.unitPriceSek),
        product_data: { name: item.name },
      },
    }));
    if (details.shippingSek > 0) {
      lineItems.push({
        quantity: 1,
        price_data: { currency: "sek", unit_amount: toOre(details.shippingSek), product_data: { name: "Frakt" } },
      });
    }
    const applicationFee = cardFeeOre(details.totalSek, account.plan);
    const metadata = { order_id: order.orderId, company_id: input.companyId };
    const stripeAccount = account.stripeAccountId;

    let session: Stripe.Checkout.Session;
    try {
      session = await getStripe().checkout.sessions.create(
        {
          mode: "payment",
          allowed_payment_method_types: ["card", "klarna"],
          line_items: lineItems,
          customer_email: input.customer.email,
          client_reference_id: order.orderId,
          locale: "sv",
          metadata,
          payment_intent_data: {
            description: `${details.company.name} via UF-Torget`,
            application_fee_amount: applicationFee > 0 ? applicationFee : undefined,
            metadata,
          },
          // Reserved stock is released when an unpaid session expires (minimum 30 min).
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
          success_url: `${origin}/kassa/tack/${order.orderId}?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/kassa?avbruten=${order.orderId}`,
        },
        { stripeAccount, idempotencyKey: `uf-torget-checkout-${order.orderId}` },
      );
    } catch (stripeError) {
      console.error("[stripe] checkout.sessions.create failed", stripeError);
      await data.cancelUnpaidStripeOrder(order.orderId);
      throw new DataError("unavailable", "Kunde inte starta kortbetalningen. Försök igen eller välj Swish.");
    }

    await data.attachCheckoutSession(order.orderId, session.id);
    if (!session.url) throw new DataError("unavailable", "Stripe returnerade ingen betalningslänk.");
    return json({ orderId: order.orderId, url: session.url }, { status: 201 });
  } catch (error) {
    return jsonError(error, "Kunde inte starta kortbetalningen. Försök igen.");
  }
}

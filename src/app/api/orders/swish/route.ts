import { badRequest, json, jsonError, readJson } from "@/lib/api";
import { data } from "@/lib/data";
import { enforceRateLimit } from "@/lib/rate-limit";
import { checkoutRequestSchema, fieldErrors, firstError } from "@/lib/validation";

/**
 * POST /api/orders/swish – creates a `pending_swish` order with a unique
 * reference (e.g. UF-9274) and reserves stock. place_order() in the database
 * re-prices everything server-side, so the client can't change prices.
 */
export async function POST(request: Request) {
  const parsed = checkoutRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(firstError(parsed.error), fieldErrors(parsed.error));

  try {
    await enforceRateLimit("order", request.headers);
    const order = await data.placeOrder({ ...parsed.data, paymentMethod: "swish" });
    return json(
      { orderId: order.orderId, swishReference: order.swishReference, totalSek: order.totalSek },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error, "Kunde inte skapa Swish-ordern. Försök igen.");
  }
}

import { badRequest, isUuid, json, jsonError } from "@/lib/api";
import { data } from "@/lib/data";

/** POST – the buyer pressed "Jag har swishat". Lets the UF company know a payment should be on its way. */
export async function POST(_request: Request, { params }: RouteContext<"/api/orders/[orderId]/swish-sent">) {
  const { orderId } = await params;
  if (!isUuid(orderId)) return badRequest("Ogiltig order.");
  try {
    const updated = await data.markSwishSent(orderId);
    return json({ ok: updated });
  } catch (error) {
    return jsonError(error, "Kunde inte uppdatera ordern.");
  }
}

"use server";

import { type ActionResult, actionError } from "@/lib/action-result";
import { data, userMessage } from "@/lib/data";
import { enforceRateLimit } from "@/lib/rate-limit";
import { fieldErrors, firstError, messageSchema } from "@/lib/validation";

/** Contact form on storefronts ("Kontakta / Beställ" → Skicka meddelande). */
export async function sendMessageAction(input: {
  companyId: string;
  productId: string | null;
  name: string;
  email: string;
  body: string;
  /** Honeypot – real visitors never fill this in. */
  website?: string;
}): Promise<ActionResult> {
  if (input.website) return { ok: true, message: "Tack! Ditt meddelande är skickat." };

  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) return actionError(firstError(parsed.error), fieldErrors(parsed.error));

  try {
    await enforceRateLimit("message");
    await data.sendMessage(parsed.data);
    return { ok: true, message: "Tack! Ditt meddelande är skickat och UF-företaget svarar via e-post." };
  } catch (error) {
    return actionError(userMessage(error, "Kunde inte skicka meddelandet. Försök igen om en stund."));
  }
}

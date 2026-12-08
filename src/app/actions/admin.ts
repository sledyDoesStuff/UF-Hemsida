"use server";

import { refresh } from "next/cache";

import { type ActionResult, actionError } from "@/lib/action-result";
import { requireAdmin } from "@/lib/admin";
import { DataError, data, userMessage } from "@/lib/data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function run(fallback: string, fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (error) {
    if (!(error instanceof DataError)) console.error("[admin action]", error);
    return actionError(userMessage(error, fallback));
  }
}

function checkId(id: unknown): asserts id is string {
  if (typeof id !== "string" || !UUID.test(id)) throw new DataError("invalid", "Ogiltigt id.");
}

/** The Swish payment is in the Swish app → the fee is paid and the shop goes live. */
export async function approveFeeSwishAction(requestId: string): Promise<ActionResult> {
  return run("Kunde inte godkänna betalningen.", async () => {
    checkId(requestId);
    await requireAdmin();
    await data.approveFeeSwishRequest(requestId);
    refresh();
    return { ok: true, message: "Godkänd – butiken är publicerad." };
  });
}

/** No such payment (or the wrong amount) → the company is told why and can try again. */
export async function rejectFeeSwishAction(requestId: string, note: string): Promise<ActionResult> {
  const text = typeof note === "string" ? note.trim() : "";
  if (text.length > 300) return actionError("Skriv högst 300 tecken.", { note: "Skriv högst 300 tecken." });
  return run("Kunde inte avvisa betalningen.", async () => {
    checkId(requestId);
    await requireAdmin();
    await data.rejectFeeSwishRequest(requestId, text || null);
    refresh();
    return { ok: true, message: "Avvisad – UF-företaget ser meddelandet och kan försöka igen." };
  });
}

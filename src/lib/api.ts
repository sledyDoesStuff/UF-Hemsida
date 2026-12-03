import "server-only";

import { NextResponse } from "next/server";

import { httpStatusFor, userMessage } from "@/lib/data";

const NO_STORE = { "Cache-Control": "no-store" };

export function json<T>(body: T, init?: { status?: number }) {
  return NextResponse.json(body, { status: init?.status ?? 200, headers: NO_STORE });
}

/** Maps any thrown error to a JSON error response with a Swedish, user-safe message. */
export function jsonError(error: unknown, fallback?: string, extra?: Record<string, unknown>) {
  const status = httpStatusFor(error);
  if (status >= 500) console.error("[api]", error);
  return NextResponse.json({ error: userMessage(error, fallback), ...extra }, { status, headers: NO_STORE });
}

export function badRequest(message: string, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ error: message, fieldErrors }, { status: 400, headers: NO_STORE });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** Absolute site origin for redirects (Stripe return URLs etc.). */
export function requestOrigin(request: Request): string {
  return new URL(request.url).origin;
}

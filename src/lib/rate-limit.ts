import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";

import { DataError } from "@/lib/data/errors";
import { isDemoMode, supabaseSecretKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Per-visitor limits for anonymous actions. Generous on purpose: at a UF fair many buyers share
 * the school's Wi-Fi, and mobile networks put many phones behind one address. The point is to
 * stop scripts, not people.
 */
const LIMITS = {
  order: {
    limit: 20,
    windowSeconds: 600,
    message: "Många beställningar har gjorts härifrån på kort tid. Vänta några minuter och försök igen.",
  },
  message: {
    limit: 5,
    windowSeconds: 600,
    message: "Du har skickat många meddelanden på kort tid. Vänta några minuter och försök igen.",
  },
} as const;

export type RateLimitAction = keyof typeof LIMITS;

function clientIp(h: Headers): string {
  return (
    h.get("x-nf-client-connection-ip") ?? // set by Netlify's edge, can't be spoofed by the client
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

/** The IP is never stored – only a keyed hash of it, for at most one window. */
function visitorKey(action: RateLimitAction, h: Headers): string {
  const secret = supabaseSecretKey() ?? "uf-torget-demo";
  return `${action}:${createHmac("sha256", secret).update(clientIp(h)).digest("hex").slice(0, 32)}`;
}

/** Demo mode: one counter per server instance is enough. */
const memory = new Map<string, { windowStart: number; hits: number }>();

function hitMemory(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSeconds * 1000)) * windowSeconds * 1000;
  for (const [k, entry] of memory) if (entry.windowStart + windowSeconds * 1000 < now) memory.delete(k);
  const entry = memory.get(key);
  const hits = entry && entry.windowStart === windowStart ? entry.hits + 1 : 1;
  memory.set(key, { windowStart, hits });
  return hits <= limit;
}

/**
 * Throws a DataError (HTTP 429) when this visitor has used up the limit for the action.
 * If the check itself fails (e.g. migration 005 not applied yet) it lets the request through
 * and logs the error: a broken limiter must not stop real orders.
 */
export async function enforceRateLimit(action: RateLimitAction, requestHeaders?: Headers): Promise<void> {
  const h = requestHeaders ?? (await headers());
  const { limit, windowSeconds, message } = LIMITS[action];
  const key = visitorKey(action, h);

  let allowed = true;
  if (isDemoMode()) {
    allowed = hitMemory(key, limit, windowSeconds);
  } else {
    try {
      const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
        p_key: key,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      if (error) throw error;
      allowed = data !== false;
    } catch (error) {
      console.error("[rate-limit] check failed, letting the request through:", error);
    }
  }
  if (!allowed) throw new DataError("rate_limited", message);
}

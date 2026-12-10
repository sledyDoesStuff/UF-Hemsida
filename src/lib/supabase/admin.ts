import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { supabaseSecretKey, supabaseUrl } from "@/lib/env";

/**
 * Service-role client that BYPASSES Row Level Security. Only for trusted
 * server code: Stripe checkout (reads the connected account id, which the API
 * roles may not select), the Stripe webhook, Stripe Connect onboarding and the
 * seed script.
 */
export function createAdminClient() {
  const url = supabaseUrl();
  const key = supabaseSecretKey();
  if (!url || !key) {
    throw new Error("SUPABASE_SECRET_KEY (eller SUPABASE_SERVICE_ROLE_KEY) saknas. Den krävs för Stripe-flödena.");
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

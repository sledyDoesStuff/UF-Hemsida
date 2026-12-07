import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/lib/supabase/database.types";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

type ResponseFactory = (request: NextRequest) => NextResponse;
const passThrough: ResponseFactory = (request) => NextResponse.next({ request });

/**
 * Refreshes the Supabase auth session cookie on every matched request.
 * `respond` builds the response (a pass-through, or the locale rewrite).
 */
export async function updateSession(request: NextRequest, respond: ResponseFactory = passThrough) {
  let response = respond(request);
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) return response;

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = respond(request);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it refreshes
  // the session and writes the new cookies onto the response above.
  await supabase.auth.getClaims();

  return response;
}

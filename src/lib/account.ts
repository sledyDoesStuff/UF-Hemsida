import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Two kinds of accounts share Supabase Auth: customers (/skapa-konto) and the
 * people running UF companies (/registrera). The kind is stored in the auth
 * user's metadata when the account is created. Accounts from before customer
 * accounts existed have none – they were all UF sign-ups.
 */
export type AccountKind = "kund" | "uf";

export const ACCOUNT_KIND_KEY = "account_type";

export function accountKindOf(metadata: Record<string, unknown> | null | undefined): AccountKind {
  return metadata?.[ACCOUNT_KIND_KEY] === "kund" ? "kund" : "uf";
}

/** Where a sign-in lands when no ?next= was asked for: the UF panel, the onboarding or "Mitt konto". */
export async function landingPathFor(user: { id: string; user_metadata?: Record<string, unknown> }): Promise<string> {
  let ownsCompany: boolean;
  try {
    const { data, error } = await createAdminClient().from("uf_companies").select("id").eq("owner_id", user.id).limit(1);
    if (error) throw error;
    ownsCompany = (data?.length ?? 0) > 0;
  } catch (error) {
    console.error("[auth] could not look up the account's UF company", error);
    return "/dashboard";
  }
  if (ownsCompany) return "/dashboard";
  return accountKindOf(user.user_metadata) === "kund" ? "/konto" : "/dashboard/skapa";
}

/**
 * E-mail links: the Supabase "Confirm signup" template (LANSERING.md step 2)
 * and the start page fallback in proxy.ts send everyone to the UF panel or its
 * onboarding – customers go to "Mitt konto" instead.
 */
export function confirmedLandingPath(next: string, user: { user_metadata?: Record<string, unknown> } | null | undefined): string {
  const panel = next === "/dashboard" || next.startsWith("/dashboard?") || next.startsWith("/dashboard/skapa");
  if (panel && accountKindOf(user?.user_metadata) === "kund") return "/konto";
  return next;
}

import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { isDemoMode } from "@/lib/env";
import type { Company, Viewer } from "@/lib/types";

import type { DataBackend } from "./backend";
import { demoBackend } from "./demo-backend";
import { supabaseBackend } from "./supabase-backend";

export { DataError, httpStatusFor, userMessage } from "./errors";

function backend(): DataBackend {
  return isDemoMode() ? demoBackend : supabaseBackend;
}

/**
 * Single entry point for all data access. Every call first awaits
 * `connection()`: marketplace data is live (stock, orders, demo state), so it
 * is always read at request time and never baked into the prerendered shell.
 */
export const data = new Proxy({} as DataBackend, {
  get(_target, key: string | symbol) {
    if (typeof key !== "string") return undefined;
    return async (...args: unknown[]) => {
      await connection();
      const impl = backend()[key as keyof DataBackend] as ((...a: unknown[]) => Promise<unknown>) | undefined;
      if (!impl) throw new Error(`Okänd datametod: ${key}`);
      return impl(...args);
    };
  },
});

/** The signed-in UF owner (deduplicated per request). */
export const getViewer = cache(async (): Promise<Viewer | null> => data.getViewer());

/** The signed-in owner's UF company, if they have created one. */
export const getOwnCompany = cache(async (): Promise<Company | null> => {
  const viewer = await getViewer();
  return viewer ? data.getOwnCompany(viewer) : null;
});

export async function requireViewer(next = "/dashboard"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/logga-in?next=${encodeURIComponent(next)}`);
  return viewer;
}

/** For dashboard pages: signed in AND has a company, else redirect. */
export async function requireOwnCompany(next = "/dashboard"): Promise<{ viewer: Viewer; company: Company }> {
  const viewer = await requireViewer(next);
  const company = await getOwnCompany();
  if (!company) redirect("/dashboard/skapa");
  return { viewer, company };
}

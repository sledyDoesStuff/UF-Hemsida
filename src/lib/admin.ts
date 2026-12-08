import "server-only";

import { notFound } from "next/navigation";

import { DataError, getViewer, requireViewer } from "@/lib/data";
import type { Viewer } from "@/lib/types";

/**
 * The people running UF-Torget: ADMIN_EMAILS, comma separated. They approve
 * registration fees paid with Swish on /admin.
 *
 * Register the admin account on the site before adding its address here –
 * an e-mail address can only belong to one account.
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(/[\s,;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminViewer(viewer: Viewer | null): boolean {
  const email = viewer?.email?.trim().toLowerCase();
  return Boolean(email && adminEmails().includes(email));
}

export async function isAdmin(): Promise<boolean> {
  return isAdminViewer(await getViewer());
}

/** For the admin page: signed in (else to /logga-in) and an admin (else 404). */
export async function requireAdminPage(next = "/admin"): Promise<Viewer> {
  const viewer = await requireViewer(next);
  if (!isAdminViewer(viewer)) notFound();
  return viewer;
}

/** For admin server actions. */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new DataError("unauthenticated", "Du är utloggad. Logga in igen.");
  if (!isAdminViewer(viewer)) throw new DataError("forbidden", "Du har inte behörighet att göra det här.");
  return viewer;
}

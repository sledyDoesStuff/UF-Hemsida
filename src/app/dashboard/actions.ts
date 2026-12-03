"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionResult, actionError } from "@/lib/action-result";
import { DataError, data, getOwnCompany, getViewer, userMessage } from "@/lib/data";
import { toProfileInput } from "@/lib/profile";
import { isStripeSimulated } from "@/lib/stripe";
import { syncStripeAccountStatus } from "@/lib/stripe-connect";
import type { Company } from "@/lib/types";
import {
  type CompanyProfileFormValues,
  type OnboardingFormValues,
  type ProductFormValues,
  companyProfileSchema,
  fieldErrors,
  firstError,
  onboardingSchema,
  productInputSchema,
  swishSettingsSchema,
  teamSchema,
} from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireCompany(): Promise<Company> {
  const viewer = await getViewer();
  if (!viewer) throw new DataError("unauthenticated", "Du är utloggad. Logga in igen.");
  const company = await getOwnCompany();
  if (!company) throw new DataError("not_found", "Skapa ditt UF-företag först.");
  return company;
}

async function run<T>(fallback: string, fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (error) {
    if (!(error instanceof DataError)) console.error("[dashboard action]", error);
    return actionError(userMessage(error, fallback));
  }
}

function checkId(id: unknown): asserts id is string {
  if (typeof id !== "string" || !UUID.test(id)) throw new DataError("invalid", "Ogiltigt id.");
}

// -----------------------------------------------------------------------------
// Onboarding
// -----------------------------------------------------------------------------

/**
 * Creates the company from the onboarding wizard. On success it redirects to
 * the payments step (/dashboard/betalningar?valkommen=1) – it only returns on errors.
 */
export async function createCompanyAction(input: OnboardingFormValues): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return actionError(firstError(parsed.error), fieldErrors(parsed.error));
  const result = await run<undefined>("Kunde inte skapa UF-företaget.", async () => {
    const viewer = await getViewer();
    if (!viewer) throw new DataError("unauthenticated", "Du är utloggad. Logga in igen.");
    if (await getOwnCompany()) throw new DataError("conflict", "Ni har redan ett UF-företag på UF-Torget.");
    const { profile, team, products, publish } = parsed.data;
    await data.createCompany(viewer, { profile: toProfileInput(profile), team, products, publish });
    return { ok: true };
  });
  // redirect() throws, so it must stay outside run()'s try/catch.
  if (result.ok) redirect("/dashboard/betalningar?valkommen=1");
  return result;
}

// -----------------------------------------------------------------------------
// Profile & publishing
// -----------------------------------------------------------------------------

export async function updateProfileAction(input: {
  profile: CompanyProfileFormValues;
  team: { name: string; role: string; avatarUrl: string | null }[];
}): Promise<ActionResult> {
  const profile = companyProfileSchema.safeParse(input.profile);
  if (!profile.success) return actionError(firstError(profile.error), fieldErrors(profile.error));
  const team = teamSchema.safeParse(input.team);
  if (!team.success) {
    return actionError(
      firstError(team.error),
      Object.fromEntries(Object.entries(fieldErrors(team.error)).map(([k, v]) => [`team.${k}`, v])),
    );
  }
  return run("Kunde inte spara profilen.", async () => {
    const company = await requireCompany();
    await data.updateCompany(company.id, toProfileInput(profile.data), team.data);
    refresh();
    return { ok: true, message: "Profilen är sparad." };
  });
}

export async function setPublishedAction(published: boolean): Promise<ActionResult> {
  return run("Kunde inte ändra publiceringen.", async () => {
    const company = await requireCompany();
    await data.setCompanyPublished(company.id, published);
    refresh();
    return {
      ok: true,
      message: published ? "Butiken är publicerad och syns på UF-Torget." : "Butiken är avpublicerad.",
    };
  });
}

// -----------------------------------------------------------------------------
// Products
// -----------------------------------------------------------------------------

export async function saveProductAction(
  input: ProductFormValues,
  productId?: string,
): Promise<ActionResult<{ id: string }>> {
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) return actionError(firstError(parsed.error), fieldErrors(parsed.error));
  return run("Kunde inte spara produkten.", async () => {
    if (productId !== undefined) checkId(productId);
    const company = await requireCompany();
    const product = await data.saveProduct(company.id, parsed.data, productId);
    refresh();
    return { ok: true, message: productId ? "Produkten är uppdaterad." : "Produkten är tillagd.", data: { id: product.id } };
  });
}

export async function setProductActiveAction(productId: string, active: boolean): Promise<ActionResult> {
  return run("Kunde inte uppdatera produkten.", async () => {
    checkId(productId);
    const company = await requireCompany();
    const product = (await data.getOwnProducts(company.id)).find((p) => p.id === productId);
    if (!product) throw new DataError("not_found", "Produkten hittades inte.");
    const { name, description, type, priceSek, stock, imageUrl } = product;
    await data.saveProduct(company.id, { name, description, type, priceSek, stock, imageUrl, isActive: active }, productId);
    refresh();
    return { ok: true, message: active ? `${name} visas i butiken.` : `${name} är dold.` };
  });
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  return run("Kunde inte ta bort produkten.", async () => {
    checkId(productId);
    const company = await requireCompany();
    await data.deleteProduct(company.id, productId);
    refresh();
    return { ok: true, message: "Produkten är borttagen." };
  });
}

// -----------------------------------------------------------------------------
// Orders (/dashboard/bestallningar)
// -----------------------------------------------------------------------------

export async function confirmSwishOrderAction(orderId: string): Promise<ActionResult> {
  return run("Kunde inte bekräfta betalningen.", async () => {
    checkId(orderId);
    const company = await requireCompany();
    await data.confirmSwishOrder(company.id, orderId);
    refresh();
    return { ok: true, message: "Swish-betalningen är bekräftad – ordern är betald." };
  });
}

export async function cancelOrderAction(orderId: string): Promise<ActionResult> {
  return run("Kunde inte avbryta ordern.", async () => {
    checkId(orderId);
    const company = await requireCompany();
    await data.cancelOrder(company.id, orderId);
    refresh();
    return { ok: true, message: "Ordern är avbruten och lagret är återställt." };
  });
}

export async function markOrderShippedAction(orderId: string): Promise<ActionResult> {
  return run("Kunde inte uppdatera ordern.", async () => {
    checkId(orderId);
    const company = await requireCompany();
    await data.markOrderShipped(company.id, orderId);
    refresh();
    return { ok: true, message: "Ordern är markerad som skickad." };
  });
}

// -----------------------------------------------------------------------------
// Payments (/dashboard/betalningar)
// -----------------------------------------------------------------------------

export async function saveSwishSettingsAction(input: {
  enabled: boolean;
  number: string;
  recipientName: string;
}): Promise<ActionResult<{ number: string | null }>> {
  const parsed = swishSettingsSchema.safeParse(input);
  if (!parsed.success) return actionError(firstError(parsed.error), fieldErrors(parsed.error));
  return run("Kunde inte spara Swish-inställningarna.", async () => {
    const company = await requireCompany();
    await data.saveSwishSettings(company.id, parsed.data);
    refresh();
    return {
      ok: true,
      message: parsed.data.enabled ? "Swish är aktiverat i kassan." : "Swish-inställningarna är sparade (Swish är avstängt).",
      data: { number: parsed.data.number },
    };
  });
}

export async function refreshStripeStatusAction(): Promise<ActionResult> {
  return run("Kunde inte hämta status från Stripe.", async () => {
    await requireCompany();
    await syncStripeAccountStatus();
    refresh();
    return { ok: true, message: "Stripe-status uppdaterad." };
  });
}

/** Demo mode only: pretend Stripe finished reviewing the account. */
export async function simulateStripeApprovalAction(): Promise<ActionResult> {
  return run("Kunde inte simulera godkännandet.", async () => {
    if (!isStripeSimulated()) throw new DataError("forbidden", "Finns bara i demoläget.");
    const company = await requireCompany();
    if (!company.stripeAccountId) throw new DataError("invalid", "Koppla Stripe-kontot först.");
    await data.updateStripeAccountStatus(company.stripeAccountId, {
      chargesEnabled: true,
      detailsSubmitted: true,
      payoutsEnabled: true,
    });
    refresh();
    return { ok: true, message: "Stripe-kontot är aktivt (demo) – kort och Klarna visas nu i kassan." };
  });
}

// -----------------------------------------------------------------------------
// Messages
// -----------------------------------------------------------------------------

export async function markMessageReadAction(messageId: string): Promise<ActionResult> {
  return run("Kunde inte uppdatera meddelandet.", async () => {
    checkId(messageId);
    const company = await requireCompany();
    await data.markMessageRead(company.id, messageId);
    refresh();
    return { ok: true };
  });
}

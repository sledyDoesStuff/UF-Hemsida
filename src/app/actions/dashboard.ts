"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionResult, actionError } from "@/lib/action-result";
import {
  actionOrigin,
  canPayFeeByCard,
  feeCheckoutIsDirect,
  completeDemoBilling,
  setPlusCancellation,
  startBillingCheckout,
  startBillingCheckoutFor,
} from "@/lib/billing";
import { DataError, data, getOwnCompany, getViewer, userMessage } from "@/lib/data";
import { getRequestT } from "@/lib/i18n/server";
import { type BillingKind, LISTING_FEE_SEK, isBillingKind } from "@/lib/plans";
import { toProfileInput } from "@/lib/profile";
import { isStripeSimulated } from "@/lib/stripe";
import { syncStripeAccountStatus } from "@/lib/stripe-connect";
import { feeSwishConfig, feeSwishReference } from "@/lib/swish-fee";
import type { Company } from "@/lib/types";
import {
  type CompanyProfileFormValues,
  announcementSchema,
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
 * Creates the company from the onboarding wizard as an unpublished draft. On
 * success it redirects – straight to paying the registration fee ("payNow"),
 * or to /dashboard/abonnemang – so it only returns on errors.
 */
export async function createCompanyAction(input: OnboardingFormValues): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return actionError(firstError(parsed.error), fieldErrors(parsed.error));
  let created: { company: Company; email: string | null } | null = null;
  const result = await run<undefined>("Kunde inte skapa UF-företaget.", async () => {
    const viewer = await getViewer();
    if (!viewer) throw new DataError("unauthenticated", "Du är utloggad. Logga in igen.");
    if (await getOwnCompany()) throw new DataError("conflict", "Ni har redan ett UF-företag på UF-Torget.");
    const { profile, team, products } = parsed.data;
    const company = await data.createCompany(viewer, { profile: toProfileInput(profile), team, products });
    created = { company, email: viewer.email ?? company.contactEmail ?? null };
    return { ok: true };
  });
  if (!result.ok || !created) return result;
  const { company, email } = created;

  let next = "/dashboard/abonnemang?valkommen=1";
  // With Swish to UF-Torget on, the payment method is chosen on /dashboard/abonnemang.
  if (parsed.data.payNow && feeCheckoutIsDirect()) {
    try {
      // getOwnCompany() is cached per request (still null here), so pass the new company along.
      next = await startBillingCheckoutFor(company, email, "listing_fee", await actionOrigin());
    } catch (error) {
      console.error("[onboarding] could not start the registration fee checkout", error);
      next = "/dashboard/abonnemang?valkommen=1&betalning=fel";
    }
  }
  // redirect() throws, so it must stay outside run()'s try/catch.
  redirect(next);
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
    const t = await getRequestT();
    return { ok: true, message: active ? t("{namn} visas i butiken.", { namn: name }) : t("{namn} är dold.", { namn: name }) };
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
// Abonnemang (/dashboard/abonnemang)
// -----------------------------------------------------------------------------

/** Registration fee or Plus → Stripe Checkout (or the demo payment page). Only returns on errors. */
export async function startBillingAction(kind: BillingKind): Promise<ActionResult> {
  let url: string | null = null;
  const result = await run<undefined>("Kunde inte starta betalningen.", async () => {
    if (!isBillingKind(kind)) throw new DataError("invalid", "Okänd betalning.");
    await requireCompany();
    // No card payments (e.g. only Swish to UF-Torget) → the fee section, where Swish is.
    if (kind === "listing_fee" && !canPayFeeByCard()) {
      url = "/dashboard/abonnemang#registrering";
      return { ok: true };
    }
    url = await startBillingCheckout(kind, await actionOrigin());
    return { ok: true };
  });
  if (result.ok && url) redirect(url);
  return result;
}

/** Demo mode only: "Betala" on the local stand-in for Stripe Checkout. Only returns on errors. */
export async function completeDemoBillingAction(kind: BillingKind): Promise<ActionResult> {
  const result = await run<undefined>("Kunde inte slutföra demobetalningen.", async () => {
    if (!isBillingKind(kind)) throw new DataError("invalid", "Okänd betalning.");
    await completeDemoBilling(kind);
    return { ok: true };
  });
  if (!result.ok) return result;
  // The panel header (plan, published) lives in the shared layout – re-render it too.
  revalidatePath("/[lang]/dashboard", "layout");
  redirect(kind === "listing_fee" ? "/dashboard/betalningar?publicerad=1" : "/dashboard/abonnemang?plus=aktiv");
}

/** "Vi har swishat": the registration fee was swished to UF-Torget → waits for an admin. */
export async function submitFeeSwishAction(payerName: string): Promise<ActionResult> {
  const name = typeof payerName === "string" ? payerName.trim() : "";
  if (name.length > 80) {
    return actionError("Skriv högst 80 tecken.", { payerName: "Skriv högst 80 tecken." });
  }
  return run("Kunde inte skicka in Swish-betalningen.", async () => {
    const company = await requireCompany();
    if (!feeSwishConfig()) throw new DataError("unavailable", "Swish till UF-Torget är inte påslaget.");
    if (company.listingFeePaidAt) throw new DataError("conflict", "Registreringsavgiften är redan betald.");
    await data.submitFeeSwishRequest(company.id, {
      amountSek: LISTING_FEE_SEK,
      reference: feeSwishReference(company.id),
      payerName: name || null,
    });
    refresh();
    return { ok: true, message: "Tack! Butiken publiceras så snart vi har sett betalningen." };
  });
}

export async function setPlusCancellationAction(cancel: boolean): Promise<ActionResult> {
  return run("Kunde inte ändra abonnemanget.", async () => {
    await setPlusCancellation(cancel);
    refresh();
    return {
      ok: true,
      message: cancel
        ? "Plus är uppsagt och avslutas när den betalda perioden är slut."
        : "Uppsägningen är ångrad – Plus fortsätter som vanligt.",
    };
  });
}

export async function saveAnnouncementAction(text: string): Promise<ActionResult> {
  const parsed = announcementSchema.safeParse(text);
  if (!parsed.success) return actionError(firstError(parsed.error), { announcement: firstError(parsed.error) });
  return run("Kunde inte spara kampanjbannern.", async () => {
    const company = await requireCompany();
    if (company.plan !== "plus") throw new DataError("forbidden", "Kampanjbannern ingår i Plus.");
    await data.saveAnnouncement(company.id, parsed.data);
    refresh();
    return { ok: true, message: parsed.data ? "Kampanjbannern visas i butiken." : "Kampanjbannern är borttagen." };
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

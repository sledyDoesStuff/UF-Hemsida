import { z } from "zod";

import { CATEGORIES, REGIONS } from "@/lib/constants";
import { PLANS } from "@/lib/plans";
import { formatSwishNumber, isValidSwishNumber } from "@/lib/swish";
import type { CategorySlug, RegionSlug } from "@/lib/types";
import { ensureUrl } from "@/lib/utils";

const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];
const REGION_SLUGS = REGIONS.map((r) => r.slug) as [RegionSlug, ...RegionSlug[]];

export const categorySchema = z.enum(CATEGORY_SLUGS, { error: "Välj en kategori." });
export const regionSchema = z.enum(REGION_SLUGS, { error: "Välj ett län." });

const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Ange en giltig e-postadress."));
const optionalText = (max: number) => z.string().trim().max(max, `Max ${max} tecken.`).default("");

/** Public URL prefix of the project's Storage buckets, e.g. https://x.supabase.co/storage/v1/object/public/ */
function storagePublicPrefix(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return url ? `${url.replace(/\/+$/, "")}/storage/v1/object/public/` : null;
}

/** Demo mode has no Storage, so uploads are kept as compressed data URLs instead. */
const allowDataUrls = () =>
  !(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

/**
 * Images are either our own placeholders, uploads in the project's Supabase
 * Storage, or – in demo mode only – compressed data URLs (served from
 * /api/demo-bild/… once stored). Arbitrary external
 * URLs are rejected (next/image only serves configured hosts).
 */
export const imageUrlSchema = z
  .string()
  .max(1_500_000, "Bilden är för stor.")
  .refine((value) => {
    if (/^\/placeholders\/[a-z0-9/_-]+\.(svg|png|jpe?g|webp)$/i.test(value)) return true;
    const prefix = storagePublicPrefix();
    if (prefix && value.startsWith(prefix) && !/\s/.test(value)) return true;
    if (!allowDataUrls()) return false;
    // Demo mode: a fresh upload, or one already moved to Netlify Blobs by demo-store.ts.
    return /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value) || /^\/api\/demo-bild\/[a-f0-9]{32}$/.test(value);
  }, "Ogiltig bild – ladda upp bilden igen.");

export type SocialKind = "instagram" | "tiktok" | "linkedin" | "website";

/** Accepts "@handle", "instagram.com/handle" or a full URL. */
export function normalizeSocialUrl(kind: SocialKind, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const handle = value.replace(/^@/, "").replace(/\/+$/, "");
  let url: string | null;
  if (/^https?:\/\//i.test(value)) url = value;
  else if (kind === "instagram") url = /instagram\.com/i.test(value) ? ensureUrl(value) : `https://instagram.com/${handle}`;
  else if (kind === "tiktok") url = /tiktok\.com/i.test(value) ? ensureUrl(value) : `https://tiktok.com/@${handle}`;
  else if (kind === "linkedin")
    url = /linkedin\.com/i.test(value) ? ensureUrl(value) : `https://linkedin.com/company/${handle}`;
  else url = ensureUrl(value);
  try {
    const parsed = new URL(url ?? "");
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

const socialField = (kind: SocialKind) =>
  z
    .string()
    .trim()
    .max(200, "Max 200 tecken.")
    .default("")
    .refine((v) => !v || normalizeSocialUrl(kind, v) !== null, "Ange en giltig länk eller @användarnamn.");

// -----------------------------------------------------------------------------
// UF company profile (onboarding + dashboard)
// -----------------------------------------------------------------------------

export const companyProfileSchema = z.object({
  name: z.string().trim().min(2, "Ange UF-företagets namn.").max(80, "Max 80 tecken."),
  tagline: optionalText(140),
  about: optionalText(2000),
  category: categorySchema,
  region: regionSchema,
  city: z.string().trim().min(2, "Ange stad eller kommun.").max(60, "Max 60 tecken."),
  school: z.string().trim().min(2, "Ange er skola.").max(100, "Max 100 tecken."),
  logoUrl: imageUrlSchema.nullable().default(null),
  coverUrl: imageUrlSchema.nullable().default(null),
  instagram: socialField("instagram"),
  tiktok: socialField("tiktok"),
  linkedin: socialField("linkedin"),
  website: socialField("website"),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .default("")
    .refine((v) => !v || z.email().safeParse(v).success, "Ange en giltig e-postadress."),
  shippingFeeSek: z.coerce
    .number({ error: "Ange fraktkostnad i kronor." })
    .int("Ange hela kronor.")
    .min(0, "Kan inte vara negativ.")
    .max(500, "Max 500 kr."),
  isSustainable: z.boolean().default(false),
});

export type CompanyProfileFormValues = z.input<typeof companyProfileSchema>;
export type CompanyProfileValues = z.output<typeof companyProfileSchema>;

export const teamMemberSchema = z.object({
  name: z.string().trim().min(1, "Ange namn.").max(60, "Max 60 tecken."),
  role: z.string().trim().min(1, "Ange roll.").max(40, "Max 40 tecken."),
  avatarUrl: imageUrlSchema.nullable().default(null),
});

export const teamSchema = z.array(teamMemberSchema).max(12, "Max 12 teammedlemmar.");

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Ange ett namn (minst 2 tecken).").max(80, "Max 80 tecken."),
  description: optionalText(1000),
  type: z.enum(["product", "service"], { error: "Välj produkt eller tjänst." }),
  priceSek: z.coerce
    .number({ error: "Ange ett pris." })
    .int("Ange priset i hela kronor.")
    .min(1, "Priset måste vara minst 1 kr.")
    .max(100_000, "Max 100 000 kr."),
  stock: z.union([z.null(), z.coerce.number().int("Ange ett heltal.").min(0, "Kan inte vara negativt.").max(100_000)]),
  imageUrl: imageUrlSchema.nullable().default(null),
  isActive: z.boolean().default(true),
});

export type ProductFormValues = z.input<typeof productInputSchema>;
export type ProductValues = z.output<typeof productInputSchema>;

export const onboardingSchema = z.object({
  profile: companyProfileSchema,
  team: teamSchema,
  products: z
    .array(productInputSchema)
    .max(PLANS.bas.visibleProductLimit, `Lägg till högst ${PLANS.bas.visibleProductLimit} produkter nu – fler kan läggas till efteråt.`),
  confirmRegistered: z.literal(true, {
    error: "Bekräfta att ert UF-företag är registrerat hos Ung Företagsamhet.",
  }),
  /** true → straight to paying the registration fee; false → save as a draft. */
  payNow: z.boolean(),
});

export type OnboardingFormValues = z.input<typeof onboardingSchema>;
export type OnboardingValues = z.output<typeof onboardingSchema>;

// -----------------------------------------------------------------------------
// Payments
// -----------------------------------------------------------------------------

export const swishSettingsSchema = z
  .object({
    enabled: z.boolean(),
    number: z.string().trim().max(20, "För långt nummer.").default(""),
    recipientName: z.string().trim().max(80, "Max 80 tecken.").default(""),
  })
  .superRefine((value, ctx) => {
    if (value.number && !isValidSwishNumber(value.number)) {
      ctx.addIssue({
        code: "custom",
        path: ["number"],
        message: "Ange ett 123-nummer (123 456 78 90) eller ett mobilnummer (070-123 45 67).",
      });
    }
    if (value.enabled && !value.number) {
      ctx.addIssue({ code: "custom", path: ["number"], message: "Ange ett Swish-nummer för att aktivera Swish." });
    }
    if (value.enabled && value.recipientName.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["recipientName"],
        message: "Ange mottagarnamnet som visas i Swish-appen.",
      });
    }
  })
  .transform((value) => ({
    enabled: value.enabled,
    number: value.number ? formatSwishNumber(value.number) : null,
    recipientName: value.recipientName || null,
  }));

export type SwishSettingsValues = z.output<typeof swishSettingsSchema>;

// -----------------------------------------------------------------------------
// Checkout
// -----------------------------------------------------------------------------

export const checkoutCustomerSchema = z
  .object({
    name: z.string().trim().min(2, "Ange ditt namn.").max(100, "Max 100 tecken."),
    email: emailSchema,
    phone: z.string().trim().max(30, "Max 30 tecken.").default(""),
    deliveryMethod: z.enum(["shipping", "pickup"], { error: "Välj leveranssätt." }),
    address: z.string().trim().max(120, "Max 120 tecken.").default(""),
    postalCode: z.string().trim().max(10, "Ogiltigt postnummer.").default(""),
    city: z.string().trim().max(60, "Max 60 tecken.").default(""),
    note: z.string().trim().max(1000, "Max 1000 tecken.").default(""),
  })
  .superRefine((value, ctx) => {
    if (value.deliveryMethod !== "shipping") return;
    if (!value.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Ange gatuadress." });
    if (!/^\d{3}\s?\d{2}$/.test(value.postalCode)) {
      ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Ange postnummer, t.ex. 123 45." });
    }
    if (!value.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Ange ort." });
  });

export type CheckoutCustomerFormValues = z.input<typeof checkoutCustomerSchema>;

export const checkoutRequestSchema = z.object({
  companyId: z.uuid("Ogiltigt UF-företag."),
  items: z
    .array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(99) }))
    .min(1, "Varukorgen är tom.")
    .max(50, "För många varor i varukorgen."),
  customer: checkoutCustomerSchema,
});

export type CheckoutRequest = z.output<typeof checkoutRequestSchema>;

// -----------------------------------------------------------------------------
// Contact form & auth
// -----------------------------------------------------------------------------

export const messageSchema = z.object({
  companyId: z.uuid(),
  productId: z.uuid().nullable().default(null),
  name: z.string().trim().min(1, "Ange ditt namn.").max(80, "Max 80 tecken."),
  email: emailSchema,
  body: z.string().trim().min(5, "Skriv ett meddelande (minst 5 tecken).").max(2000, "Max 2000 tecken."),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Ange ditt lösenord."),
});

const newPasswordSchema = z.string().min(8, "Lösenordet måste vara minst 8 tecken.").max(72, "Max 72 tecken.");

export const signUpSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
});

/** Customer accounts (/skapa-konto): the name is optional and only fills in the checkout. */
export const customerSignUpSchema = signUpSchema.extend({ name: optionalText(100) });

/** /installningar → "Dina uppgifter": saved to fill in the checkout. Every field is optional. */
export const customerProfileSchema = z.object({
  name: optionalText(100),
  phone: optionalText(30),
  address: optionalText(200),
  postalCode: optionalText(10),
  city: optionalText(80),
});

export const resetRequestSchema = z.object({ email: emailSchema });

export const newPasswordFormSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { message: "Lösenorden är inte likadana.", path: ["confirm"] });

/** /installningar → "Byt lösenord": the current one is checked before the new one is saved. */
export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Ange ditt nuvarande lösenord."), password: newPasswordSchema, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { message: "Lösenorden är inte likadana.", path: ["confirm"] });

/** First error message per field, for inline form errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !(key in result)) result[key] = issue.message;
  }
  return result;
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Kontrollera uppgifterna och försök igen.";
}

// -----------------------------------------------------------------------------
// Plus
// -----------------------------------------------------------------------------

export const ANNOUNCEMENT_MAX = 120;

/** Kampanjbanner (Plus). Empty = no banner. Same limit as the database constraint. */
export const announcementSchema = z
  .string()
  .trim()
  .max(ANNOUNCEMENT_MAX, `Max ${ANNOUNCEMENT_MAX} tecken.`)
  .transform((value) => (value === "" ? null : value));

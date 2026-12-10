import type { CategorySlug, RegionSlug } from "@/lib/types";

export const SITE_NAME = "UFtorget";
export const SITE_TAGLINE = "Marknadsplatsen för Sveriges UF-företag";
export const SITE_DESCRIPTION =
  "Upptäck och handla från UF-företag i hela Sverige. Stötta unga entreprenörer genom att köpa produkter och tjänster direkt från elever som driver UF-företag.";

/** The Ung Företagsamhet school year shown in trust banners. Override per deploy. */
export const CURRENT_SCHOOL_YEAR = process.env.NEXT_PUBLIC_SCHOOL_YEAR ?? "2026/27";

export const DEFAULT_SHIPPING_FEE_SEK = 49;
/** Stripe's minimum charge in SEK is 3 kr. */
export const STRIPE_MIN_TOTAL_SEK = 3;

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  description: string;
  /** Tailwind classes for the category chip/icon tile. */
  tone: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: "design-hantverk",
    label: "Design & Hantverk",
    description: "Handgjort, unikt och formgivet av unga kreatörer.",
    tone: "bg-rose-50 text-rose-700 ring-rose-100",
  },
  {
    slug: "tech-appar",
    label: "Tech & Appar",
    description: "Appar, hemsidor och smarta digitala lösningar.",
    tone: "bg-sky-50 text-sky-700 ring-sky-100",
  },
  {
    slug: "mat-dryck",
    label: "Mat & Dryck",
    description: "Lokala smaker, bakverk och drycker gjorda med kärlek.",
    tone: "bg-amber-50 text-amber-700 ring-amber-100",
  },
  {
    slug: "hallbarhet",
    label: "Hållbarhet",
    description: "Produkter och idéer som är snälla mot planeten.",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  },
  {
    slug: "tjanster",
    label: "Tjänster",
    description: "Hjälp med allt från cykelservice till grafisk design.",
    tone: "bg-violet-50 text-violet-700 ring-violet-100",
  },
  {
    slug: "event",
    label: "Event",
    description: "Fester, workshops och upplevelser att minnas.",
    tone: "bg-orange-50 text-orange-700 ring-orange-100",
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c])) as Record<
  CategorySlug,
  CategoryInfo
>;

export interface RegionInfo {
  slug: RegionSlug;
  /** Short label used in filters, e.g. "Stockholm". */
  label: string;
  /** Full county name, e.g. "Stockholms län". */
  county: string;
}

export const REGIONS: RegionInfo[] = [
  { slug: "stockholm", label: "Stockholm", county: "Stockholms län" },
  { slug: "uppsala", label: "Uppsala", county: "Uppsala län" },
  { slug: "sodermanland", label: "Södermanland", county: "Södermanlands län" },
  { slug: "ostergotland", label: "Östergötland", county: "Östergötlands län" },
  { slug: "jonkoping", label: "Jönköping", county: "Jönköpings län" },
  { slug: "kronoberg", label: "Kronoberg", county: "Kronobergs län" },
  { slug: "kalmar", label: "Kalmar", county: "Kalmar län" },
  { slug: "gotland", label: "Gotland", county: "Gotlands län" },
  { slug: "blekinge", label: "Blekinge", county: "Blekinge län" },
  { slug: "skane", label: "Skåne", county: "Skåne län" },
  { slug: "halland", label: "Halland", county: "Hallands län" },
  { slug: "vastra-gotaland", label: "Göteborg & Västra Götaland", county: "Västra Götalands län" },
  { slug: "varmland", label: "Värmland", county: "Värmlands län" },
  { slug: "orebro", label: "Örebro", county: "Örebro län" },
  { slug: "vastmanland", label: "Västmanland", county: "Västmanlands län" },
  { slug: "dalarna", label: "Dalarna", county: "Dalarnas län" },
  { slug: "gavleborg", label: "Gävleborg", county: "Gävleborgs län" },
  { slug: "vasternorrland", label: "Västernorrland", county: "Västernorrlands län" },
  { slug: "jamtland", label: "Jämtland", county: "Jämtlands län" },
  { slug: "vasterbotten", label: "Västerbotten", county: "Västerbottens län" },
  { slug: "norrbotten", label: "Norrbotten", county: "Norrbottens län" },
];

export const REGION_BY_SLUG = Object.fromEntries(REGIONS.map((r) => [r.slug, r])) as Record<
  RegionSlug,
  RegionInfo
>;

/** Region dropdowns: the big UF regions first, then the rest alphabetically. */
const POPULAR_REGIONS: RegionSlug[] = ["stockholm", "vastra-gotaland", "skane", "uppsala"];
export const ORDERED_REGIONS: RegionInfo[] = [
  ...POPULAR_REGIONS.map((slug) => REGIONS.find((r) => r.slug === slug)!),
  ...REGIONS.filter((r) => !POPULAR_REGIONS.includes(r.slug)).sort((a, b) => a.label.localeCompare(b.label, "sv")),
];

export const TEAM_ROLES = [
  "VD",
  "Vice VD",
  "Ekonomi",
  "Marknadsföring",
  "Sälj",
  "Produktion",
  "Design",
  "Tech",
  "Hållbarhet",
  "HR",
] as const;

export const SORT_OPTIONS = [
  { value: "nyast", label: "Nyast först" },
  { value: "pris-lag", label: "Lägsta pris" },
  { value: "pris-hog", label: "Högsta pris" },
] as const;

export const ORDER_STATUS_LABEL = {
  pending: "Väntar på kortbetalning",
  pending_swish: "Väntar på Swish",
  paid: "Betald",
  shipped: "Skickad",
  cancelled: "Avbruten",
} as const;

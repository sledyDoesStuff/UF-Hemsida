/**
 * Demo / seed data – the single source of truth for
 *  - the in-memory demo store (app runs without Supabase), and
 *  - scripts/seed.ts (populates a real Supabase project).
 *
 * Payment setup (so both checkout flows can be tested immediately):
 *  - Stripe only (3): ReBag Stockholm UF, KaffeKultur UF, Kodkraft UF
 *  - Swish only  (2): Cykelfixarna UF, Festfabriken UF   (123-nummer)
 *  - Both        (1): EcoWrap UF                          (kassörens mobilnummer)
 *
 * Plans: EcoWrap UF and KaffeKultur UF are on Plus, the rest on Bas (their 4th
 * product is hidden – Bas shows 3). Every company has paid the registration fee.
 *
 * Swish numbers are placeholders: 123 118 11 89 is Swish's public test number and
 * 070-174 06 xx is reserved by PTS for fiction – never send real money to them.
 *
 * NOTE: imports types only, so scripts/seed.ts can run it with tsx.
 */
import type { PlanId } from "./plans";
import type {
  CategorySlug,
  DeliveryMethod,
  OfferingType,
  OrderStatus,
  PaymentMethod,
  RegionSlug,
} from "./types";

export interface SeedProduct {
  id: string;
  name: string;
  description: string;
  type: OfferingType;
  priceSek: number;
  stock: number | null;
  imageUrl: string;
}

export interface SeedTeamMember {
  id: string;
  name: string;
  role: string;
}

export interface SeedCompany {
  id: string;
  /** Owner account created by scripts/seed.ts (password: SEED_OWNER_PASSWORD). */
  owner: { email: string; name: string };
  slug: string;
  name: string;
  tagline: string;
  about: string;
  category: CategorySlug;
  region: RegionSlug;
  city: string;
  school: string;
  logoUrl: string;
  coverUrl: string;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string;
  shippingFeeSek: number;
  isSustainable: boolean;
  isFeatured: boolean;
  plan: PlanId;
  /** Campaign banner (Plus). */
  announcement: string | null;
  createdDaysAgo: number;
  payments: {
    stripe: boolean;
    swish: { number: string; recipientName: string } | null;
  };
  products: SeedProduct[];
  team: SeedTeamMember[];
}

export interface SeedOrder {
  id: string;
  companyId: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  swishReference: string | null;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  deliveryMethod: DeliveryMethod;
  address: { street: string; postalCode: string; city: string } | null;
  note: string | null;
  items: { productId: string; quantity: number }[];
  createdHoursAgo: number;
  buyerConfirmed: boolean;
}

export interface SeedMessage {
  id: string;
  companyId: string;
  productId: string | null;
  senderName: string;
  senderEmail: string;
  body: string;
  isRead: boolean;
  createdHoursAgo: number;
}

const img = (kind: "covers" | "logos" | "products", key: string) => `/placeholders/${kind}/${key}.svg`;

export const SEED_COMPANIES: SeedCompany[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    owner: { email: "ecowrap.uf@example.com", name: "Anna Svensson" },
    slug: "ecowrap-uf",
    name: "EcoWrap UF",
    tagline: "Bivaxdukar som ersätter plastfolien i ditt kök",
    about:
      "Vi är fyra elever som tröttnade på all plastfolie som slängs efter en enda användning. EcoWrap UF handgör bivaxdukar av ekologisk bomull, svenskt bivax och kåda – tvättbara, komposterbara och tillverkade i vår skolsal i Göteborg.\n\nVarje duk håller i ungefär ett år och ersätter flera rullar plastfolie. Vi köper bivaxet från en lokal biodlare i Lerum, så pengarna stannar i regionen.",
    category: "hallbarhet",
    region: "vastra-gotaland",
    city: "Göteborg",
    school: "Kvarnbergets gymnasium",
    logoUrl: img("logos", "ecowrap-uf"),
    coverUrl: img("covers", "ecowrap-uf"),
    instagramUrl: "https://instagram.com/ecowrap.uf",
    tiktokUrl: "https://tiktok.com/@ecowrapuf",
    linkedinUrl: null,
    websiteUrl: null,
    contactEmail: "hej@ecowrap-uf.se",
    shippingFeeSek: 49,
    isSustainable: true,
    isFeatured: true,
    plan: "plus",
    announcement: "Nyhet: Brödpåsen i bivax finns nu i tre färger – hitta den under Våra produkter.",
    createdDaysAgo: 41,
    payments: {
      stripe: true,
      swish: { number: "070-174 06 52", recipientName: "EcoWrap UF / Kassör Anna Svensson" },
    },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000101",
        name: "Bivaxdukar 3-pack (S, M, L)",
        description:
          "Ersätt plastfolien! Tre handgjorda bivaxdukar i olika storlekar – perfekta för ostbiten, halva avokadon och skålen med rester. Tvätta i kallt vatten och återanvänd i ett år.",
        type: "product",
        priceSek: 189,
        stock: 38,
        imageUrl: img("products", "ecowrap-3-pack"),
      },
      {
        id: "20000000-0000-4000-8000-000000000102",
        name: "Brödpåse i bivax",
        description:
          "Rymmer en hel limpa och håller brödet fräscht längre än en plastpåse. Stängs med en knapp av kokosnöt. Mått: 30 × 40 cm.",
        type: "product",
        priceSek: 149,
        stock: 16,
        imageUrl: img("products", "ecowrap-brodpase"),
      },
      {
        id: "20000000-0000-4000-8000-000000000103",
        name: "Vegansk vaxduk (rapsvax)",
        description:
          "Samma smarta duk – men med vax från svensk raps i stället för bivax. Ett perfekt val för dig som lever veganskt. Storlek M.",
        type: "product",
        priceSek: 89,
        stock: 4,
        imageUrl: img("products", "ecowrap-vegansk"),
      },
      {
        id: "20000000-0000-4000-8000-000000000104",
        name: "Workshop: Gör din egen vaxduk",
        description:
          "90 minuter för klassen, föreningen eller kompisgänget (max 15 pers). Vi tar med allt material och alla går hem med två egna dukar. Pris per tillfälle.",
        type: "service",
        priceSek: 1200,
        stock: null,
        imageUrl: img("products", "ecowrap-workshop"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000101", name: "Elias Berg", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000102", name: "Anna Svensson", role: "Ekonomi" },
      { id: "30000000-0000-4000-8000-000000000103", name: "Maja Lind", role: "Marknadsföring" },
      { id: "30000000-0000-4000-8000-000000000104", name: "Omar Haddad", role: "Produktion" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    owner: { email: "rebag.uf@example.com", name: "Ella Nyström" },
    slug: "rebag-stockholm-uf",
    name: "ReBag Stockholm UF",
    tagline: "Väskor sydda av gamla segel, jeans och banderoller",
    about:
      "Varje år slängs tonvis med segelduk, jeans och reklambanderoller i Stockholm. Vi samlar in materialet från båtklubbar, second hand-butiker och evenemang – och syr om det till slitstarka väskor där ingen är den andra lik.\n\nAllt sys i vår ateljé på skolan. Du får en unik väska och en bit Stockholmshistoria på köpet.",
    category: "design-hantverk",
    region: "stockholm",
    city: "Stockholm",
    school: "Sjöstadens gymnasium",
    logoUrl: img("logos", "rebag-stockholm-uf"),
    coverUrl: img("covers", "rebag-stockholm-uf"),
    instagramUrl: "https://instagram.com/rebag.sthlm.uf",
    tiktokUrl: "https://tiktok.com/@rebagsthlm",
    linkedinUrl: "https://linkedin.com/company/rebag-stockholm-uf",
    websiteUrl: null,
    contactEmail: "rebag.sthlm.uf@example.com",
    shippingFeeSek: 59,
    isSustainable: true,
    isFeatured: true,
    plan: "bas",
    announcement: null,
    createdDaysAgo: 35,
    payments: { stripe: true, swish: null },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000201",
        name: "Seglarväska Classic",
        description:
          "Rymlig weekendväska av återbrukad segelduk med handtag av gammalt skot. Vattenavvisande och nästan omöjlig att slita ut. Varje väska har ett unikt mönster.",
        type: "product",
        priceSek: 449,
        stock: 7,
        imageUrl: img("products", "rebag-seglarvaska"),
      },
      {
        id: "20000000-0000-4000-8000-000000000202",
        name: "Jeans-tote",
        description:
          "Vardagstote sydd av tre par återbrukade jeans. Innerficka för mobil och nycklar. Rymmer en laptop på 13 tum.",
        type: "product",
        priceSek: 299,
        stock: 14,
        imageUrl: img("products", "rebag-jeans-tote"),
      },
      {
        id: "20000000-0000-4000-8000-000000000203",
        name: "Necessär av banderoll",
        description:
          "Färgglad necessär av en återbrukad eventbanderoll, med blixtlås och avtorkbart foder. Perfekt till gymmet eller resan.",
        type: "product",
        priceSek: 179,
        stock: 22,
        imageUrl: img("products", "rebag-necessar"),
      },
      {
        id: "20000000-0000-4000-8000-000000000204",
        name: "Laptopfodral 14″",
        description: "Vadderat fodral av segelduk och ullfilt från en nedlagd textilfabrik. Passar datorer upp till 14 tum.",
        type: "product",
        priceSek: 349,
        stock: 0,
        imageUrl: img("products", "rebag-laptopfodral"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000201", name: "Ella Nyström", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000202", name: "Noah Ekberg", role: "Design" },
      { id: "30000000-0000-4000-8000-000000000203", name: "Sara Ali", role: "Sälj" },
      { id: "30000000-0000-4000-8000-000000000204", name: "Viktor Holm", role: "Ekonomi" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    owner: { email: "kaffekultur.uf@example.com", name: "Ludvig Ek" },
    slug: "kaffekultur-uf",
    name: "KaffeKultur UF",
    tagline: "Nyrostat specialkaffe från Uppsala – packat av oss",
    about:
      "KaffeKultur UF samarbetar med ett litet rosteri i Uppsala. Vi väljer bönorna, designar förpackningarna och levererar kaffet färskt till dig – högst två veckor efter rostning.\n\nVi tror att bra kaffe ska vara spårbart: på varje påse står vilken gård bönorna kommer från och vad bonden fått betalt.",
    category: "mat-dryck",
    region: "uppsala",
    city: "Uppsala",
    school: "Celsiusgymnasiet",
    logoUrl: img("logos", "kaffekultur-uf"),
    coverUrl: img("covers", "kaffekultur-uf"),
    instagramUrl: "https://instagram.com/kaffekultur.uf",
    tiktokUrl: null,
    linkedinUrl: null,
    websiteUrl: "https://kaffekultur-uf.example.com",
    contactEmail: "kaffekultur.uf@example.com",
    shippingFeeSek: 39,
    isSustainable: false,
    isFeatured: true,
    plan: "plus",
    announcement: "Veckans rost: Espresso Domkyrkan – rostad i Uppsala och skickad samma vecka.",
    createdDaysAgo: 28,
    payments: { stripe: true, swish: null },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000301",
        name: "Bryggkaffe Fyris – mellanrost 250 g",
        description: "Mjukt och balanserat med toner av mjölkchoklad och hasselnöt. Bönor från Huila, Colombia. Malet för bryggare.",
        type: "product",
        priceSek: 119,
        stock: 46,
        imageUrl: img("products", "kaffe-fyris"),
      },
      {
        id: "20000000-0000-4000-8000-000000000302",
        name: "Espresso Domkyrkan 250 g",
        description: "Fyllig espressorost med smak av mörk choklad och körsbär. Hela bönor – mal precis innan du bryggs.",
        type: "product",
        priceSek: 129,
        stock: 30,
        imageUrl: img("products", "kaffe-espresso"),
      },
      {
        id: "20000000-0000-4000-8000-000000000303",
        name: "Cold brew-kit",
        description: "Allt du behöver för en liter cold brew: grovmalet kaffe, återanvändbar filterpåse och vår enkla recepttavla.",
        type: "product",
        priceSek: 199,
        stock: 12,
        imageUrl: img("products", "kaffe-cold-brew"),
      },
      {
        id: "20000000-0000-4000-8000-000000000304",
        name: "Presentlåda: Kaffe & kaka",
        description: "Två påsar kaffe, hembakade chokladbiskvier och ett handskrivet kort. Den perfekta presenten till lärare och mormor.",
        type: "product",
        priceSek: 279,
        stock: 9,
        imageUrl: img("products", "kaffe-presentlada"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000301", name: "Ludvig Ek", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000302", name: "Hanna Sjöberg", role: "Marknadsföring" },
      { id: "30000000-0000-4000-8000-000000000303", name: "Amir Rahimi", role: "Ekonomi" },
      { id: "30000000-0000-4000-8000-000000000304", name: "Wilma Strand", role: "Sälj" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    owner: { email: "kodkraft.uf@example.com", name: "Alva Lindqvist" },
    slug: "kodkraft-uf",
    name: "Kodkraft UF",
    tagline: "Snygga hemsidor och appar för lokala småföretag",
    about:
      "Vi är tre programmeringsnördar och en designer som bygger hemsidor åt frisörer, föreningar och caféer i Linköping. Snabbt, mobilanpassat och till ett pris som även småföretag har råd med.\n\nVi har också byggt PluggPlan – en studieplanerare som redan används av över 600 elever.",
    category: "tech-appar",
    region: "ostergotland",
    city: "Linköping",
    school: "Östgötagymnasiet",
    logoUrl: img("logos", "kodkraft-uf"),
    coverUrl: img("covers", "kodkraft-uf"),
    instagramUrl: "https://instagram.com/kodkraft.uf",
    tiktokUrl: null,
    linkedinUrl: "https://linkedin.com/company/kodkraft-uf",
    websiteUrl: "https://kodkraft-uf.example.com",
    contactEmail: "kodkraft.uf@example.com",
    shippingFeeSek: 0,
    isSustainable: false,
    isFeatured: false,
    plan: "bas",
    announcement: null,
    createdDaysAgo: 19,
    payments: { stripe: true, swish: null },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000401",
        name: "Hemsida Start (1 sida)",
        description:
          "En snygg, mobilanpassad one-pager med kontaktformulär, karta och öppettider. Klar inom två veckor. Domän och hosting första året ingår.",
        type: "service",
        priceSek: 1490,
        stock: null,
        imageUrl: img("products", "kod-hemsida-start"),
      },
      {
        id: "20000000-0000-4000-8000-000000000402",
        name: "Hemsida Plus (5 sidor)",
        description: "För dig som vill ha mer: upp till fem sidor, bildgalleri, bokningslänk och grundläggande SEO.",
        type: "service",
        priceSek: 2990,
        stock: null,
        imageUrl: img("products", "kod-hemsida-plus"),
      },
      {
        id: "20000000-0000-4000-8000-000000000403",
        name: "PluggPlan Premium – 1 läsår",
        description: "Lås upp obegränsade ämnen, påminnelser och delade gruppscheman i vår studieplanerare PluggPlan.",
        type: "service",
        priceSek: 49,
        stock: null,
        imageUrl: img("products", "kod-pluggplan"),
      },
      {
        id: "20000000-0000-4000-8000-000000000404",
        name: "IT-hjälp hemma (1 timme)",
        description: "Vi hjälper dig eller dina föräldrar med mobilen, datorn, wifi eller BankID – med tålamod och utan krångliga ord.",
        type: "service",
        priceSek: 199,
        stock: null,
        imageUrl: img("products", "kod-it-hjalp"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000401", name: "Alva Lindqvist", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000402", name: "Isak Johansson", role: "Tech" },
      { id: "30000000-0000-4000-8000-000000000403", name: "Leo Nguyen", role: "Design" },
      { id: "30000000-0000-4000-8000-000000000404", name: "Felicia Karlsson", role: "Sälj" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    owner: { email: "cykelfixarna.uf@example.com", name: "Melvin Persson" },
    slug: "cykelfixarna-uf",
    name: "Cykelfixarna UF",
    tagline: "Mobil cykelservice – vi fixar cykeln där du är",
    about:
      "Punka på väg till skolan? Gnisslande kedja? Vi cyklar ut med vår verktygsvagn och servar cykeln utanför din dörr, på skolgården eller på jobbet i Malmö.\n\nVi tycker att fler ska välja cykeln – därför är våra priser låga och reservdelarna begagnade när det går.",
    category: "tjanster",
    region: "skane",
    city: "Malmö",
    school: "Öresundsgymnasiet",
    logoUrl: img("logos", "cykelfixarna-uf"),
    coverUrl: img("covers", "cykelfixarna-uf"),
    instagramUrl: "https://instagram.com/cykelfixarna.uf",
    tiktokUrl: "https://tiktok.com/@cykelfixarna",
    linkedinUrl: null,
    websiteUrl: null,
    contactEmail: "cykelfixarna.uf@example.com",
    shippingFeeSek: 49,
    isSustainable: true,
    isFeatured: true,
    plan: "bas",
    announcement: null,
    createdDaysAgo: 12,
    payments: {
      stripe: false,
      swish: { number: "123 456 78 90", recipientName: "Cykelfixarna UF" },
    },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000501",
        name: "Cykelservice Bas",
        description: "Vi justerar växlar och bromsar, smörjer kedjan och pumpar däcken. Tar ca 45 minuter och görs där du är i Malmö.",
        type: "service",
        priceSek: 349,
        stock: null,
        imageUrl: img("products", "cykel-service"),
      },
      {
        id: "20000000-0000-4000-8000-000000000502",
        name: "Punkteringslagning",
        description: "Lagning av punktering inklusive ny slang vid behov. Vi kommer oftast samma dag.",
        type: "service",
        priceSek: 149,
        stock: null,
        imageUrl: img("products", "cykel-punktering"),
      },
      {
        id: "20000000-0000-4000-8000-000000000503",
        name: "Vinterkoll: lampor & däck",
        description: "Vi kollar lyse, reflexer och däck och byter till vinterdäck om du har egna. Bli sedd i mörkret!",
        type: "service",
        priceSek: 249,
        stock: null,
        imageUrl: img("products", "cykel-vinterkoll"),
      },
      {
        id: "20000000-0000-4000-8000-000000000504",
        name: "LED-lampset fram + bak",
        description: "Laddningsbara LED-lampor med USB-C. Fyra ljuslägen och upp till 10 timmars batteritid. Monteras på 10 sekunder.",
        type: "product",
        priceSek: 179,
        stock: 21,
        imageUrl: img("products", "cykel-lampset"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000501", name: "Melvin Persson", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000502", name: "Ida Mårtensson", role: "Ekonomi" },
      { id: "30000000-0000-4000-8000-000000000503", name: "Adam Larsson", role: "Produktion" },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    owner: { email: "festfabriken.uf@example.com", name: "Tilde Öberg" },
    slug: "festfabriken-uf",
    name: "Festfabriken UF",
    tagline: "DJ, fotobås och dekor till skolfesten och studenten",
    about:
      "Festfabriken UF gör skolfesten, studentmottagningen och 18-årsfesten oförglömlig. Vi har egen ljud- och ljusutrustning, en fotobås med roliga props och massor av dekor.\n\nVi har redan arrangerat över 20 fester i Umeå – fråga gärna efter referenser!",
    category: "event",
    region: "vasterbotten",
    city: "Umeå",
    school: "Norrskensgymnasiet",
    logoUrl: img("logos", "festfabriken-uf"),
    coverUrl: img("covers", "festfabriken-uf"),
    instagramUrl: "https://instagram.com/festfabriken.uf",
    tiktokUrl: "https://tiktok.com/@festfabriken",
    linkedinUrl: null,
    websiteUrl: null,
    contactEmail: "festfabriken.uf@example.com",
    shippingFeeSek: 69,
    isSustainable: false,
    isFeatured: false,
    plan: "bas",
    announcement: null,
    createdDaysAgo: 6,
    payments: {
      stripe: false,
      swish: { number: "123 118 11 89", recipientName: "Festfabriken UF" },
    },
    products: [
      {
        id: "20000000-0000-4000-8000-000000000601",
        name: "DJ-paket kväll (4 h)",
        description: "DJ med ljudanläggning och ljusshow för upp till 150 gäster. Vi tar önskelåtar och anpassar musiken efter publiken.",
        type: "service",
        priceSek: 1990,
        stock: null,
        imageUrl: img("products", "fest-dj"),
      },
      {
        id: "20000000-0000-4000-8000-000000000602",
        name: "Fotobås med props",
        description: "Fotobås med ringljus, bakgrund och en låda full av props. Bilderna delas digitalt via QR-kod under kvällen.",
        type: "service",
        priceSek: 1290,
        stock: null,
        imageUrl: img("products", "fest-fotobas"),
      },
      {
        id: "20000000-0000-4000-8000-000000000603",
        name: "Festkit dekor – 30 personer",
        description: "Ballonger, girlanger, bordskonfetti och ljusslingor i valfri färgtema. Räcker till en fest för 30 personer.",
        type: "product",
        priceSek: 399,
        stock: 11,
        imageUrl: img("products", "fest-festkit"),
      },
      {
        id: "20000000-0000-4000-8000-000000000604",
        name: "Studentskylt (stor)",
        description: "Stor studentskylt i kraftig kartong, tryckt med valfri barnbild och namn. Ange önskemål i ordermeddelandet.",
        type: "product",
        priceSek: 249,
        stock: 28,
        imageUrl: img("products", "fest-studentskylt"),
      },
    ],
    team: [
      { id: "30000000-0000-4000-8000-000000000601", name: "Tilde Öberg", role: "VD" },
      { id: "30000000-0000-4000-8000-000000000602", name: "Hugo Nilsson", role: "Marknadsföring" },
      { id: "30000000-0000-4000-8000-000000000603", name: "Selma Hassan", role: "Ekonomi" },
      { id: "30000000-0000-4000-8000-000000000604", name: "Arvid Lundgren", role: "Sälj" },
    ],
  },
];

/** A few example orders so each dashboard has something to manage right away. */
export const SEED_ORDERS: SeedOrder[] = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    companyId: "10000000-0000-4000-8000-000000000001",
    paymentMethod: "swish",
    status: "pending_swish",
    swishReference: "UF-4821",
    buyerName: "Lisa Andersson",
    buyerEmail: "lisa.andersson@example.com",
    buyerPhone: "070-174 06 31",
    deliveryMethod: "pickup",
    address: null,
    note: "Kan jag hämta på skolan på fredag?",
    items: [{ productId: "20000000-0000-4000-8000-000000000101", quantity: 2 }],
    createdHoursAgo: 2,
    buyerConfirmed: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    companyId: "10000000-0000-4000-8000-000000000001",
    paymentMethod: "stripe",
    status: "paid",
    swishReference: null,
    buyerName: "Johan Ek",
    buyerEmail: "johan.ek@example.com",
    buyerPhone: null,
    deliveryMethod: "shipping",
    address: { street: "Vasagatan 12", postalCode: "411 24", city: "Göteborg" },
    note: null,
    items: [
      { productId: "20000000-0000-4000-8000-000000000102", quantity: 1 },
      { productId: "20000000-0000-4000-8000-000000000103", quantity: 1 },
    ],
    createdHoursAgo: 20,
    buyerConfirmed: false,
  },
  {
    id: "40000000-0000-4000-8000-000000000003",
    companyId: "10000000-0000-4000-8000-000000000001",
    paymentMethod: "swish",
    status: "shipped",
    swishReference: "UF-3307",
    buyerName: "Karin Holm",
    buyerEmail: "karin.holm@example.com",
    buyerPhone: null,
    deliveryMethod: "shipping",
    address: { street: "Kungsportsavenyen 3", postalCode: "411 36", city: "Göteborg" },
    note: null,
    items: [{ productId: "20000000-0000-4000-8000-000000000101", quantity: 1 }],
    createdHoursAgo: 75,
    buyerConfirmed: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000004",
    companyId: "10000000-0000-4000-8000-000000000005",
    paymentMethod: "swish",
    status: "pending_swish",
    swishReference: "UF-9274",
    buyerName: "Oskar Nilsson",
    buyerEmail: "oskar.nilsson@example.com",
    buyerPhone: "070-174 06 77",
    deliveryMethod: "pickup",
    address: null,
    note: "Cykeln står utanför Malmö Centralstation, västra entrén.",
    items: [{ productId: "20000000-0000-4000-8000-000000000501", quantity: 1 }],
    createdHoursAgo: 1,
    buyerConfirmed: false,
  },
  {
    id: "40000000-0000-4000-8000-000000000005",
    companyId: "10000000-0000-4000-8000-000000000006",
    paymentMethod: "swish",
    status: "paid",
    swishReference: "UF-1307",
    buyerName: "Ebba Lund",
    buyerEmail: "ebba.lund@example.com",
    buyerPhone: null,
    deliveryMethod: "shipping",
    address: { street: "Rådhusesplanaden 8", postalCode: "903 28", city: "Umeå" },
    note: "Namn på skylten: Ebba! Studenten 2027",
    items: [{ productId: "20000000-0000-4000-8000-000000000604", quantity: 1 }],
    createdHoursAgo: 30,
    buyerConfirmed: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000006",
    companyId: "10000000-0000-4000-8000-000000000006",
    paymentMethod: "swish",
    status: "pending_swish",
    swishReference: "UF-5560",
    buyerName: "Theo Berglund",
    buyerEmail: "theo.berglund@example.com",
    buyerPhone: null,
    deliveryMethod: "pickup",
    address: null,
    note: "Gäller 18-årsfest lördag 14/3, Umeå.",
    items: [{ productId: "20000000-0000-4000-8000-000000000602", quantity: 1 }],
    createdHoursAgo: 5,
    buyerConfirmed: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000007",
    companyId: "10000000-0000-4000-8000-000000000003",
    paymentMethod: "stripe",
    status: "shipped",
    swishReference: null,
    buyerName: "Fredrik Sandberg",
    buyerEmail: "fredrik.sandberg@example.com",
    buyerPhone: null,
    deliveryMethod: "shipping",
    address: { street: "Svartbäcksgatan 21", postalCode: "753 32", city: "Uppsala" },
    note: null,
    items: [
      { productId: "20000000-0000-4000-8000-000000000301", quantity: 2 },
      { productId: "20000000-0000-4000-8000-000000000304", quantity: 1 },
    ],
    createdHoursAgo: 52,
    buyerConfirmed: false,
  },
];

export const SEED_MESSAGES: SeedMessage[] = [
  {
    id: "50000000-0000-4000-8000-000000000001",
    companyId: "10000000-0000-4000-8000-000000000001",
    productId: "20000000-0000-4000-8000-000000000104",
    senderName: "Karin, Lerums scoutkår",
    senderEmail: "karin.scout@example.com",
    body: "Hej! Vi är 12 scouter som gärna vill ha en vaxduksworkshop i april. Har ni möjlighet att komma till Lerum en tisdagskväll?",
    isRead: false,
    createdHoursAgo: 4,
  },
  {
    id: "50000000-0000-4000-8000-000000000002",
    companyId: "10000000-0000-4000-8000-000000000001",
    productId: null,
    senderName: "Mats på Café Linné",
    senderEmail: "mats.cafe@example.com",
    body: "Vi skulle vilja sälja era bivaxdukar i vårt café. Har ni ett återförsäljarpris?",
    isRead: true,
    createdHoursAgo: 49,
  },
  {
    id: "50000000-0000-4000-8000-000000000003",
    companyId: "10000000-0000-4000-8000-000000000005",
    productId: "20000000-0000-4000-8000-000000000501",
    senderName: "Petra",
    senderEmail: "petra.k@example.com",
    body: "Hej! Servar ni även elcyklar?",
    isRead: false,
    createdHoursAgo: 9,
  },
];

import type { Locale } from "@/lib/i18n/config";
import type { Operator } from "@/lib/operator";
import { LISTING_FEE_SEK, PLANS } from "@/lib/plans";

/**
 * The terms (/villkor) and the privacy policy (/integritet), in Swedish and English.
 * The Swedish text is the one that applies; the English one is a translation.
 * Have the texts reviewed before launch – they are a starting point, not legal advice.
 */

export type LegalBlock = string | { list: string[] };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDoc {
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}

export const LEGAL_UPDATED = "2026-12-07";

function vars(op: Operator, locale: Locale) {
  const org = op.orgNumber ? (locale === "en" ? ` (reg. no. ${op.orgNumber})` : ` (org.nr ${op.orgNumber})`) : "";
  return {
    who: `${op.name}${org}`,
    contact: op.address ? `${op.email} · ${op.address}` : op.email,
    email: op.email,
    fee: LISTING_FEE_SEK,
    basFee: PLANS.bas.cardFeePercent,
    plusFee: PLANS.plus.cardFeePercent,
    plusPrice: PLANS.plus.monthlyPriceSek,
  };
}

export function termsDoc(locale: Locale, op: Operator): LegalDoc {
  const v = vars(op, locale);
  if (locale === "en") {
    return {
      title: "Terms",
      intro: "What applies when you shop on UF-Torget, and when a UF company sells here. The Swedish version of these terms is the one that applies.",
      updated: "Last updated 7 December 2026",
      sections: [
        {
          id: "om",
          title: "About UF-Torget",
          blocks: [
            "UF-Torget is an online marketplace where UF companies show and sell their products and services.",
            `UF-Torget is run by ${v.who}. Contact: ${v.contact}.`,
            "UF-Torget is an independent service and is not affiliated with Ung Företagsamhet Sverige (Junior Achievement Sweden).",
          ],
        },
        {
          id: "kopare",
          title: "When you shop",
          blocks: [
            "When you place an order, you make a purchase agreement directly with the UF company that sells the product or service. UF-Torget is not the seller and not a party to the purchase – we provide the marketplace and the checkout.",
            "Prices are in Swedish kronor. The UF company is responsible for the information about the product, the price, delivery and any shipping or pickup terms being correct.",
            {
              list: [
                "Card and Klarna: the payment is handled by Stripe and goes straight to the UF company's own Stripe account. Klarna's own terms apply when you pay with Klarna.",
                "Swish: you pay straight to the UF company's Swish number. The order counts as paid once the UF company has confirmed that the money has arrived.",
              ],
            },
            "Delivery or pickup happens as shown at checkout. Ask the UF company about the delivery, for example through the contact form in the shop.",
            "When you buy goods at a distance you normally have a 14-day right of withdrawal as a consumer under the Swedish Distance Contracts Act. It does not apply to, among other things, food and other goods that spoil quickly, goods made to your specifications, and services that have been fully performed with your consent. Contact the UF company if you want to withdraw from a purchase.",
            "If an item is faulty, you have the right to complain under the Swedish Consumer Sales Act. Contact the UF company as soon as you notice the fault.",
            `If you and the UF company can't agree, contact us at ${v.email} and we'll try to help. You can also turn to the National Board for Consumer Disputes (arn.se).`,
          ],
        },
        {
          id: "uf-foretag",
          title: "For UF companies",
          blocks: [
            "Only UF companies registered with Ung Företagsamhet for the current school year may have a shop on UF-Torget. The person who creates the account confirms this and is responsible for the account. Only share the login within the team.",
            "To accept card and Klarna payments, the UF company connects its own Stripe account. Stripe requires the account holder to be at least 18. UF companies with nobody aged 18 can accept Swish. Stripe's own terms apply to the Stripe account.",
            {
              list: [
                `Registration fee: ${v.fee} kr per school year. The shop is published once the fee has been paid.`,
                `Basic: no monthly fee. UF-Torget takes ${v.basFee} % of every card and Klarna purchase.`,
                `Plus: ${v.plusPrice} kr per month with no commitment. UF-Torget takes ${v.plusFee} % of every card and Klarna purchase.`,
                "Swish: UF-Torget takes no fee.",
                "Stripe's own fees are deducted from the UF company's Stripe account.",
              ],
            },
            "The registration fee is not refunded once the shop has been published. Plus can be cancelled at any time and then stays active until the end of the paid period.",
            "The UF company is the seller and is responsible for its products, its information and its customers: that goods and services are delivered as promised, that withdrawals and complaints are handled according to the law, and that pictures and texts don't infringe anyone else's rights.",
            "It is not allowed to sell alcohol, tobacco or nicotine products, medicines, weapons, fireworks, counterfeit goods, illegally copied content, or anything else that breaks the law or Ung Företagsamhet's rules.",
            "The UF company owns its content but lets UF-Torget show it on the marketplace, for example on the home page and in Explore.",
            "UF-Torget may hide products or unpublish a shop that breaks these terms, and close accounts for serious or repeated violations. We always try to contact the UF company first.",
          ],
        },
        {
          id: "ansvar",
          title: "Liability and changes",
          blocks: [
            "We do our best to keep UF-Torget working, but can't promise that it is always available or free of errors. To the extent the law allows, UF-Torget is not liable for purchases between buyers and UF companies or for indirect damage.",
            "We may change these terms. We tell UF companies about significant changes by email at least 30 days before they apply.",
            "Swedish law applies.",
          ],
        },
      ],
    };
  }
  return {
    title: "Villkor",
    intro: "Det här gäller när du handlar på UF-Torget och när ett UF-företag säljer här.",
    updated: "Senast uppdaterad 7 december 2026",
    sections: [
      {
        id: "om",
        title: "Om UF-Torget",
        blocks: [
          "UF-Torget är en marknadsplats på internet där UF-företag visar och säljer sina produkter och tjänster.",
          `UF-Torget drivs av ${v.who}. Kontakt: ${v.contact}.`,
          "UF-Torget är en oberoende tjänst och är inte ansluten till Ung Företagsamhet Sverige.",
        ],
      },
      {
        id: "kopare",
        title: "När du handlar",
        blocks: [
          "När du beställer ingår du ett köpavtal direkt med UF-företaget som säljer varan eller tjänsten. UF-Torget är inte säljare och inte part i köpet – vi tillhandahåller marknadsplatsen och kassan.",
          "Priserna anges i svenska kronor. UF-företaget ansvarar för att uppgifterna om produkten, priset, leveransen och eventuella frakt- eller upphämtningsvillkor stämmer.",
          {
            list: [
              "Kort och Klarna: betalningen hanteras av Stripe och går direkt till UF-företagets eget Stripe-konto. Klarnas egna villkor gäller när du betalar med Klarna.",
              "Swish: du betalar direkt till UF-företagets Swish-nummer. Ordern räknas som betald när UF-företaget har bekräftat att pengarna har kommit in.",
            ],
          },
          "Leverans eller upphämtning sker så som det står i kassan. Frågor om leveransen ställer du till UF-företaget, till exempel via kontaktformuläret i butiken.",
          "När du köper en vara på distans har du som konsument normalt 14 dagars ångerrätt enligt lagen om distansavtal. Ångerrätten gäller bland annat inte livsmedel och andra varor som snabbt blir dåliga, varor som tillverkats efter dina önskemål och tjänster som har utförts helt med ditt samtycke. Kontakta UF-företaget om du vill ångra ett köp.",
          "Är en vara felaktig har du rätt att reklamera den enligt konsumentköplagen. Kontakta UF-företaget så snart du har upptäckt felet.",
          `Kommer du och UF-företaget inte överens? Kontakta oss på ${v.email} så försöker vi hjälpa till. Du kan också vända dig till Allmänna reklamationsnämnden (arn.se).`,
        ],
      },
      {
        id: "uf-foretag",
        title: "För UF-företag",
        blocks: [
          "Bara UF-företag som är registrerade hos Ung Företagsamhet för det aktuella läsåret får ha en butik på UF-Torget. Den som skapar kontot intygar att så är fallet och ansvarar för kontot. Dela inloggningen bara inom teamet.",
          "För att ta emot kort- och Klarnabetalningar kopplar UF-företaget ett eget Stripe-konto. Stripe kräver att kontoinnehavaren är minst 18 år. UF-företag där ingen är 18 kan ta emot Swish. Stripes egna villkor gäller för Stripe-kontot.",
          {
            list: [
              `Registreringsavgift: ${v.fee} kr per läsår. Butiken publiceras när avgiften är betald.`,
              `Bas: ingen månadsavgift. UF-Torget tar ${v.basFee} % av varje kort- och Klarnaköp.`,
              `Plus: ${v.plusPrice} kr per månad utan bindningstid. UF-Torget tar ${v.plusFee} % av varje kort- och Klarnaköp.`,
              "Swish: UF-Torget tar ingen avgift.",
              "Stripes egna avgifter dras från UF-företagets Stripe-konto.",
            ],
          },
          "Registreringsavgiften återbetalas inte när butiken har publicerats. Plus kan avslutas när som helst och gäller då till slutet av den betalda perioden.",
          "UF-företaget är säljare och ansvarar för sina produkter, sina uppgifter och sina kunder: att varor och tjänster levereras som utlovat, att ångerrätt och reklamationer hanteras enligt lag och att bilder och texter inte gör intrång i någon annans rättigheter.",
          "Det är inte tillåtet att sälja alkohol, tobak eller nikotinprodukter, läkemedel, vapen, fyrverkerier, förfalskade varor, olagligt kopierat innehåll eller något annat som strider mot lag eller mot Ung Företagsamhets regler.",
          "UF-företaget äger sitt innehåll men låter UF-Torget visa det på marknadsplatsen, till exempel på startsidan och i Utforska.",
          "UF-Torget får dölja produkter eller avpublicera en butik som bryter mot villkoren, och stänga konton vid allvarliga eller upprepade överträdelser. Vi försöker alltid kontakta UF-företaget först.",
        ],
      },
      {
        id: "ansvar",
        title: "Ansvar och ändringar",
        blocks: [
          "Vi gör vårt bästa för att UF-Torget ska fungera, men kan inte lova att tjänsten alltid är tillgänglig eller fri från fel. Så långt lagen tillåter ansvarar UF-Torget inte för köp mellan köpare och UF-företag eller för indirekta skador.",
          "Vi kan ändra villkoren. Väsentliga ändringar meddelar vi UF-företagen via e-post minst 30 dagar innan de börjar gälla.",
          "Svensk lag gäller.",
        ],
      },
    ],
  };
}

export function privacyDoc(locale: Locale, op: Operator): LegalDoc {
  const v = vars(op, locale);
  if (locale === "en") {
    return {
      title: "Privacy & cookies",
      intro: "Which personal data UF-Torget processes, why, and what rights you have.",
      updated: "Last updated 7 December 2026",
      sections: [
        {
          id: "ansvarig",
          title: "Who is responsible",
          blocks: [
            `${v.who} is the controller for the processing on UF-Torget. Contact us at ${v.contact}.`,
            "When you shop, the UF company receives your order details and is responsible for how it uses them, for example for delivery and customer service.",
          ],
        },
        {
          id: "uppgifter",
          title: "Which data",
          blocks: [
            {
              list: [
                "When you shop: name, email, phone number (if you give it), delivery address for shipping, your message to the seller and what you bought. Card details are handled by Stripe and never reach UF-Torget.",
                "When you write to a UF company: name, email and the message.",
                "Customer accounts: email, password (stored encrypted), the name, phone number and address you choose to save for the checkout, and the orders you place while signed in.",
                "UF company accounts: email, password (stored encrypted), information about the company and the team shown in the shop (name, role and photo if you add one), Swish number, and records of payments and fees.",
                "When you place an order or send a message we keep a scrambled (hashed) form of your IP address for a short while, normally ten minutes, to stop abuse. The IP address itself is not stored.",
                "Visitor statistics: we count visits and product clicks per shop and day. The statistics contain no personal data and use no cookies.",
              ],
            },
          ],
        },
        {
          id: "syften",
          title: "Why, and on what legal basis",
          blocks: [
            {
              list: [
                "Carrying out purchases and passing the order to the UF company – contract.",
                "Running customer accounts (order history, saved details) and the UF companies' accounts and shops – contract.",
                "Charging and bookkeeping the registration fee and Plus – contract and legal obligation (the Swedish Bookkeeping Act).",
                "Protecting the service against fraud and abuse, for example by limiting the number of orders from the same connection – legitimate interest.",
              ],
            },
          ],
        },
        {
          id: "mottagare",
          title: "Who receives the data",
          blocks: [
            {
              list: [
                "The UF company you buy from or write to.",
                "Suppliers that help us run the service and may only process the data on our instructions: Supabase (database and login), Netlify (hosting) and our email provider.",
                "Stripe handles card and Klarna payments and is independently responsible for the data needed for the payment, as is Klarna when you pay with Klarna.",
              ],
            },
            "Some suppliers may process data outside the EU/EEA, for example in the USA. The transfer is then based on the European Commission's standard contractual clauses or the EU–US Data Privacy Framework.",
          ],
        },
        {
          id: "lagring",
          title: "How long",
          blocks: [
            "We don't keep data longer than we need it. Orders are kept as long as they are needed for the purchase, complaints (up to three years) and bookkeeping. Messages to UF companies are kept as long as the UF company's account exists. Accounts and shops are kept until the account is closed – you can delete a customer account yourself under Settings. Records of payments to UF-Torget are kept for seven years under the Swedish Bookkeeping Act.",
          ],
        },
        {
          id: "rattigheter",
          title: "Your rights",
          blocks: [
            `You have the right to know which data we hold about you, to have incorrect data corrected, to have data deleted, to restrict processing, to object to processing based on legitimate interest and to receive your data (data portability). With a customer account you can download your data and delete the account yourself under Settings; for everything else, write to ${v.email}.`,
            "You can complain to the Swedish Authority for Privacy Protection (imy.se).",
          ],
        },
        {
          id: "cookies",
          title: "Cookies",
          blocks: [
            "UF-Torget only uses cookies and storage that are needed for the service to work, so we don't ask for consent.",
            {
              list: [
                "uf_lang – remembers the language you chose. Kept for one year.",
                "Login cookies (sb-…) – keep you signed in to your account. Removed when you log out.",
                "uf-theme (localStorage) – remembers whether you chose a light or dark look. Stays in your browser.",
                "The shopping cart is stored in your browser (localStorage), not as a cookie, and is not sent to us until you order.",
                "Stripe sets its own cookies on its payment page to prevent fraud.",
              ],
            },
            "We don't use cookies for advertising or tracking.",
          ],
        },
      ],
    };
  }
  return {
    title: "Integritet & cookies",
    intro: "Vilka personuppgifter UF-Torget behandlar, varför, och vilka rättigheter du har.",
    updated: "Senast uppdaterad 7 december 2026",
    sections: [
      {
        id: "ansvarig",
        title: "Vem som är ansvarig",
        blocks: [
          `${v.who} är personuppgiftsansvarig för behandlingen på UF-Torget. Kontakta oss på ${v.contact}.`,
          "När du handlar får UF-företaget dina beställningsuppgifter och ansvarar för hur det använder dem, till exempel för leverans och kundservice.",
        ],
      },
      {
        id: "uppgifter",
        title: "Vilka uppgifter",
        blocks: [
          {
            list: [
              "När du handlar: namn, e-post, telefonnummer (om du anger det), leveransadress vid frakt, ditt meddelande till säljaren och vad du har köpt. Kortuppgifter hanteras av Stripe och når aldrig UF-Torget.",
              "När du skriver till ett UF-företag: namn, e-post och meddelandet.",
              "Kundkonton: e-post, lösenord (lagras krypterat), det namn, telefonnummer och den adress du väljer att spara till kassan samt beställningarna du gör när du är inloggad.",
              "UF-företagens konton: e-post, lösenord (lagras krypterat), uppgifter om företaget och teamet som visas i butiken (namn, roll och bild om ni lägger upp en), Swish-nummer samt uppgifter om betalningar och avgifter.",
              "När du beställer eller skickar ett meddelande sparar vi en omräknad (hashad) form av din IP-adress en kort stund, normalt tio minuter, för att stoppa missbruk. Själva IP-adressen sparas inte.",
              "Besöksstatistik: vi räknar besök och produktklick per butik och dag. Statistiken innehåller inga personuppgifter och använder inga cookies.",
            ],
          },
        ],
      },
      {
        id: "syften",
        title: "Varför, och med vilken rätt",
        blocks: [
          {
            list: [
              "Genomföra köp och skicka beställningen till UF-företaget – avtal.",
              "Driva kundkonton (orderhistorik, sparade uppgifter) och UF-företagens konton och butiker – avtal.",
              "Ta betalt för och bokföra registreringsavgiften och Plus – avtal och rättslig förpliktelse (bokföringslagen).",
              "Skydda tjänsten mot fusk och missbruk, till exempel genom att begränsa antalet beställningar från samma uppkoppling – berättigat intresse.",
            ],
          },
        ],
      },
      {
        id: "mottagare",
        title: "Vilka som får uppgifterna",
        blocks: [
          {
            list: [
              "UF-företaget som du handlar av eller skriver till.",
              "Leverantörer som hjälper oss att driva tjänsten och bara får behandla uppgifterna enligt våra instruktioner: Supabase (databas och inloggning), Netlify (drift av webbplatsen) och vår e-postleverantör.",
              "Stripe hanterar kort- och Klarnabetalningar och är självständigt ansvarigt för de uppgifter som behövs för betalningen, liksom Klarna när du betalar med Klarna.",
            ],
          },
          "Vissa leverantörer kan behandla uppgifter utanför EU/EES, till exempel i USA. Överföringen sker då med stöd av EU-kommissionens standardavtalsklausuler eller EU–US Data Privacy Framework.",
        ],
      },
      {
        id: "lagring",
        title: "Hur länge",
        blocks: [
          "Vi sparar inte uppgifter längre än vi behöver. Beställningar sparas så länge de behövs för köpet, för reklamationer (upp till tre år) och för bokföring. Meddelanden till UF-företag sparas så länge UF-företagets konto finns. Konton och butiker sparas tills kontot avslutas – ett kundkonto kan du ta bort själv under Inställningar. Underlag för betalningar till UF-Torget sparas i sju år enligt bokföringslagen.",
        ],
      },
      {
        id: "rattigheter",
        title: "Dina rättigheter",
        blocks: [
          `Du har rätt att få veta vilka uppgifter vi har om dig, att få felaktiga uppgifter rättade, att få uppgifter raderade, att begära begränsning, att invända mot behandling som grundar sig på berättigat intresse och att få ut dina uppgifter (dataportabilitet). Med ett kundkonto kan du själv ladda ner dina uppgifter och ta bort kontot under Inställningar; för allt annat, skriv till ${v.email}.`,
          "Du kan klaga hos Integritetsskyddsmyndigheten (imy.se).",
        ],
      },
      {
        id: "cookies",
        title: "Cookies",
        blocks: [
          "UF-Torget använder bara cookies och lagring som behövs för att tjänsten ska fungera. Därför frågar vi inte om samtycke.",
          {
            list: [
              "uf_lang – kommer ihåg vilket språk du har valt. Sparas i ett år.",
              "Inloggningscookies (sb-…) – håller dig inloggad på ditt konto. Tas bort när du loggar ut.",
              "uf-theme (localStorage) – kommer ihåg om du har valt ljust eller mörkt utseende. Stannar i din webbläsare.",
              "Varukorgen sparas i din webbläsare (localStorage), inte som cookie, och skickas inte till oss förrän du beställer.",
              "Stripe sätter egna cookies på sin betalsida för att förhindra bedrägerier.",
            ],
          },
          "Vi använder inga cookies för reklam eller spårning.",
        ],
      },
    ],
  };
}

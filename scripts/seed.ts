/**
 * Seeds a Supabase project with the six demo UF companies – the same data the
 * app shows in demo mode (src/lib/demo-data.ts).
 *
 *   npm run seed
 *
 * Requires (in .env.local or the environment):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) – bypasses RLS, never expose it
 * Optional:
 *   SEED_OWNER_PASSWORD     password for the six owner accounts (default UfTorget2026!)
 *   SEED_STRIPE_ACCOUNT_ID  a connected test account (acct_…) attached to EcoWrap UF,
 *                           so a real Stripe test-mode checkout works end-to-end
 *
 * Payment setup:
 *   Stripe only (3): ReBag Stockholm UF, KaffeKultur UF, Kodkraft UF
 *   Swish only  (2): Cykelfixarna UF, Festfabriken UF (placeholder 123-nummer)
 *   Both        (1): EcoWrap UF
 *
 * Safe to re-run: companies, products and messages are upserted by fixed ids;
 * team members and the sample orders are replaced.
 */
import { existsSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

import { SEED_COMPANIES, SEED_MESSAGES, SEED_ORDERS, type SeedCompany } from "../src/lib/demo-data";
import type { Database } from "../src/lib/supabase/database.types";
import { buildSeedRows } from "./seed-rows";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_OWNER_PASSWORD || "UfTorget2026!";
const realStripeAccount = process.env.SEED_STRIPE_ACCOUNT_ID?.trim() || null;

if (!url || !secretKey) {
  console.error(
    "✖ NEXT_PUBLIC_SUPABASE_URL och SUPABASE_SECRET_KEY (eller SUPABASE_SERVICE_ROLE_KEY) måste vara satta, t.ex. i .env.local.",
  );
  process.exit(1);
}
if (realStripeAccount && !/^acct_[A-Za-z0-9]+$/.test(realStripeAccount)) {
  console.error("✖ SEED_STRIPE_ACCOUNT_ID ska se ut som acct_1AbC…");
  process.exit(1);
}

const supabase = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function fail(step: string, error: { message: string } | null): asserts error is null {
  if (error) {
    console.error(`✖ ${step}: ${error.message}`);
    process.exit(1);
  }
}

/** Creates the owner's login (or resets its password if it already exists). */
async function ensureOwner(company: SeedCompany): Promise<string> {
  const { email, name } = company.owner;
  const created = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (created.data.user) return created.data.user.id;

  // Already registered → look it up and make sure the documented password works.
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    fail(`Kunde inte lista användare (${email})`, error);
    const existing = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (existing) {
      const updated = await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
      fail(`Kunde inte uppdatera ${email}`, updated.error);
      return existing.id;
    }
    if (data.users.length < 200) break;
  }
  console.error(`✖ Kunde inte skapa ${email}: ${created.error?.message ?? "okänt fel"}`);
  process.exit(1);
}

async function main() {
  console.log(`Seedar ${SEED_COMPANIES.length} UF-företag till ${new URL(url!).host} …\n`);

  const ownerIds: Record<string, string> = {};
  for (const company of SEED_COMPANIES) ownerIds[company.id] = await ensureOwner(company);
  console.log(`  ✓ ${SEED_COMPANIES.length} ägarkonton`);

  const rows = buildSeedRows({ ownerIds, realStripeAccount });
  const companyIds = rows.companies.map((c) => c.id!);

  fail("Företag", (await supabase.from("uf_companies").upsert(rows.companies, { onConflict: "id" })).error);
  console.log(`  ✓ ${rows.companies.length} UF-företag`);

  fail("Produkter", (await supabase.from("products").upsert(rows.products, { onConflict: "id" })).error);
  console.log(`  ✓ ${rows.products.length} produkter & tjänster`);

  fail("Rensa team", (await supabase.from("team_members").delete().in("company_id", companyIds)).error);
  fail("Team", (await supabase.from("team_members").insert(rows.team)).error);
  console.log(`  ✓ ${rows.team.length} teammedlemmar`);

  // Replaced, not upserted: the status guard rejects "backwards" changes such as paid → pending_swish.
  const orderIds = rows.orders.map((o) => o.id!);
  fail("Rensa exempelordrar", (await supabase.from("orders").delete().in("id", orderIds)).error);
  fail("Ordrar", (await supabase.from("orders").insert(rows.orders)).error);
  fail("Orderrader", (await supabase.from("order_items").insert(rows.orderItems)).error);
  console.log(`  ✓ ${SEED_ORDERS.length} exempelordrar (Stripe + Swish)`);

  fail("Meddelanden", (await supabase.from("messages").upsert(rows.messages, { onConflict: "id" })).error);
  console.log(`  ✓ ${SEED_MESSAGES.length} meddelanden`);

  fail("Abonnemang", (await supabase.from("company_billing").upsert(rows.billing, { onConflict: "company_id" })).error);
  fail("Kvitton", (await supabase.from("platform_payments").upsert(rows.payments, { onConflict: "stripe_reference" })).error);
  console.log(`  ✓ ${rows.billing.length} Plus-abonnemang (demo) och ${rows.payments.length} kvitton`);

  fail(
    "Statistik",
    (await supabase.from("storefront_daily_stats").upsert(rows.storefrontStats, { onConflict: "company_id,day" })).error,
  );
  fail(
    "Produktstatistik",
    (await supabase.from("product_daily_stats").upsert(rows.productStats, { onConflict: "product_id,day" })).error,
  );
  console.log(`  ✓ ${rows.storefrontStats.length} dagar med besöksstatistik\n`);

  console.table(
    SEED_COMPANIES.map((company, index) => {
      const stripe = rows.companies[index].stripe_account_id;
      return {
        Företag: company.name,
        Nivå: company.plan === "plus" ? "Plus" : "Bas",
        Betalning: [
          stripe && (stripe === realStripeAccount ? "Stripe (riktigt testkonto)" : "Stripe (demokonto)"),
          company.payments.swish && `Swish ${company.payments.swish.number}`,
        ]
          .filter(Boolean)
          .join(" + "),
        Inloggning: company.owner.email,
      };
    }),
  );
  console.log(`\nLösenord för alla ägarkonton: ${password}`);
  if (!realStripeAccount) {
    console.log(
      "Tips: Stripe-företagen har demokonton (acct_demo_…). Med riktiga Stripe-nycklar – sätt SEED_STRIPE_ACCOUNT_ID\n" +
        'eller logga in som ägare och klicka på "Koppla Stripe-konto" under Betalningar.',
    );
  }
}

main().catch((error: unknown) => {
  console.error("✖ Seedningen misslyckades:", error);
  process.exit(1);
});

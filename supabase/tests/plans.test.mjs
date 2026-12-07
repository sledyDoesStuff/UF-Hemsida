/**
 * Tests 004_plans_and_billing.sql against a real Postgres (PGlite):
 * listing fee before publishing, visible-product limits per plan, Plus
 * upgrades/downgrades, receipts and storefront statistics.
 *
 * Run: npm run test:db
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { asRole, createTestDb } from "./setup.mjs";

const db = await createTestDb(join(dirname(fileURLToPath(import.meta.url)), "..", "migrations"));

let passes = 0;
let failures = 0;
const ok = (condition, message) => {
  if (condition) passes++;
  else failures++;
  console.log(condition ? "  ✓" : "  ✗", message);
};
async function expectError(fn, pattern, message) {
  try {
    await fn();
    ok(false, `${message} (no error thrown)`);
  } catch (error) {
    const text = String(error?.message ?? error);
    ok(pattern.test(text), pattern.test(text) ? `${message} → ${text.slice(0, 90)}` : `${message} → unexpected: ${text}`);
  }
}
const q = async (sql, params = []) => (await db.query(sql, params)).rows;

const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const OTHER_COMPANY = "b0000000-0000-4000-8000-00000000000b";

await db.exec(`
  insert into auth.users values ('${OWNER}', 'owner@example.com'), ('${OTHER}', 'other@example.com');
  insert into public.uf_companies (id, owner_id, slug, name, category, region, city, school, is_published, listing_fee_paid_at)
    values ('${OTHER_COMPANY}', '${OTHER}', 'annat-uf', 'Annat UF', 'event', 'skane', 'Lund', 'Skola', true, now());
`);

console.log("Listing fee before publishing");
let companyId;
await asRole(db, "authenticated", OWNER, async () => {
  await expectError(
    () =>
      q(`insert into public.uf_companies (slug, name, category, region, city, school, is_published)
         values ('nytt-uf', 'Nytt UF', 'mat-dryck', 'skane', 'Malmö', 'Skola', true)`),
    /published_requires_listing_fee/,
    "a new company cannot be published before the fee is paid",
  );
  const [row] = await q(
    `insert into public.uf_companies (slug, name, category, region, city, school, plan, listing_fee_paid_at)
     values ('nytt-uf', 'Nytt UF', 'mat-dryck', 'skane', 'Malmö', 'Skola', 'plus', now())
     returning id`,
  );
  companyId = row.id;
  // listing_fee_paid_at is private (003) – the owner reads the full row through get_own_company().
  const [own] = await q(`select id, plan, listing_fee_paid_at, is_published from public.get_own_company()`);
  ok(
    own.id === companyId && own.plan === "bas" && own.listing_fee_paid_at === null && !own.is_published,
    "owner cannot give themselves Plus or a paid fee",
  );
  await expectError(
    () => q(`select listing_fee_paid_at from public.uf_companies where id = $1`, [companyId]),
    /permission denied/,
    "listing_fee_paid_at is not readable through the API",
  );
  await expectError(
    () => q(`update public.uf_companies set is_published = true where id = $1`, [companyId]),
    /published_requires_listing_fee/,
    "publishing an unpaid draft is rejected",
  );
  await expectError(
    () => q(`select public.record_listing_fee($1, 149, 'cs_fake', null)`, [companyId]),
    /permission denied/,
    "owners cannot mark their own fee as paid",
  );
});

const [first] = await q(`select public.record_listing_fee($1, 149, 'cs_test_listing', 'https://example.com/r') as fresh`, [companyId]);
const [again] = await q(`select public.record_listing_fee($1, 149, 'cs_test_listing', null) as fresh`, [companyId]);
const [published] = await q(`select is_published, listing_fee_paid_at from public.uf_companies where id = $1`, [companyId]);
const [{ n: receipts }] = await q(`select count(*)::int n from public.platform_payments where company_id = $1`, [companyId]);
ok(first.fresh === true && published.is_published && published.listing_fee_paid_at, "paid fee publishes the shop");
ok(again.fresh === false && receipts === 1, "repeated webhook/return for the same session is a no-op");

console.log("\nVisible products on Bas");
const insertProduct = (name, active) =>
  q(`insert into public.products (company_id, name, price_sek, is_active) values ($1, $2, 100, $3) returning id`, [
    companyId,
    name,
    active,
  ]);
let hiddenId;
await asRole(db, "authenticated", OWNER, async () => {
  for (const name of ["Limpa", "Bullar", "Kakor"]) await insertProduct(name, true);
  ok(true, "Bas shows 3 products");
  await expectError(() => insertProduct("Tårta", true), /Bas visar högst 3/, "a 4th visible product is rejected");
  [{ id: hiddenId }] = await insertProduct("Tårta", false);
  ok(Boolean(hiddenId), "a 4th product can be saved hidden");
  await expectError(
    () => q(`update public.products set is_active = true where id = $1`, [hiddenId]),
    /uppgradera till Plus/,
    "showing it is rejected while 3 are visible",
  );
  await q(`update public.products set is_active = false where company_id = $1 and name = 'Kakor'`, [companyId]);
  const shown = await q(`update public.products set is_active = true where id = $1 returning id`, [hiddenId]);
  ok(shown.length === 1, "after hiding another, it can be shown");
  const renamed = await q(`update public.products set name = 'Tårta deluxe', is_active = true where id = $1 returning id`, [hiddenId]);
  ok(renamed.length === 1, "editing a visible product at the limit still works");
  const [afterEdit] = await q(`update public.uf_companies set plan = 'plus' where id = $1 returning plan`, [companyId]);
  ok(afterEdit.plan === "bas", "owner cannot switch to Plus by editing the company");
  await expectError(
    () => q(`select public.apply_company_plan($1, 'plus')`, [companyId]),
    /permission denied/,
    "owners cannot call apply_company_plan()",
  );
});

console.log("\nPlus");
await q(`select public.apply_company_plan($1, 'plus')`, [companyId]);
await asRole(db, "authenticated", OWNER, async () => {
  await q(`update public.products set is_active = true where company_id = $1`, [companyId]);
  for (let i = 1; i <= 6; i++) await insertProduct(`Plusvara ${i}`, true);
  const [{ n }] = await q(`select count(*)::int n from public.products where company_id = $1 and is_active`, [companyId]);
  ok(n === 10, "Plus shows more than 3 products");
  await q(
    `insert into public.products (company_id, name, price_sek, is_active)
     select $1, 'Extra ' || g, 50, false from generate_series(1, 40) g`,
    [companyId],
  );
  await expectError(() => insertProduct("Nummer 51", false), /högst 50/, "at most 50 products in total");
});

console.log("\nBack to Bas");
await q(`select public.apply_company_plan($1, 'bas')`, [companyId]);
const visible = await q(
  `select name from public.products where company_id = $1 and is_active order by sort_order, created_at`,
  [companyId],
);
ok(visible.length === 3, `downgrade keeps 3 visible (${visible.map((r) => r.name).join(", ")})`);
const [{ n: kept }] = await q(`select count(*)::int n from public.products where company_id = $1`, [companyId]);
ok(kept === 50, "downgrade keeps all products, only hides them");

console.log("\nStatistics");
const [product] = await q(`select id from public.products where company_id = $1 and is_active limit 1`, [companyId]);
const [hidden] = await q(`select id from public.products where company_id = $1 and not is_active limit 1`, [companyId]);
await asRole(db, "anon", null, async () => {
  await q(`select public.record_storefront_view($1)`, [companyId]);
  await q(`select public.record_storefront_view($1)`, [companyId]);
  await q(`select public.record_storefront_view($1, $2)`, [companyId, product.id]);
  await q(`select public.record_storefront_view($1, $2)`, [companyId, hidden.id]);
  await q(`select public.record_storefront_view($1, $2)`, [OTHER_COMPANY, product.id]);
  const rows = await q(`select * from public.storefront_daily_stats`);
  ok(rows.length === 0, "anon cannot read statistics");
  await expectError(
    () => q(`insert into public.storefront_daily_stats (company_id, day, views) values ($1, current_date, 999)`, [companyId]),
    /row-level security/,
    "anon cannot write statistics directly",
  );
});
await asRole(db, "authenticated", OWNER, async () => {
  const [day] = await q(`select views, product_clicks from public.storefront_daily_stats where company_id = $1`, [companyId]);
  const clicks = await q(`select product_id, clicks from public.product_daily_stats where company_id = $1`, [companyId]);
  ok(day?.views === 2 && day?.product_clicks === 1, "owner sees 2 views and 1 product click");
  ok(clicks.length === 1 && clicks[0].product_id === product.id, "hidden products and other shops' ids are not counted");
});
await asRole(db, "authenticated", OTHER, async () => {
  const rows = await q(`select * from public.storefront_daily_stats where company_id = $1`, [companyId]);
  ok(rows.length === 0, "other owners cannot read someone else's statistics");
});

console.log("\nBilling rows");
await q(
  `insert into public.company_billing (company_id, stripe_customer_id, stripe_subscription_id, subscription_status)
   values ($1, 'cus_test', 'sub_test', 'active')`,
  [companyId],
);
await asRole(db, "authenticated", OWNER, async () => {
  const [billing] = await q(`select subscription_status from public.company_billing where company_id = $1`, [companyId]);
  ok(billing?.subscription_status === "active", "owner reads their subscription");
  const updated = await q(`update public.company_billing set subscription_status = 'active', cancel_at_period_end = false where company_id = $1 returning 1`, [companyId]);
  ok(updated.length === 0, "owner cannot change their subscription row");
  await expectError(
    () => q(`insert into public.platform_payments (company_id, kind, amount_sek, description, stripe_reference) values ($1, 'plus', 1, 'x', 'in_fake')`, [companyId]),
    /row-level security/,
    "owner cannot add receipts",
  );
});
await asRole(db, "authenticated", OTHER, async () => {
  const [{ n: billingRows }] = await q(`select count(*)::int n from public.company_billing`);
  const [{ n: paymentRows }] = await q(`select count(*)::int n from public.platform_payments`);
  ok(billingRows === 0 && paymentRows === 0, "other owners see no billing data");
});

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);

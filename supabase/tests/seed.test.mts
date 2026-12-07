/**
 * Inserts exactly the rows `npm run seed` writes (scripts/seed-rows.ts) into a
 * real Postgres with all migrations applied – the same way the seed script
 * does it with the service role – and checks that both checkout flows work on
 * the seeded data and that the seed can be re-run.
 *
 * Run: npm run test:db
 */
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSeedRows, type SeedRows } from "../../scripts/seed-rows";
import { PUBLIC_COMPANY_COLUMNS } from "../../src/lib/data/mappers";
import { SEED_COMPANIES, SEED_ORDERS } from "../../src/lib/demo-data";
import { asRole, createTestDb } from "./setup.mjs";

const db = await createTestDb(join(dirname(fileURLToPath(import.meta.url)), "..", "migrations"));

let passes = 0;
let failures = 0;
function ok(condition: unknown, message: string) {
  if (condition) passes++;
  else failures++;
  console.log(condition ? "  ✓" : "  ✗", message);
}
async function expectError(fn: () => Promise<unknown>, pattern: RegExp, message: string) {
  try {
    await fn();
    ok(false, `${message} (no error thrown)`);
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    ok(pattern.test(text), pattern.test(text) ? `${message} → ${text.slice(0, 80)}` : `${message} → unexpected: ${text}`);
  }
}

type Row = Record<string, unknown>;
async function q<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await db.query<T>(sql, params)).rows;
}

/** Multi-row insert, optionally as an upsert like PostgREST's `upsert(rows, { onConflict })`. */
async function insert(table: string, rows: object[], onConflict?: string) {
  if (!rows.length) return;
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const params: unknown[] = [];
  const values = rows.map(
    (row) =>
      `(${columns
        .map((column) => {
          params.push((row as Row)[column] ?? null);
          return `$${params.length}`;
        })
        .join(", ")})`,
  );
  let sql = `insert into public.${table} (${columns.join(", ")}) values ${values.join(", ")}`;
  if (onConflict) {
    const keys = onConflict.split(",").map((c) => c.trim());
    const updates = columns.filter((c) => !keys.includes(c)).map((c) => `${c} = excluded.${c}`);
    sql += ` on conflict (${onConflict}) do update set ${updates.join(", ")}`;
  }
  await db.query(sql, params);
}

/** Mirrors the write order of scripts/seed.ts. */
async function seed(rows: SeedRows) {
  await insert("uf_companies", rows.companies, "id");
  await insert("products", rows.products, "id");
  await db.query(`delete from public.team_members where company_id = any($1::uuid[])`, [rows.companies.map((c) => c.id)]);
  await insert("team_members", rows.team);
  await db.query(`delete from public.orders where id = any($1::uuid[])`, [rows.orders.map((o) => o.id)]);
  await insert("orders", rows.orders);
  await insert("order_items", rows.orderItems);
  await insert("messages", rows.messages, "id");
  await insert("company_billing", rows.billing, "company_id");
  await insert("platform_payments", rows.payments, "stripe_reference");
  await insert("storefront_daily_stats", rows.storefrontStats, "company_id, day");
  await insert("product_daily_stats", rows.productStats, "product_id, day");
}

const ownerIds = Object.fromEntries(SEED_COMPANIES.map((c) => [c.id, randomUUID()]));
for (const company of SEED_COMPANIES) {
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [ownerIds[company.id], company.owner.email]);
}

console.log("Seed rows vs. migrations");
await seed(buildSeedRows({ ownerIds }));
ok(true, "all seed rows satisfy the table constraints");

const [mix] = await q<{ stripe_only: number; swish_only: number; both: number }>(`
  select count(*) filter (where stripe_charges_enabled and not swish_enabled)::int as stripe_only,
         count(*) filter (where swish_enabled and not stripe_charges_enabled)::int as swish_only,
         count(*) filter (where swish_enabled and stripe_charges_enabled)::int as both
  from public.uf_companies`);
ok(
  mix.stripe_only === 3 && mix.swish_only === 2 && mix.both === 1,
  `payment mix: 3 Stripe, 2 Swish, 1 both (got ${mix.stripe_only}/${mix.swish_only}/${mix.both})`,
);
const [plans] = await q<{ plus: number; bas_over_limit: number }>(`
  select count(*) filter (where plan = 'plus')::int as plus,
         (select count(*)::int from public.uf_companies c
          where (select count(*) from public.products p where p.company_id = c.id and p.is_active)
                > public.plan_visible_product_limit(c.plan)) as bas_over_limit
  from public.uf_companies`);
ok(plans.plus === 2 && plans.bas_over_limit === 0, `2 Plus companies, nobody shows more than their plan allows`);
const [{ n: unpaid }] = await q<{ n: number }>(
  `select count(*)::int n from public.uf_companies where is_published and listing_fee_paid_at is null`,
);
ok(unpaid === 0, "every published company has paid the registration fee");
const [{ n: statDays }] = await q<{ n: number }>(`select count(*)::int n from public.storefront_daily_stats`);
ok(statDays > 100, `seeded statistics (${statDays} shop-days)`);
const [{ n: orderCount }] = await q<{ n: number }>(`select count(*)::int n from public.orders`);
ok(orderCount === SEED_ORDERS.length, `${SEED_ORDERS.length} sample orders`);
const [{ n: badTotals }] = await q<{ n: number }>(`
  select count(*)::int n from public.orders o
  where o.subtotal_sek <> (select sum(unit_price_sek * quantity) from public.order_items i where i.order_id = o.id)`);
ok(badTotals === 0, "order subtotals match their order lines");

const swishOnly = SEED_COMPANIES.find((c) => c.payments.swish && !c.payments.stripe)!;
const stripeOnly = SEED_COMPANIES.find((c) => c.payments.stripe && !c.payments.swish)!;
const buyable = (company: (typeof SEED_COMPANIES)[number]) =>
  company.products.find((p) => p.stock === null || p.stock > 0)!;
const customer = JSON.stringify({ name: "Test Köpare", email: "test@example.com", delivery_method: "pickup" });
const seededRefs = new Set(SEED_ORDERS.map((o) => o.swishReference).filter(Boolean));

console.log("\nCheckout on seeded companies (anon)");
await asRole(db, "anon", null, async () => {
  const [{ n }] = await q<{ n: number }>(`select count(*)::int n from public.uf_companies`);
  ok(n === SEED_COMPANIES.length, "all seeded companies are public");
  const storefronts = await q(`select ${PUBLIC_COMPANY_COLUMNS} from public.uf_companies`);
  ok(storefronts.length === SEED_COMPANIES.length, "anon can read every column the app selects (PUBLIC_COMPANY_COLUMNS)");

  const [{ r: swish }] = await q<{ r: { status: string; swish_reference: string } }>(
    `select public.place_order($1, 'swish', $2::jsonb, $3::jsonb) as r`,
    [swishOnly.id, JSON.stringify([{ product_id: buyable(swishOnly).id, quantity: 1 }]), customer],
  );
  ok(
    swish.status === "pending_swish" && !seededRefs.has(swish.swish_reference),
    `Swish order at ${swishOnly.name} → ${swish.swish_reference}`,
  );

  const [{ r: card }] = await q<{ r: { status: string } }>(
    `select public.place_order($1, 'stripe', $2::jsonb, $3::jsonb) as r`,
    [stripeOnly.id, JSON.stringify([{ product_id: buyable(stripeOnly).id, quantity: 1 }]), customer],
  );
  ok(card.status === "pending", `card order at ${stripeOnly.name} waits for Stripe`);

  await expectError(
    () =>
      q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`, [
        stripeOnly.id,
        JSON.stringify([{ product_id: buyable(stripeOnly).id, quantity: 1 }]),
        customer,
      ]),
    /Swish är inte aktiverat/,
    "Swish rejected for a Stripe-only company",
  );
});

const waiting = SEED_ORDERS.find((o) => o.status === "pending_swish")!;
console.log("\nOwner confirms a seeded Swish payment");
await asRole(db, "authenticated", ownerIds[waiting.companyId], async () => {
  const rows = await q(`update public.orders set status = 'paid' where id = $1 and status = 'pending_swish' returning id`, [
    waiting.id,
  ]);
  ok(rows.length === 1, `"Bekräfta mottagen Swish" on ${waiting.swishReference}`);
});

console.log("\nRe-running the seed");
await seed(buildSeedRows({ ownerIds }));
const [reset] = await q<{ status: string }>(`select status from public.orders where id = $1`, [waiting.id]);
ok(reset.status === "pending_swish", "re-seeding restores the sample orders");
const [{ n: teamCount }] = await q<{ n: number }>(`select count(*)::int n from public.team_members`);
ok(
  teamCount === SEED_COMPANIES.reduce((sum, c) => sum + c.team.length, 0),
  "team members are replaced, not duplicated",
);

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);

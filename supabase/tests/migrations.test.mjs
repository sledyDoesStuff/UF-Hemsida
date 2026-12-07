import { createTestDb } from "./setup.mjs";

process.on("unhandledRejection", (e) => {
  console.error("\nUnexpected error:", e?.message ?? e, e?.where ? `\n  at ${e.where}` : "");
  process.exit(1);
});

// Verifies supabase/migrations against a real Postgres (PGlite, WASM) with
// minimal stubs for Supabase's auth/storage schemas and API roles.
// Run: npm run test:db
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const MIG = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let failures = 0, passes = 0;
const ok = (cond, msg) => { if (cond) { passes++; console.log("  ✓", msg); } else { failures++; console.log("  ✗", msg); } };
async function expectError(fn, re, msg) {
  try { await fn(); failures++; console.log("  ✗", msg, "(no error thrown)"); }
  catch (e) { const m = String(e.message); if (re.test(m)) { passes++; console.log("  ✓", msg, "→", m.slice(0, 90)); } else { failures++; console.log("  ✗", msg, "→ unexpected:", m); } }
}

const db = await createTestDb(MIG, { log: (message) => console.log(message) });
ok(true, "all migrations applied without errors");

const OWNER_A = "aaaaaaaa-0000-4000-8000-000000000001";
const OWNER_B = "bbbbbbbb-0000-4000-8000-000000000002";
const BUYER   = "cccccccc-0000-4000-8000-000000000003";
const COMPANY_A = "a0000000-0000-4000-8000-00000000000a"; // Swish only
const COMPANY_B = "b0000000-0000-4000-8000-00000000000b"; // Stripe only
const COMPANY_D = "d0000000-0000-4000-8000-00000000000d"; // draft (unpublished)
const P_A1 = "a1000000-0000-4000-8000-0000000000a1"; // stock 5, 149 kr
const P_A2 = "a2000000-0000-4000-8000-0000000000a2"; // service, unlimited, 300 kr
const P_B1 = "b1000000-0000-4000-8000-0000000000b1"; // stock 2, 99 kr

// Seed as postgres (privileged, like the seed script with service role)
await db.exec(`
  insert into auth.users values ('${OWNER_A}','a@example.com'),('${OWNER_B}','b@example.com'),('${BUYER}','buyer@example.com');
  insert into public.uf_companies (id, owner_id, slug, name, category, region, city, school, is_published, listing_fee_paid_at, swish_enabled, swish_number, swish_recipient_name, shipping_fee_sek)
    values ('${COMPANY_A}','${OWNER_A}','ljus-uf','Ljus UF','design-hantverk','skane','Malmö','Skola',true,now(),true,'123 456 78 90','Ljus UF / Kassör Anna', 49);
  insert into public.uf_companies (id, owner_id, slug, name, category, region, city, school, is_published, listing_fee_paid_at, stripe_account_id, stripe_charges_enabled)
    values ('${COMPANY_B}','${OWNER_B}','kaffe-uf','Kaffe UF','mat-dryck','uppsala','Uppsala','Skola',true,now(),'acct_demo_b',true);
  insert into public.uf_companies (id, slug, name, category, region, city, school, is_published)
    values ('${COMPANY_D}','draft-uf','Draft UF','event','halland','Halmstad','Skola',false);
  insert into public.products (id, company_id, name, type, price_sek, stock) values
    ('${P_A1}','${COMPANY_A}','Doftljus','product',149,5),
    ('${P_A2}','${COMPANY_A}','Ljusworkshop','service',300,null),
    ('${P_B1}','${COMPANY_B}','Kaffe 250 g','product',99,2);
`);

async function as(role, sub, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claims', '', false); select set_config('request.jwt.claim.sub', '', false);`);
  const claims = JSON.stringify(sub ? { sub, role } : { role });
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims]);
  await db.exec(`set role ${role}`);
  try { return await fn(); } finally { await db.exec("reset role"); }
}
const q = async (sql, params) => (await db.query(sql, params)).rows;
const customer = (extra = {}) => JSON.stringify({ name: "Kim Köpare", email: "Kim@Example.com", delivery_method: "shipping", address: "Storgatan 1", postal_code: "211 22", city: "Malmö", ...extra });

console.log("\nPublic visibility (anon)");
await as("anon", null, async () => {
  const companies = await q("select slug from public.uf_companies order by slug");
  ok(companies.map(r => r.slug).join(",") === "kaffe-uf,ljus-uf", "anon sees only published companies");
  const products = await q("select count(*)::int n from public.products");
  ok(products[0].n === 3, "anon sees active products of published companies");
  ok((await q("select count(*)::int n from public.orders"))[0].n === 0, "anon cannot read orders");
});

console.log("\nPrivate company columns (003)");
// What PublicCompany needs plus the payment flags; must match the GRANTs in 003
// and 004 and PUBLIC_COMPANY_COLUMNS in src/lib/data/mappers.ts.
const PUBLIC_COMPANY_COLUMNS = [
  "id", "slug", "name", "tagline", "about", "category", "region", "city", "school",
  "logo_url", "cover_url", "instagram_url", "tiktok_url", "linkedin_url", "website_url", "contact_email",
  "shipping_fee_sek", "is_sustainable", "is_featured", "is_verified", "is_published", "school_year",
  "stripe_charges_enabled", "swish_enabled", "plan", "announcement",
];
const PRIVATE_COMPANY_COLUMNS = ["swish_number", "swish_recipient_name", "stripe_account_id", "owner_id", "listing_fee_paid_at"];
for (const role of ["anon", "authenticated"]) {
  const readable = (await q(`select a.attname from pg_attribute a
    where a.attrelid = 'public.uf_companies'::regclass and a.attnum > 0 and not a.attisdropped
      and has_column_privilege($1, a.attrelid, a.attnum, 'SELECT')`, [role])).map(r => r.attname).sort();
  ok(readable.join() === [...PUBLIC_COMPANY_COLUMNS].sort().join(), `${role} may SELECT exactly the public columns (${readable.length})`);
}
await as("anon", null, async () => {
  for (const column of PRIVATE_COMPANY_COLUMNS) {
    await expectError(() => q(`select ${column} from public.uf_companies`), /permission denied/, `anon cannot select ${column}`);
  }
  await expectError(() => q(`select * from public.uf_companies`), /permission denied/, "anon cannot select *");
  await expectError(() => q(`select slug from public.uf_companies where swish_number like '123%'`), /permission denied/, "anon cannot filter on swish_number");
  const rows = await q(`select ${PUBLIC_COMPANY_COLUMNS.join(", ")} from public.uf_companies order by slug`);
  const [kaffe, ljus] = rows;
  ok(rows.length === 2 && Object.keys(ljus).length === PUBLIC_COMPANY_COLUMNS.length, "anon reads every public column of published companies");
  ok(ljus.swish_enabled && !ljus.stripe_charges_enabled && kaffe.stripe_charges_enabled && !kaffe.swish_enabled, "payment flags are public (acceptsSwish / acceptsStripe)");
  const catalogue = await q(`select p.name, c.slug, c.swish_enabled from public.products p join public.uf_companies c on c.id = p.company_id`);
  ok(catalogue.length === 3, "products join the public company columns (catalogue)");
  await expectError(() => q(`select * from public.get_own_company()`), /permission denied/, "anon cannot call get_own_company()");
});
await as("authenticated", OWNER_A, async () => {
  await expectError(() => q(`select swish_number from public.uf_companies where id = $1`, [COMPANY_A]), /permission denied/, "owner cannot select swish_number from the table either");
  const own = await q(`select * from public.get_own_company()`);
  ok(own.length === 1 && own[0].id === COMPANY_A && own[0].owner_id === OWNER_A
    && own[0].swish_number === "123 456 78 90" && own[0].swish_recipient_name === "Ljus UF / Kassör Anna",
    "get_own_company() returns the owner's full row");
  const saved = await q(`update public.uf_companies set swish_number = '070-123 45 67' where id = $1 returning id`, [COMPANY_A]);
  const [{ swish_number }] = await q(`select swish_number from public.get_own_company()`);
  ok(saved.length === 1 && swish_number === "070-123 45 67", "owner still saves Swish settings (Betalningar)");
  await q(`update public.uf_companies set swish_number = '123 456 78 90' where id = $1`, [COMPANY_A]);
  await expectError(() => q(`update public.uf_companies set tagline = tagline where id = $1 returning swish_number`, [COMPANY_A]), /permission denied/, "RETURNING a private column is refused");
});
await as("authenticated", OWNER_B, async () => {
  const own = await q(`select id, stripe_account_id from public.get_own_company()`);
  ok(own.length === 1 && own[0].id === COMPANY_B && own[0].stripe_account_id === "acct_demo_b", "get_own_company() returns only the caller's company");
});
await as("authenticated", BUYER, async () => {
  ok((await q(`select * from public.get_own_company()`)).length === 0, "get_own_company() is empty without a company");
  const insert = `insert into public.uf_companies (slug, name, category, region, city, school) values ('ny-uf', 'Ny UF', 'event', 'skane', 'Lund', 'Skola')`;
  await expectError(() => q(`${insert} returning *`), /permission denied/, "insert … returning * is refused");
  const [created] = await q(`${insert} returning id`);
  const own = await q(`select id, owner_id from public.get_own_company()`);
  ok(own.length === 1 && own[0].id === created.id && own[0].owner_id === BUYER, "new company: insert … returning id, full row via get_own_company()");
  const draft = await q(`select slug, is_published from public.uf_companies where id = $1`, [created.id]);
  ok(draft.length === 1 && draft[0].is_published === false, "owner previews own unpublished draft through the public columns");
  ok((await q(`delete from public.uf_companies where id = $1 returning id`, [created.id])).length === 1, "owner can delete own company");
});
await expectError(() => q(`update public.uf_companies set stripe_account_id = null where id = $1`, [COMPANY_B]),
  /stripe_charges_require_account/, "stripe_charges_enabled requires a Stripe account (flag alone is public)");

console.log("\nSwish checkout via place_order (anon guest)");
let swishOrder;
await as("anon", null, async () => {
  const [{ r }] = await q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb) as r`,
    [COMPANY_A, JSON.stringify([{ product_id: P_A1, quantity: 2 }, { product_id: P_A2, quantity: 1 }, { product_id: P_A1, quantity: 1 }]), customer()]);
  swishOrder = r;
  ok(r.status === "pending_swish", "status is pending_swish");
  ok(/^UF-\d{4}$/.test(r.swish_reference), `swish_reference looks like UF-1234 (${r.swish_reference})`);
  ok(r.total_sek === 149 * 3 + 300 + 49, `total uses DB prices + shipping (${r.total_sek} kr)`);
  await expectError(() => q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`,
    [COMPANY_B, JSON.stringify([{ product_id: P_B1, quantity: 1 }]), customer()]), /Swish är inte aktiverat/, "Swish rejected for Stripe-only company");
  await expectError(() => q(`select public.place_order($1, 'stripe', $2::jsonb, $3::jsonb)`,
    [COMPANY_A, JSON.stringify([{ product_id: P_A1, quantity: 1 }]), customer()]), /Kortbetalning är inte aktiverad/, "Stripe rejected for Swish-only company");
  await expectError(() => q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`,
    [COMPANY_A, JSON.stringify([{ product_id: P_A1, quantity: 3 }]), customer()]), /bara 2 st kvar/, "cannot buy more than remaining stock");
  await expectError(() => q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`,
    [COMPANY_A, JSON.stringify([{ product_id: P_B1, quantity: 1 }]), customer()]), /finns inte längre/, "cannot mix products from another company");
  await expectError(() => q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`,
    [COMPANY_A, JSON.stringify([{ product_id: P_A1, quantity: 1 }]), customer({ address: "" })]), /leveransadress/, "shipping address required for physical delivery");
  await expectError(() => q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb)`,
    [COMPANY_D, JSON.stringify([]), customer()]), /inte publicerat/, "unpublished company rejected");
});
ok((await q(`select stock from public.products where id = $1`, [P_A1]))[0].stock === 2, "stock reserved (5 → 2)");

console.log("\nDirect inserts under RLS");
await as("anon", null, async () => {
  await q(`insert into public.orders (company_id, status, payment_method, swish_reference, buyer_name, buyer_email, subtotal_sek, total_sek)
           values ($1, 'pending_swish', 'swish', 'UF-55555', 'Kim', 'kim@example.com', 100, 100)`, [COMPANY_A]);
  ok(true, "anon may insert a pending_swish order for a Swish company");
  await expectError(() => q(`insert into public.orders (company_id, status, payment_method, swish_reference, buyer_name, buyer_email, subtotal_sek, total_sek)
           values ($1, 'paid', 'swish', 'UF-55556', 'Kim', 'kim@example.com', 100, 100)`, [COMPANY_A]), /row-level security/, "anon cannot insert a paid order");
  await expectError(() => q(`insert into public.orders (company_id, status, payment_method, swish_reference, buyer_name, buyer_email, subtotal_sek, total_sek)
           values ($1, 'pending_swish', 'swish', 'UF-55557', 'Kim', 'kim@example.com', 100, 100)`, [COMPANY_B]), /row-level security/, "anon cannot create Swish order for non-Swish company");
});

console.log("\nBuyer helpers");
await as("anon", null, async () => {
  const [{ r }] = await q(`select public.get_order_public($1) as r`, [swishOrder.order_id]);
  ok(r.company.swish_number === "123 456 78 90" && r.swish_reference === swishOrder.swish_reference && r.items.length === 2, "get_order_public (SECURITY DEFINER) still returns the Swish number for the buyer's Swish order");
  ok(!("buyer_email" in r), "receipt exposes no buyer personal data");
  const [{ s }] = await q(`select public.mark_swish_sent($1) as s`, [swishOrder.order_id]);
  ok(s === true, "mark_swish_sent ('Jag har swishat') succeeds");
});

console.log("\nOwner dashboard (authenticated, RLS)");
await as("authenticated", OWNER_B, async () => {
  ok((await q(`select count(*)::int n from public.orders where company_id = $1`, [COMPANY_A]))[0].n === 0, "owner B cannot see company A's orders");
  await expectError(() => q(`select public.cancel_order($1)`, [swishOrder.order_id]), /behörighet/, "owner B cannot cancel company A's order");
});
await as("authenticated", OWNER_A, async () => {
  const rows = await q(`select id, status, buyer_confirmed_at from public.orders where company_id = $1 order by created_at`, [COMPANY_A]);
  ok(rows.length === 2, "owner A sees both pending Swish orders");
  ok(rows.some(r => r.buyer_confirmed_at !== null), "owner A sees buyer_confirmed_at");
  await expectError(() => q(`update public.orders set total_sek = 1, subtotal_sek = 1, shipping_sek = 0 where id = $1`, [swishOrder.order_id]), /Endast orderstatus/, "owner cannot change order amounts");
  await expectError(() => q(`update public.orders set status = 'cancelled' where id = $1`, [swishOrder.order_id]), /Ogiltig statusändring/, "owner must use cancel_order() to cancel (stock restore)");
  const upd = await q(`update public.orders set status = 'paid' where id = $1 and status = 'pending_swish' returning status, paid_at`, [swishOrder.order_id]);
  ok(upd.length === 1 && upd[0].status === "paid" && upd[0].paid_at, "owner confirms Swish: pending_swish → paid (paid_at set)");
  await expectError(() => q(`update public.orders set status = 'pending_swish' where id = $1`, [swishOrder.order_id]), /Ogiltig statusändring/, "cannot move paid back to pending_swish");
  await expectError(() => q(`select public.cancel_order($1)`, [swishOrder.order_id]), /obetalda/, "cannot cancel a paid order");
  const shipped = await q(`update public.orders set status = 'shipped' where id = $1 returning shipped_at`, [swishOrder.order_id]);
  ok(shipped.length === 1 && shipped[0].shipped_at, "owner marks paid order as shipped");
  // Company protections
  await q(`update public.uf_companies set is_featured = true, stripe_charges_enabled = true, tagline = 'Ny slogan' where id = $1`, [COMPANY_A]);
  const [c] = await q(`select is_featured, stripe_charges_enabled, tagline from public.uf_companies where id = $1`, [COMPANY_A]);
  ok(c.is_featured === false && c.stripe_charges_enabled === false && c.tagline === "Ny slogan", "owner edits profile, platform flags stay protected");
  await expectError(() => q(`update public.uf_companies set swish_enabled = true, swish_number = '12345' where id = $1`, [COMPANY_A]), /swish_number_format/, "invalid Swish number rejected");
  await expectError(() => q(`insert into public.uf_companies (slug, name, category, region, city, school, owner_id) values ('two-uf','Two UF','event','skane','Lund','S',$1)`, [OWNER_A]), /owner_id_key|duplicate/, "one UF company per owner");
});

console.log("\nCancel Swish order restores stock");
let second;
await as("anon", null, async () => {
  const [{ r }] = await q(`select public.place_order($1, 'swish', $2::jsonb, $3::jsonb) as r`,
    [COMPANY_A, JSON.stringify([{ product_id: P_A1, quantity: 2 }]), customer({ delivery_method: "pickup" })]);
  second = r;
  ok(r.total_sek === 298, "pickup order has no shipping fee");
});
ok((await q(`select stock from public.products where id = $1`, [P_A1]))[0].stock === 0, "stock 2 → 0 after second order");
await as("authenticated", OWNER_A, async () => {
  const [{ r }] = await q(`select public.cancel_order($1) as r`, [second.order_id]);
  ok(r.status === "cancelled", "owner cancels unpaid Swish order (Avbryt / Ej betald)");
});
ok((await q(`select stock from public.products where id = $1`, [P_A1]))[0].stock === 2, "stock restored 0 → 2");
ok((await q(`select cancelled_at from public.orders where id = $1`, [second.order_id]))[0].cancelled_at !== null, "cancelled_at set");

console.log("\nStripe flow (anon buyer → webhook as service_role)");
let stripeOrder;
await as("authenticated", BUYER, async () => {
  const [{ r }] = await q(`select public.place_order($1, 'stripe', $2::jsonb, $3::jsonb) as r`,
    [COMPANY_B, JSON.stringify([{ product_id: P_B1, quantity: 2 }]), customer({ delivery_method: "pickup" })]);
  stripeOrder = r;
  ok(r.status === "pending" && r.swish_reference === null, "Stripe order is pending without Swish reference");
  const mine = await q(`select buyer_id from public.orders where id = $1`, [r.order_id]);
  ok(mine.length === 1 && mine[0].buyer_id === BUYER, "logged-in buyer can see own order (buyer_id captured)");
});
await as("authenticated", OWNER_B, async () => {
  await expectError(() => q(`update public.orders set status = 'paid' where id = $1`, [stripeOrder.order_id]), /Ogiltig statusändring/, "owner cannot mark a card order as paid");
  await expectError(() => q(`select public.cancel_order($1)`, [stripeOrder.order_id]), /Kortordrar/, "owner cannot cancel a card order");
});
await as("service_role", null, async () => {
  const [{ r }] = await q(`select public.cancel_order($1) as r`, [stripeOrder.order_id]);
  ok(r.status === "cancelled", "service role cancels expired Stripe order");
});
ok((await q(`select stock from public.products where id = $1`, [P_B1]))[0].stock === 2, "Stripe expiry restores stock");
await as("anon", null, async () => {
  const [{ r }] = await q(`select public.place_order($1, 'stripe', $2::jsonb, $3::jsonb) as r`,
    [COMPANY_B, JSON.stringify([{ product_id: P_B1, quantity: 1 }]), customer({ delivery_method: "pickup" })]);
  stripeOrder = r;
});
await as("service_role", null, async () => {
  const r = await q(`update public.orders set status = 'paid', stripe_payment_intent_id = 'pi_123' where id = $1 and status = 'pending' returning paid_at`, [stripeOrder.order_id]);
  ok(r.length === 1 && r[0].paid_at, "webhook (service role) marks Stripe order paid");
});
await as("anon", null, async () => {
  await expectError(() => q(`select public.cancel_order($1)`, [stripeOrder.order_id]), /permission denied/, "anon cannot call cancel_order");
});

console.log("\nMessages");
await as("anon", null, async () => {
  await q(`insert into public.messages (company_id, sender_name, sender_email, body) values ($1, 'Lisa', 'lisa@example.com', 'Hej! Gör ni presentkort?')`, [COMPANY_A]);
  ok(true, "anon can message a published company");
  ok((await q(`select count(*)::int n from public.messages`))[0].n === 0, "anon cannot read messages");
  await expectError(() => q(`insert into public.messages (company_id, sender_name, sender_email, body) values ($1, 'Lisa', 'lisa@example.com', 'Hej')`, [COMPANY_D]), /row-level security/, "cannot message unpublished company");
});
await as("authenticated", OWNER_A, async () => {
  ok((await q(`select count(*)::int n from public.messages`))[0].n === 1, "owner reads own inbox");
});

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);

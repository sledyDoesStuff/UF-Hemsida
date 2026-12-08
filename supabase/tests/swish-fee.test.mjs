/**
 * Tests 006_swish_listing_fee.sql against a real Postgres (PGlite): a UF
 * company reports a Swish payment of the registration fee, an admin approves
 * it (the shop is published, a receipt is recorded) or rejects it, and the
 * API roles can only read their own requests.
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
const service = (fn) => asRole(db, "service_role", null, fn);

const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const COMPANY = "a0000000-0000-4000-8000-00000000000a";
const OTHER_COMPANY = "b0000000-0000-4000-8000-00000000000b";

await db.exec(`
  insert into auth.users values ('${OWNER}', 'owner@example.com'), ('${OTHER}', 'other@example.com');
  insert into public.uf_companies (id, owner_id, slug, name, category, region, city, school)
    values ('${COMPANY}', '${OWNER}', 'solsken-uf', 'Solsken UF', 'event', 'skane', 'Lund', 'Skola'),
           ('${OTHER_COMPANY}', '${OTHER}', 'annat-uf', 'Annat UF', 'event', 'skane', 'Lund', 'Skola');
`);

const submit = (companyId = COMPANY, payer = "Kim Andersson", reference = "UFT-A00000") =>
  service(async () => (await q(`select public.submit_fee_swish_request($1, 19, $2, $3) as id`, [companyId, reference, payer]))[0].id);
const company = async (id = COMPANY) =>
  (await q(`select is_published, listing_fee_paid_at from public.uf_companies where id = $1`, [id]))[0];

console.log("Reporting a Swish payment");
const first = await submit();
ok(typeof first === "string", "a pending request is created");
await expectError(() => submit(), /väntar på godkännande/, "a second request while one is pending is refused");
await expectError(
  () => submit(OTHER_COMPANY, null, "uft lower"),
  /reference_format/,
  "references must be upper-case letters, digits and dashes",
);
await expectError(
  () => submit("c0000000-0000-4000-8000-00000000000c"),
  /hittades inte/,
  "an unknown company is refused",
);

console.log("Rejecting");
await service(() => q(`select public.reject_fee_swish_request($1, $2)`, [first, "  Hittade ingen betalning  "]));
const [rejected] = await q(`select status, note, decided_at from public.fee_swish_requests where id = $1`, [first]);
ok(rejected.status === "rejected" && rejected.note === "Hittade ingen betalning" && rejected.decided_at, "rejected with a trimmed note");
ok(!(await company()).is_published, "a rejected payment does not publish the shop");
await expectError(
  () => service(() => q(`select public.reject_fee_swish_request($1, null)`, [first])),
  /redan hanterad/,
  "a handled request cannot be rejected again",
);
await expectError(
  () => service(() => q(`select public.approve_fee_swish_request($1)`, [first])),
  /redan hanterad/,
  "a rejected request cannot be approved",
);

console.log("Approving");
const second = await submit(COMPANY, "  ");
const [blank] = await q(`select payer_name from public.fee_swish_requests where id = $1`, [second]);
ok(blank.payer_name === null, "a blank payer name is stored as null");
const [{ company_id }] = await service(() => q(`select public.approve_fee_swish_request($1) as company_id`, [second]));
ok(company_id === COMPANY, "approve returns the company id");
const after = await company();
ok(after.is_published && after.listing_fee_paid_at, "approving publishes the shop and marks the fee paid");
const receipts = await q(`select kind, amount_sek, stripe_reference from public.platform_payments where company_id = $1`, [COMPANY]);
ok(
  receipts.length === 1 && receipts[0].kind === "listing_fee" && receipts[0].amount_sek === 19 && receipts[0].stripe_reference === `swish:${second}`,
  "a receipt for the fee is recorded",
);
await expectError(() => submit(), /redan betald/, "a paid company cannot report another payment");

console.log("Already paid by card");
const third = await submit(OTHER_COMPANY, null, "UFT-B00000");
await service(() => q(`select public.record_listing_fee($1, 19, 'cs_test_card', null)`, [OTHER_COMPANY]));
await expectError(
  () => service(() => q(`select public.approve_fee_swish_request($1)`, [third])),
  /redan betald på annat sätt/,
  "approving after a card payment is refused (no double fee)",
);
const [{ count: otherReceipts }] = await q(`select count(*)::int as count from public.platform_payments where company_id = $1`, [OTHER_COMPANY]);
ok(otherReceipts === 1, "only the card receipt exists");
await service(() => q(`select public.reject_fee_swish_request($1, 'Redan betald med kort')`, [third]));

console.log("API roles");
await asRole(db, "authenticated", OWNER, async () => {
  const rows = await q(`select company_id, status from public.fee_swish_requests`);
  ok(rows.length === 2 && rows.every((r) => r.company_id === COMPANY), "an owner sees only their own requests");
  await expectError(
    () => q(`insert into public.fee_swish_requests (company_id, reference, amount_sek) values ($1, 'UFT-X', 1)`, [COMPANY]),
    /permission denied/,
    "an owner cannot insert requests directly",
  );
  await expectError(
    () => q(`update public.fee_swish_requests set status = 'approved'`),
    /permission denied/,
    "an owner cannot approve their own request",
  );
  for (const fn of [
    `public.submit_fee_swish_request('${COMPANY}', 1, 'UFT-X', null)`,
    `public.approve_fee_swish_request('${first}')`,
    `public.reject_fee_swish_request('${first}', null)`,
  ]) {
    await expectError(() => q(`select ${fn}`), /permission denied/, `authenticated cannot call ${fn.split("(")[0]}()`);
  }
});
await asRole(db, "anon", null, async () => {
  const rows = await q(`select * from public.fee_swish_requests`);
  ok(rows.length === 0, "anon sees no requests");
});

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);

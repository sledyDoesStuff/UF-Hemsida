/**
 * Tests 005_rate_limits.sql against a real Postgres (PGlite): the limit per
 * window, separate keys, clean-up of old windows, and that the API roles
 * can't call the function or read the table.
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
const hit = async (key, limit = 3, windowSeconds = 600) =>
  (await q(`select public.hit_rate_limit($1, $2, $3) as allowed`, [key, limit, windowSeconds]))[0].allowed;

console.log("Limits per key and window");
await asRole(db, "service_role", null, async () => {
  const results = [];
  for (let i = 0; i < 4; i++) results.push(await hit("order:abc"));
  ok(results.join() === "true,true,true,false", `3 hits allowed, the 4th refused (${results.join()})`);
  ok(await hit("order:other"), "another key has its own count");
  ok(await hit("message:abc"), "another action has its own count");
  await expectError(() => hit("order:abc", 3, 7200), /invalid_rate_limit/, "windows longer than an hour are refused");
});

console.log("Old windows are removed");
await q(`insert into public.rate_limits (key, window_start, expires_at, hits)
         values ('order:old', now() - interval '2 hours', now() - interval '1 hour', 99)`);
await asRole(db, "service_role", null, () => hit("order:new"));
const [{ count }] = await q(`select count(*)::int as count from public.rate_limits where key = 'order:old'`);
ok(count === 0, "an expired window is deleted on the next call");

console.log("API roles");
for (const role of ["anon", "authenticated"]) {
  await asRole(db, role, role === "authenticated" ? "aaaaaaaa-0000-4000-8000-000000000001" : null, async () => {
    await expectError(() => hit("order:abc"), /permission denied/, `${role} cannot call hit_rate_limit()`);
    await expectError(() => q(`select * from public.rate_limits`), /permission denied/, `${role} cannot read rate_limits`);
  });
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);

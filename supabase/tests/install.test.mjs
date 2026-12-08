/**
 * supabase/install.sql (all migrations in one transaction) is up to date and
 * sets up a fresh database in one go, like pasting it into the SQL Editor.
 *
 * Run: npm run test:db
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

import { SUPABASE_STUBS } from "./setup.mjs";

const here = dirname(fileURLToPath(import.meta.url));
let failures = 0;
const ok = (condition, message) => {
  if (!condition) failures++;
  console.log(condition ? "  ✓" : "  ✗", message);
};

console.log("install.sql");
try {
  execFileSync("node", [join(here, "..", "..", "scripts", "bundle-migrations.mjs"), "--check"], { stdio: "pipe" });
  ok(true, "matches the migrations");
} catch (error) {
  ok(false, String(error.stderr ?? error.message).trim());
}

const db = new PGlite();
await db.exec(SUPABASE_STUBS);
await db.exec(readFileSync(join(here, "..", "install.sql"), "utf8"));
const tables = (
  await db.query(
    `select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
  )
).rows.map((row) => row.table_name);
for (const table of ["uf_companies", "products", "orders", "company_billing", "rate_limits"]) {
  ok(tables.includes(table), `creates public.${table}`);
}
const [{ count }] = (await db.query(`select count(*)::int as count from storage.buckets where id = 'uf-media'`)).rows;
ok(count === 1, "creates the uf-media storage bucket");

console.log(`\n${failures ? failures + " failed" : "all passed"}`);
process.exit(failures ? 1 : 0);

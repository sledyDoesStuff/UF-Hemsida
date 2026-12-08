import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Minimal stand-ins for what Supabase provides: API roles, auth.uid()/auth.jwt(),
// auth.users and the storage schema, plus Supabase's default privileges.
export const SUPABASE_STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create table storage.buckets (id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[], owner uuid, created_at timestamptz default now(), updated_at timestamptz default now());
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, owner_id text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language plpgsql as $$
    declare _parts text[]; begin select string_to_array(name, '/') into _parts; return _parts[1:array_length(_parts,1)-1]; end $$;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  grant all on all tables in schema storage to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export const MIGRATIONS = [
  "001_initial_schema.sql",
  "002_swish_fallback.sql",
  "003_private_company_columns.sql",
  "004_plans_and_billing.sql",
  "005_rate_limits.sql",
  "006_swish_listing_fee.sql",
];

/** A fresh in-memory Postgres (PGlite, WASM) with the Supabase stubs and all migrations applied. */
export async function createTestDb(migrationsDir, { log = () => {} } = {}) {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  for (const file of MIGRATIONS) {
    log(`Applying ${file}`);
    await db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return db;
}

/** Runs `fn` as an API role (anon / authenticated) with JWT claims, the way PostgREST does. */
export async function asRole(db, role, sub, fn) {
  await db.exec(
    `reset role; select set_config('request.jwt.claims', '', false); select set_config('request.jwt.claim.sub', '', false);`,
  );
  const claims = JSON.stringify(sub ? { sub, role } : { role });
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims]);
  await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

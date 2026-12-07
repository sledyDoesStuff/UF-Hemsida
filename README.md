# UF-Torget

Marknadsplatsen för Sveriges UF-företag: a marketplace where students running
**UF-företag** (Ung Företagsamhet student companies) get a storefront, and buyers
discover and shop from them. The UI is in Swedish.

- **Startsida, Utforska, Kategorier**: search and filters (län, kategori, produkt/tjänst, Hållbart UF)
- **Storefronts** at `/uf/[slug]`: cover, logo, school and municipality, socials, *Om oss*,
  *Våra produkter & tjänster* with a *Kontakta / Beställ* modal, and *Möt teamet*
- **UF-panelen** (`/dashboard`): a 6-step onboarding with live preview, orders, products,
  payments, profile and team, and messages
- **Dual checkout**:
  - **Stripe Connect (Kort & Klarna)**: automatic, for UF companies with an account holder aged 18 or over
  - **Swish fallback**: manual, for teams under 18. The buyer gets the Swish number, the amount and a
    unique reference (`UF-4821`) plus a QR code. The seller confirms the payment in the dashboard.

Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4,
shadcn/ui (Radix), Supabase (Postgres, Auth, Storage, RLS), Stripe Connect, zod, `qrcode.react`.

## Quick start (demo mode, no accounts needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase variables the app runs in **demo mode**:

- In-memory data seeded with six UF companies (`src/lib/demo-data.ts`). It resets when the server restarts.
- `/logga-in` lists demo owner accounts, or you can create a new UF company to try the onboarding.
- Stripe is **simulated** (a fake payment page). Swish works like the real flow.

| Company | Payment setup |
| --- | --- |
| EcoWrap UF | Stripe **and** Swish |
| ReBag Stockholm UF, KaffeKultur UF, Kodkraft UF | Stripe only |
| Cykelfixarna UF, Festfabriken UF | Swish only (placeholder 123-nummer) |

The Swish numbers in the seed data are placeholders. Never send real money to them.

## Running with Supabase

1. Create a Supabase project.
2. Apply the migrations in order with the SQL editor (or `supabase db push`):
   - `supabase/migrations/001_initial_schema.sql`: tables, RLS, `place_order()`, the order status guard and the `uf-media` storage bucket
   - `supabase/migrations/002_swish_fallback.sql`: Swish settings, `payment_method`, `swish_reference`, the `pending_swish` status, buyer and owner policies and RPCs
   - `supabase/migrations/003_private_company_columns.sql`: column privileges that keep the Swish number, Stripe account and owner of a UF company private, and the owner's `get_own_company()` RPC
3. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` (server only).
4. In *Authentication → URL Configuration*, add `http://localhost:3000/auth/callback`
   (and your production URL) to the redirect URLs.
5. Optional: seed the six demo companies with owner logins, products, team, sample orders and messages:

   ```bash
   npm run seed
   ```

   Owners log in as `ecowrap.uf@example.com`, `rebag.uf@example.com`, and so on, using the password
   `UfTorget2026!` (change it with `SEED_OWNER_PASSWORD`). The seed is safe to re-run.

## Stripe Connect

1. Activate **Connect** in the Stripe Dashboard and use **test keys** while developing
   (`STRIPE_SECRET_KEY=sk_test_…`).
2. "Koppla Stripe-konto" (`POST /api/stripe/connect`) creates a connected account. Stripe
   collects the requirements, the account uses the Express dashboard, and the platform pays the fees.
   The account requests `card_payments`, `transfers` and `klarna_payments`, and then the app
   redirects to Stripe's hosted onboarding. Stripe requires the account holder to be 18 or older,
   which is why the Swish fallback exists.
3. Card payments use Checkout as **destination charges** to the UF company's account. The price
   comes from the database, stock is reserved, and the session expires after about 30 minutes.
   An optional platform fee is set with `STRIPE_PLATFORM_FEE_PERCENT` (default 0).
4. Webhook endpoint: `https://<your-domain>/api/stripe/webhook`
   - Platform events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired` → `STRIPE_WEBHOOK_SECRET`
   - Events on connected accounts: `account.updated` → `STRIPE_CONNECT_WEBHOOK_SECRET`
     (or use one endpoint for both and set only `STRIPE_WEBHOOK_SECRET`)
5. To test locally, forward the events (both kinds) with the Stripe CLI and use the `whsec_…` it prints:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

Seeded Stripe companies get placeholder accounts (`acct_demo_…`). With real keys,
set `SEED_STRIPE_ACCOUNT_ID` to attach a connected test account to EcoWrap UF, or log in as an owner
and click *Koppla Stripe-konto*.

## How the Swish fallback works

1. The owner turns on *Aktivera Swish i kassan* under **Betalningar** and enters a Swish number
   (a 123-nummer or a mobile number) and the *Mottagarnamn*.
2. At `/kassa` the buyer chooses *Betala med Swish*. `POST /api/orders/swish` calls `place_order()`,
   which creates a `pending_swish` order with a unique reference (`UF-1234`) and reserves the stock.
3. `/kassa/swish/[orderId]` shows the amount, the number, the recipient and the message, each with a copy
   button, plus a QR code (`C{nummer};{belopp};{referens};0`). The buyer taps *Jag har swishat*.
4. Under **Beställningar** the seller checks the Swish app and clicks *Bekräfta mottagen Swish*
   (→ `paid`), or *Avbryt / Ej betald*, which cancels the order and restores the stock.

The Swish number is never shown publicly on the storefront. Buyers only see it at checkout, together
with the order's reference, so payments can be matched and a teenager's mobile number isn't published.

The database enforces this, not just the UI. The API roles (`anon`, `authenticated`) may only select the
storefront columns of `uf_companies` (migration 003), so `select=*` or `select=swish_number` against
PostgREST is refused. The owner reads the full row through `get_own_company()`, and buyers get the number
from `get_order_public()` for their own Swish order. Both functions are `SECURITY DEFINER`. Any new column
on `uf_companies` stays private until it is added to the grant in a migration and to
`PUBLIC_COMPANY_COLUMNS` in `src/lib/data/mappers.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (type-checks) |
| `npm run lint` | ESLint |
| `npm run test:db` | Runs all migrations against a real Postgres (PGlite) and tests RLS, column privileges, checkout RPCs and status rules. Also verifies that the seed rows satisfy every constraint. |
| `npm run seed` | Seeds a Supabase project (needs `SUPABASE_SECRET_KEY`) |

## Project structure

```
src/app/                 routes (Swedish URLs: /utforska, /kassa, /dashboard/betalningar …)
src/app/api/             checkout options, Swish orders, Stripe checkout, Connect and webhook
src/components/          ui (shadcn), marketplace, storefront, checkout, dashboard
src/lib/data/            DataBackend interface + Supabase and in-memory demo implementations
src/lib/demo-data.ts     seed data shared by demo mode and scripts/seed.ts
supabase/migrations/     SQL schema, RLS policies and RPCs
supabase/tests/          PGlite tests for the migrations and the seed data
```

## Known limitations

- Unpaid Swish orders don't expire automatically. The seller cancels them with *Avbryt / Ej betald*.
- Order creation has no rate limiting. Add it at the edge, for example with Vercel or Cloudflare, before launch.
- There is no password-reset page yet. Supabase's default e-mail flow can be enabled.
- UF-Torget is not affiliated with Ung Företagsamhet. Companies confirm their registration themselves.

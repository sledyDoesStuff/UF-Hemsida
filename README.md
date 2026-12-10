# UF-Torget

Marknadsplatsen för Sveriges UF-företag: a marketplace where students running
**UF-företag** (Ung Företagsamhet student companies) get a storefront, and buyers
discover and shop from them. The UI is in Swedish.

- **Startsida, Utforska, Kategorier**: search and filters (län, kategori, produkt/tjänst, Hållbart UF)
- **Storefronts** at `/uf/[slug]`: cover, logo, school and municipality, socials, *Om oss*,
  *Våra produkter & tjänster* with a *Kontakta / Beställ* modal, and *Möt teamet*
- **UF-panelen** (`/dashboard`): a 6-step onboarding with live preview, orders, products,
  statistics, payments, subscription (Abonnemang), profile and team, and messages
- **Customer accounts** (`/skapa-konto`, `/konto`): buyers can sign up, see their orders and their status, and
  get their details filled in at checkout. Orders placed while signed in are linked through `orders.buyer_id`.
  The account kind is stored in the user's metadata (`account_type`: `kund` or `uf`; old accounts count as `uf`)
- **Inställningar** (`/installningar`): account info, saved details, change password, language, light / dark /
  automatic appearance (saved in `localStorage` as `uf-theme`, light by default), download my data as JSON, sign
  out everywhere and delete the account (not possible while the account owns a UF company)
- **Dual checkout**:
  - **Stripe Connect (Kort & Klarna)**: automatic, for UF companies with an account holder aged 18 or over
  - **Swish fallback**: manual, for teams under 18. The buyer gets the Swish number, the amount and a
    unique reference (`UF-4821`) plus a QR code. The seller confirms the payment in the dashboard.

- **Pricing for UF companies** (`src/lib/plans.ts`, the single place to change prices):
  - **Registreringsavgift 19 kr**: one-time per school year, paid before the shop can be published – by card
    (Stripe) or, with `FEE_SWISH_NUMBER` set, swished straight to the people running UF-Torget and approved by
    an admin (`ADMIN_EMAILS`) on `/admin`
  - **Bas** (included): up to 3 products/services visible at once, UF-Torget takes 5 % of card & Klarna sales
  - **Plus, 49 kr/month** (card, cancel any time): up to 50 visible products, 2 % fee, a Plus badge and first place
    in Utforska, a place among Utvalda on the homepage, statistics (visits, product clicks, conversion) and a
    campaign banner on the storefront. It pays for itself at about 1 634 kr of card sales per month.
  - Swish payments go straight to the UF company, so UF-Torget takes no fee on them.
  - Stripe's own fees are paid by the UF company (direct charges on its own Stripe account).

Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4,
shadcn/ui (Radix), Supabase (Postgres, Auth, Storage, RLS), Stripe Connect, zod, `qrcode.react`.

> **Going live?** Follow [`LANSERING.md`](LANSERING.md) (in Swedish): Supabase, e-mail, Stripe, Netlify and the
> legal pages, step by step.

## Quick start (demo mode, no accounts needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase variables the app runs in **demo mode**:

- Data seeded with six UF companies (`src/lib/demo-data.ts`). Locally it lives in memory and resets when the
  server restarts. **On Netlify it is stored in [Netlify Blobs](https://docs.netlify.com/blobs/)** (store
  `uf-torget-demo`), so every serverless instance sees the same data. No setup is needed for this.
  The example companies are re-seeded once a day; companies created by visitors are kept.
- `/logga-in` lists the six example accounts, or you can create a new UF company to try the onboarding
  (the browser stays signed in to it for 30 days).
- Stripe is **simulated** (a fake payment page), also for the registration fee and Plus. Swish works like the real flow.

| Company | Payment setup | Plan |
| --- | --- | --- |
| EcoWrap UF | Stripe **and** Swish | Plus |
| KaffeKultur UF | Stripe only | Plus |
| ReBag Stockholm UF, Kodkraft UF | Stripe only | Bas |
| Cykelfixarna UF, Festfabriken UF | Swish only (placeholder 123-nummer) | Bas |

Every seeded company has paid the registration fee and has 60 days of sample statistics. On Bas, the
fourth product is hidden.

The Swish numbers in the seed data are placeholders. Never send real money to them.

## Running with Supabase

1. Create a Supabase project.
2. Paste `supabase/install.sql` into the SQL editor and run it once: it is every migration below in one
   transaction (regenerate it with `npm run db:bundle` after changing a migration). Or apply them one by one
   (or with `supabase db push`):
   - `supabase/migrations/001_initial_schema.sql`: tables, RLS, `place_order()`, the order status guard and the `uf-media` storage bucket
   - `supabase/migrations/002_swish_fallback.sql`: Swish settings, `payment_method`, `swish_reference`, the `pending_swish` status, buyer and owner policies and RPCs
   - `supabase/migrations/003_private_company_columns.sql`: column privileges that keep the Swish number, Stripe account and owner of a UF company private, and the owner's `get_own_company()` RPC
   - `supabase/migrations/004_plans_and_billing.sql`: `plan`, the registration fee (a shop can't be published
     before it is paid), the visible-product limits (enforced by a trigger), `company_billing`, `platform_payments`
     (receipts) and the daily statistics tables. Shops that were already published count as paid.
   - `supabase/migrations/005_rate_limits.sql`: per-visitor limits for orders and contact messages
     (`hit_rate_limit()`, service role only). Stores a keyed hash of the IP for one window, never the IP.
   - `supabase/migrations/006_swish_listing_fee.sql`: the registration fee paid with Swish –
     `fee_swish_requests` (owners read their own) and `submit_/approve_/reject_fee_swish_request()` (service
     role only). Approving calls `record_listing_fee()`, which publishes the shop.
3. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` (server only).
4. In *Authentication → URL Configuration*, set the Site URL and add `http://localhost:3000/**`
   (and your production URL with `/**`) to the redirect URLs.
5. For links that work on any device, change the e-mail templates (*Authentication → Emails*) to use
   `/auth/confirm` with `{{ .TokenHash }}` – see `LANSERING.md`, step 2. The default `{{ .ConfirmationURL }}`
   links also work, through `/auth/callback`, but only in the browser that asked for them.
6. Optional: seed the six demo companies with owner logins, products, team, sample orders and messages:

   ```bash
   npm run seed
   ```

   Owners log in as `ecowrap.uf@example.com`, `rebag.uf@example.com`, and so on, using the password
   `UfTorget2026!` (change it with `SEED_OWNER_PASSWORD`). The seed is safe to re-run.

## Stripe

1. Activate **Connect** in the Stripe Dashboard and use **test keys** while developing
   (`STRIPE_SECRET_KEY=sk_test_…`).
2. "Koppla Stripe-konto" (`POST /api/stripe/connect`) creates a connected account that belongs to
   the UF company: full Stripe Dashboard, Stripe collects the requirements, and **the account pays
   its own Stripe fees** and carries refunds and disputes. It requests `card_payments` and
   `klarna_payments`, and then the app redirects to Stripe's hosted onboarding. Stripe requires the
   account holder to be 18 or older, which is why the Swish fallback exists.
3. Buyers pay with Checkout as **direct charges** on the UF company's account (the session is created
   with `stripeAccount`). The price comes from the database, stock is reserved, and the session expires
   after about 30 minutes. UF-Torget's share is the `application_fee_amount`: 5 % on Bas, 2 % on Plus.
4. The registration fee and Plus are paid to **the platform account** (Checkout in `payment` and
   `subscription` mode, `src/lib/billing.ts`). Their payment methods come from the Dashboard
   (*Settings → Payment methods*): **turn on Swish there** to offer it for the registration fee.
   Subscriptions can only be paid by card.
5. Webhook endpoint: `https://<your-domain>/api/stripe/webhook`. Create two destinations:
   - Events on your account → `STRIPE_WEBHOOK_SECRET`: `checkout.session.completed`,
     `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
     `checkout.session.expired`, `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`, `invoice.paid`
   - Events on connected accounts → `STRIPE_CONNECT_WEBHOOK_SECRET`: `account.updated` and the same four
     `checkout.session.*` events (buyers' orders now happen on the connected accounts)
6. To test locally, forward the events (both kinds) with the Stripe CLI and use the `whsec_…` it prints:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook --forward-connect-to localhost:3000/api/stripe/webhook
   ```

The return page (`/api/billing/return`) and the thank-you page confirm payments directly with Stripe as
well, so a missed webhook doesn't leave a paid shop unpublished. All handlers are idempotent.

**Upgrading from destination charges:** accounts connected before this change were created with the
Express dashboard and platform-paid fees. They keep working, but the platform still pays Stripe's
fees on them. Ask those UF companies to reconnect, or migrate the accounts in the Stripe Dashboard.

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

## Languages (Swedish / English)

The site is in Swedish by default. Visitors switch language with the globe button in the header, the
language choice in the mobile menu or in the footer. The choice is saved in the `uf_lang` cookie and the
URLs stay the same in both languages (the proxy rewrites to `app/[lang]/…`).

- Texts are written in Swedish in the code: `t("Svensk text", { namn })`. The Swedish text is the key.
- English lives in `src/lib/i18n/en/*.ts`. A missing key falls back to Swedish.
- Server components use `await getT()`, client components `useT()`, Server Actions and API routes
  `await getRequestT()`.
- Content written by the UF companies (pitch, products, messages) is shown as written.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (type-checks) |
| `npm run lint` | ESLint |
| `npm run test:db` | Runs all migrations against a real Postgres (PGlite) and tests RLS, column privileges, checkout RPCs, status rules, the registration fee, plan limits, billing and statistics. Also verifies that the seed rows satisfy every constraint. |
| `npm run seed` | Seeds a Supabase project (needs `SUPABASE_SECRET_KEY`) |

## Project structure

```
src/app/                 routes (Swedish URLs: /utforska, /kassa, /dashboard/betalningar …)
src/app/api/             checkout options, Swish orders, Stripe checkout, Connect, webhook,
                         billing (registration fee + Plus) and storefront statistics
src/lib/plans.ts         prices, plan limits and fees
src/lib/billing.ts       registration fee and Plus via Stripe (platform account)
src/components/          ui (shadcn), marketplace, storefront, checkout, dashboard
src/lib/i18n/            language config, t(), English dictionaries
src/lib/data/            DataBackend interface + Supabase and demo implementations
                         (demo-store.ts: memory locally, Netlify Blobs on Netlify)
src/lib/demo-data.ts     seed data shared by demo mode and scripts/seed.ts
supabase/migrations/     SQL schema, RLS policies and RPCs
supabase/tests/          PGlite tests for the migrations and the seed data
```

## Known limitations

- Statistics count one visit per shop and one click per product per browser tab and day (no cookies).
  Bots that run JavaScript are counted too.
- In demo mode a cancelled Plus subscription never reaches its end date (there is no Stripe to end it).
- Demo mode on Netlify keeps the whole demo database in one blob. It is meant for testing with a handful of
  people at a time, not for real traffic – connect Supabase for that.
- Unpaid Swish orders don't expire automatically. The seller cancels them with *Avbryt / Ej betald*.
- Orders and contact messages are rate limited per visitor (20 orders and 5 messages per 10 minutes, migration
  005). Netlify's edge can add stricter rules on top.
- Registration fees paid with Swish are checked by hand: an admin compares the code (`UFT-…`) in the Swish
  app with `/admin`. There is no e-mail when a new one arrives – the *Admin* button in the header shows the count.
- UF-Torget is not affiliated with Ung Företagsamhet. Companies confirm their registration themselves.

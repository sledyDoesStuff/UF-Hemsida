-- =============================================================================
-- 003_private_company_columns.sql
-- Keep a UF company's Swish number, Stripe account and owner private.
--
-- RLS (001) decides which uf_companies ROWS the API roles see, but they could
-- still SELECT every COLUMN of a published company. Anyone with the
-- publishable key could read the Swish number (often a student's own mobile
-- number) straight from PostgREST:
--
--   GET /rest/v1/uf_companies?select=swish_number
--
-- From now on anon/authenticated may only SELECT the storefront columns
-- granted below; the rest is private:
--   * owner_id, swish_number, swish_recipient_name, stripe_account_id,
--     stripe_details_submitted, stripe_payouts_enabled, created_at, updated_at
--
-- Who still reads the private columns:
--   * the owner (dashboard): get_own_company() below, SECURITY DEFINER
--   * buyers at checkout: place_order() and get_order_public() (002) are
--     SECURITY DEFINER; get_order_public() returns the Swish number only for
--     the buyer's own Swish order
--   * the Stripe checkout route and webhook: the service role
--
-- Column privileges also cover WHERE, ORDER BY and RETURNING, so a filter
-- such as ?swish_number=eq.0701234567 is refused as well. Updates are not
-- affected: owners can still set their Swish details (RLS + the protect
-- trigger decide what they may change).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Payment flags must imply the private detail behind them
-- -----------------------------------------------------------------------------

-- Buyers learn whether a company takes card or Swish from the two public
-- flags alone (acceptsStripe / acceptsSwish). Swish already has
-- uf_companies_swish_enabled_requires_details (002); this is the Stripe twin.
-- A row that breaks it could never take card payments (place_order() requires
-- the account), so clearing the flag changes nothing for buyers.
update public.uf_companies
set stripe_charges_enabled = false
where stripe_charges_enabled and stripe_account_id is null;

alter table public.uf_companies
  add constraint uf_companies_stripe_charges_require_account check (
    not stripe_charges_enabled or stripe_account_id is not null
  );

-- -----------------------------------------------------------------------------
-- Column privileges
-- -----------------------------------------------------------------------------

revoke select on public.uf_companies from anon, authenticated;

-- Everything PublicCompany needs (src/lib/types.ts) plus the two payment
-- flags behind acceptsStripe / acceptsSwish. Keep in sync with
-- PUBLIC_COMPANY_COLUMNS in src/lib/data/mappers.ts. New columns are private
-- until they are added here.
grant select (
  id,
  slug,
  name,
  tagline,
  about,
  category,
  region,
  city,
  school,
  logo_url,
  cover_url,
  instagram_url,
  tiktok_url,
  linkedin_url,
  website_url,
  contact_email,
  shipping_fee_sek,
  is_sustainable,
  is_featured,
  is_verified,
  is_published,
  school_year,
  stripe_charges_enabled,
  swish_enabled
) on public.uf_companies to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Owner access to the full row
-- -----------------------------------------------------------------------------

-- The signed-in owner's own company with every column (dashboard: Swish and
-- Stripe settings). Returns no row for anyone without a company.
create or replace function public.get_own_company()
returns setof public.uf_companies
language sql
stable
security definer
set search_path = ''
rows 1
as $$
  select c.*
  from public.uf_companies c
  where c.owner_id = (select auth.uid());
$$;

revoke execute on function public.get_own_company() from public, anon;
grant execute on function public.get_own_company() to authenticated, service_role;

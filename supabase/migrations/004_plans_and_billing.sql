-- =============================================================================
-- 004_plans_and_billing.sql
-- What UF companies pay the platform, and what they get for it.
--
--   * Registreringsavgift: a one-time listing fee. A company can only be
--     published once it is paid (it covers the whole UF year).
--   * Two plans:
--       Bas  – included: up to 3 products & services visible in the shop
--       Plus – monthly Stripe subscription: up to 50 visible, Plus badge and
--              priority placement, statistics and a campaign banner
--   * Daily storefront statistics (shop views and product clicks).
--
-- Prices and card-sale fee percentages live in src/lib/plans.ts. The visible
-- product limits are enforced here (plan_visible_product_limit) and must match.
-- Billing columns are written only by trusted server code with the service
-- role: the Stripe webhook and the checkout return route.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- uf_companies: plan, listing fee, campaign banner
-- -----------------------------------------------------------------------------

alter table public.uf_companies
  add column plan text not null default 'bas',
  add column listing_fee_paid_at timestamptz,
  -- "Kampanjbanner" at the top of the shop (shown for Plus only).
  add column announcement text;

-- Column privileges (003): plan and the campaign banner are part of the public
-- storefront (Plus badge, ordering in Utforska, banner). listing_fee_paid_at
-- stays private – the owner reads it through get_own_company().
grant select (plan, announcement) on public.uf_companies to anon, authenticated;

-- Companies that were already live before the fee existed keep their listing.
update public.uf_companies
set listing_fee_paid_at = created_at
where is_published and listing_fee_paid_at is null;

alter table public.uf_companies
  add constraint uf_companies_plan_check check (plan in ('bas', 'plus')),
  add constraint uf_companies_announcement_length check (
    announcement is null or char_length(btrim(announcement)) between 1 and 120
  ),
  add constraint uf_companies_published_requires_listing_fee check (
    not is_published or listing_fee_paid_at is not null
  );

create index uf_companies_plan_idx on public.uf_companies (plan) where is_published;

-- Plan and listing fee are platform-controlled, like the Stripe status.
create or replace function public.protect_company_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_api_role() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.is_featured := false;
    new.is_verified := false;
    new.stripe_account_id := null;
    new.stripe_charges_enabled := false;
    new.stripe_details_submitted := false;
    new.stripe_payouts_enabled := false;
    new.plan := 'bas';
    new.listing_fee_paid_at := null;
  else
    new.owner_id := old.owner_id;
    new.is_featured := old.is_featured;
    new.is_verified := old.is_verified;
    new.stripe_account_id := old.stripe_account_id;
    new.stripe_charges_enabled := old.stripe_charges_enabled;
    new.stripe_details_submitted := old.stripe_details_submitted;
    new.stripe_payouts_enabled := old.stripe_payouts_enabled;
    new.plan := old.plan;
    new.listing_fee_paid_at := old.listing_fee_paid_at;
  end if;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Visible products per plan
-- -----------------------------------------------------------------------------

-- Keep in sync with PLANS in src/lib/plans.ts.
create or replace function public.plan_visible_product_limit(p_plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'plus' then 50 else 3 end;
$$;

-- Owners may keep up to 50 products (hidden ones included), but only as many
-- visible in the shop as their plan allows.
create or replace function public.enforce_product_limits()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_plan text;
  v_limit integer;
begin
  if not public.is_api_role() then
    return new;
  end if;

  -- Locks the company row: serialises concurrent product writes for it.
  select c.plan into v_plan from public.uf_companies c where c.id = new.company_id for update;
  if not found then
    return new; -- not the caller's company: the RLS policies reject the write
  end if;

  if tg_op = 'INSERT'
     and (select count(*) from public.products p where p.company_id = new.company_id) >= 50 then
    raise exception using
      errcode = 'P0001',
      message = 'Ni kan ha högst 50 produkter och tjänster. Ta bort några gamla först.';
  end if;

  if new.is_active and (tg_op = 'INSERT' or not old.is_active) then
    v_limit := public.plan_visible_product_limit(v_plan);
    if (
      select count(*) from public.products p
      where p.company_id = new.company_id and p.is_active and p.id <> new.id
    ) >= v_limit then
      raise exception using
        errcode = 'P0001',
        message = case v_plan
          when 'plus' then format('Plus visar högst %s produkter och tjänster i butiken. Dölj en annan först.', v_limit)
          else format('Bas visar högst %s produkter och tjänster i butiken. Dölj en annan eller uppgradera till Plus.', v_limit)
        end;
    end if;
  end if;
  return new;
end;
$$;

create trigger products_enforce_limits
  before insert or update of is_active on public.products
  for each row execute function public.enforce_product_limits();

-- -----------------------------------------------------------------------------
-- Billing (service role writes, owners read)
-- -----------------------------------------------------------------------------

create table public.company_billing (
  company_id uuid primary key references public.uf_companies (id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  -- Stripe subscription status: active, trialing, past_due, canceled, unpaid …
  subscription_status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now(),

  constraint company_billing_customer_key unique (stripe_customer_id),
  constraint company_billing_subscription_key unique (stripe_subscription_id)
);

create trigger company_billing_set_updated_at
  before update on public.company_billing
  for each row execute function public.set_updated_at();

-- Receipts for everything a company has paid the platform.
create table public.platform_payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  kind text not null,
  amount_sek integer not null,
  description text not null,
  -- Checkout Session id (listing fee) or invoice id (Plus) – makes webhook
  -- retries and the return route idempotent.
  stripe_reference text not null,
  receipt_url text,
  paid_at timestamptz not null default now(),

  constraint platform_payments_kind_check check (kind in ('listing_fee', 'plus')),
  constraint platform_payments_amount_positive check (amount_sek > 0),
  constraint platform_payments_reference_key unique (stripe_reference)
);

create index platform_payments_company_idx on public.platform_payments (company_id, paid_at desc);

-- Listing fee paid → record the receipt and publish the shop (once).
create or replace function public.record_listing_fee(
  p_company_id uuid,
  p_amount_sek integer,
  p_reference text,
  p_receipt_url text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.platform_payments (company_id, kind, amount_sek, description, stripe_reference, receipt_url)
  values (p_company_id, 'listing_fee', p_amount_sek, 'Registreringsavgift', p_reference, p_receipt_url)
  on conflict (stripe_reference) do nothing;

  update public.uf_companies
  set listing_fee_paid_at = now(),
      is_published = true
  where id = p_company_id
    and listing_fee_paid_at is null;
  return found;
end;
$$;

-- Plus started or ended. Going back to Bas hides the products beyond the Bas
-- limit (they are kept, and the owner can choose which ones to show).
create or replace function public.apply_company_plan(p_company_id uuid, p_plan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_plan not in ('bas', 'plus') then
    raise exception using errcode = '22023', message = 'Okänd nivå.';
  end if;

  update public.uf_companies set plan = p_plan where id = p_company_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'UF-företaget hittades inte.';
  end if;

  update public.products
  set is_active = false
  where id in (
    select p.id
    from public.products p
    where p.company_id = p_company_id and p.is_active
    order by p.sort_order, p.created_at
    offset public.plan_visible_product_limit(p_plan)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Statistics
-- -----------------------------------------------------------------------------

create table public.storefront_daily_stats (
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  day date not null,
  views integer not null default 0,
  product_clicks integer not null default 0,
  primary key (company_id, day)
);

create table public.product_daily_stats (
  product_id uuid not null references public.products (id) on delete cascade,
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  day date not null,
  clicks integer not null default 0,
  primary key (product_id, day)
);

create index product_daily_stats_company_idx on public.product_daily_stats (company_id, day);

-- Called by the storefront in the browser: a shop view (no product) or a click
-- on a product. Only counts published shops and their visible products.
create or replace function public.record_storefront_view(p_company_id uuid, p_product_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'Europe/Stockholm')::date;
begin
  if not exists (select 1 from public.uf_companies c where c.id = p_company_id and c.is_published) then
    return;
  end if;

  if p_product_id is null then
    insert into public.storefront_daily_stats as s (company_id, day, views)
    values (p_company_id, v_day, 1)
    on conflict (company_id, day) do update set views = s.views + 1;
    return;
  end if;

  if not exists (
    select 1 from public.products p
    where p.id = p_product_id and p.company_id = p_company_id and p.is_active
  ) then
    return;
  end if;

  insert into public.product_daily_stats as s (product_id, company_id, day, clicks)
  values (p_product_id, p_company_id, v_day, 1)
  on conflict (product_id, day) do update set clicks = s.clicks + 1;

  insert into public.storefront_daily_stats as s (company_id, day, product_clicks)
  values (p_company_id, v_day, 1)
  on conflict (company_id, day) do update set product_clicks = s.product_clicks + 1;
end;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security: owners read their own rows; only the service role writes
-- -----------------------------------------------------------------------------

alter table public.company_billing enable row level security;
alter table public.platform_payments enable row level security;
alter table public.storefront_daily_stats enable row level security;
alter table public.product_daily_stats enable row level security;

create policy "Ägare ser sitt abonnemang"
  on public.company_billing for select
  to authenticated
  using (public.is_company_owner(company_id));

create policy "Ägare ser sina kvitton"
  on public.platform_payments for select
  to authenticated
  using (public.is_company_owner(company_id));

create policy "Ägare ser sin butiksstatistik"
  on public.storefront_daily_stats for select
  to authenticated
  using (public.is_company_owner(company_id));

create policy "Ägare ser sin produktstatistik"
  on public.product_daily_stats for select
  to authenticated
  using (public.is_company_owner(company_id));

-- -----------------------------------------------------------------------------
-- Function privileges
-- -----------------------------------------------------------------------------

revoke execute on function public.enforce_product_limits() from public, anon, authenticated;
revoke execute on function public.record_listing_fee(uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function public.apply_company_plan(uuid, text) from public, anon, authenticated;

grant execute on function public.plan_visible_product_limit(text) to anon, authenticated, service_role;
grant execute on function public.record_listing_fee(uuid, integer, text, text) to service_role;
grant execute on function public.apply_company_plan(uuid, text) to service_role;
grant execute on function public.record_storefront_view(uuid, uuid) to anon, authenticated, service_role;

-- =============================================================================
-- 001_initial_schema.sql
-- UF-Torget: base marketplace schema for Swedish UF companies
-- (Ung Företagsamhet student companies).
--
--   * uf_companies   – storefront profiles, owned by a Supabase Auth user
--   * products       – products & services with SEK prices and optional stock
--   * team_members   – "Möt teamet" (VD, Ekonomi, Marknadsföring, Sälj …)
--   * orders         – online orders, paid via Stripe Connect (Card & Klarna)
--   * order_items    – price/name snapshots per order line
--   * messages       – "Kontakta / Beställ" direct messages to a UF company
--   * storage bucket – uf-media (logos, covers, product photos)
--
-- Money is stored as whole Swedish kronor (integer). Stripe amounts are
-- derived as kronor * 100 (öre) in the application.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- True when the statement is executed directly by an API role (PostgREST sets
-- the role to anon/authenticated). Service role, SQL editor and SECURITY
-- DEFINER functions owned by postgres count as privileged.
create or replace function public.is_api_role()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('anon', 'authenticated');
$$;

-- -----------------------------------------------------------------------------
-- UF companies
-- -----------------------------------------------------------------------------

create table public.uf_companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  slug text not null,
  name text not null,
  tagline text not null default '',
  about text not null default '',
  category text not null,
  region text not null,
  city text not null,
  school text not null,
  logo_url text,
  cover_url text,
  instagram_url text,
  tiktok_url text,
  linkedin_url text,
  website_url text,
  contact_email text,
  shipping_fee_sek integer not null default 49,
  is_sustainable boolean not null default false,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  is_verified boolean not null default false,
  school_year text not null default '2026/27',
  -- Stripe Connect (Express account owned by an adult team member/guardian)
  stripe_account_id text,
  stripe_charges_enabled boolean not null default false,
  stripe_details_submitted boolean not null default false,
  stripe_payouts_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint uf_companies_slug_key unique (slug),
  constraint uf_companies_owner_id_key unique (owner_id),
  constraint uf_companies_stripe_account_id_key unique (stripe_account_id),
  constraint uf_companies_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  constraint uf_companies_name_length check (char_length(btrim(name)) between 2 and 80),
  constraint uf_companies_tagline_length check (char_length(tagline) <= 140),
  constraint uf_companies_about_length check (char_length(about) <= 2000),
  constraint uf_companies_shipping_fee_range check (shipping_fee_sek between 0 and 500),
  constraint uf_companies_category_check check (
    category in ('design-hantverk', 'tech-appar', 'mat-dryck', 'hallbarhet', 'tjanster', 'event')
  ),
  constraint uf_companies_region_check check (
    region in (
      'stockholm', 'uppsala', 'sodermanland', 'ostergotland', 'jonkoping', 'kronoberg',
      'kalmar', 'gotland', 'blekinge', 'skane', 'halland', 'vastra-gotaland', 'varmland',
      'orebro', 'vastmanland', 'dalarna', 'gavleborg', 'vasternorrland', 'jamtland',
      'vasterbotten', 'norrbotten'
    )
  )
);

create index uf_companies_published_idx on public.uf_companies (is_published, is_featured);
create index uf_companies_region_idx on public.uf_companies (region);
create index uf_companies_category_idx on public.uf_companies (category);

create trigger uf_companies_set_updated_at
  before update on public.uf_companies
  for each row execute function public.set_updated_at();

-- Owners edit their storefront through the API, but featured/verified flags
-- and Stripe status are platform-controlled (service role / webhooks only).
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
  else
    new.owner_id := old.owner_id;
    new.is_featured := old.is_featured;
    new.is_verified := old.is_verified;
    new.stripe_account_id := old.stripe_account_id;
    new.stripe_charges_enabled := old.stripe_charges_enabled;
    new.stripe_details_submitted := old.stripe_details_submitted;
    new.stripe_payouts_enabled := old.stripe_payouts_enabled;
  end if;
  return new;
end;
$$;

create trigger uf_companies_protect_columns
  before insert or update on public.uf_companies
  for each row execute function public.protect_company_columns();

-- SECURITY DEFINER so it can be used inside RLS policies on other tables
-- without recursing through uf_companies' own policies.
create or replace function public.is_company_owner(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.uf_companies c
    where c.id = p_company_id
      and c.owner_id = (select auth.uid())
  );
$$;

-- -----------------------------------------------------------------------------
-- Products & services
-- -----------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  name text not null,
  description text not null default '',
  type text not null default 'product',
  price_sek integer not null,
  -- null = unlimited (services, made-to-order)
  stock integer,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint products_name_length check (char_length(btrim(name)) between 2 and 80),
  constraint products_description_length check (char_length(description) <= 1000),
  constraint products_type_check check (type in ('product', 'service')),
  constraint products_price_range check (price_sek between 1 and 100000),
  constraint products_stock_non_negative check (stock is null or stock >= 0)
);

create index products_company_id_idx on public.products (company_id, sort_order);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Team members ("Möt teamet")
-- -----------------------------------------------------------------------------

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  name text not null,
  role text not null,
  avatar_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),

  constraint team_members_name_length check (char_length(btrim(name)) between 1 and 60),
  constraint team_members_role_length check (char_length(btrim(role)) between 1 and 40)
);

create index team_members_company_id_idx on public.team_members (company_id, sort_order);

-- -----------------------------------------------------------------------------
-- Orders (single UF company per order)
-- -----------------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete restrict,
  buyer_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending',
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text,
  delivery_method text not null default 'pickup',
  shipping_address text,
  shipping_postal_code text,
  shipping_city text,
  note text,
  subtotal_sek integer not null,
  shipping_sek integer not null default 0,
  total_sek integer not null,
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  paid_at timestamptz,
  shipped_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint orders_stripe_checkout_session_id_key unique (stripe_checkout_session_id),
  constraint orders_status_check check (status in ('pending', 'paid', 'shipped', 'cancelled')),
  constraint orders_delivery_method_check check (delivery_method in ('shipping', 'pickup')),
  constraint orders_amounts_check check (
    subtotal_sek >= 0 and shipping_sek >= 0 and total_sek = subtotal_sek + shipping_sek
  ),
  constraint orders_buyer_name_length check (char_length(btrim(buyer_name)) between 2 and 100),
  constraint orders_buyer_email_format check (buyer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint orders_note_length check (note is null or char_length(note) <= 1000),
  constraint orders_shipping_address_required check (
    delivery_method <> 'shipping'
    or (shipping_address is not null and shipping_postal_code is not null and shipping_city is not null)
  )
);

create index orders_company_status_idx on public.orders (company_id, status, created_at desc);
create index orders_buyer_id_idx on public.orders (buyer_id);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  product_type text not null default 'product',
  unit_price_sek integer not null,
  quantity integer not null,
  created_at timestamptz not null default now(),

  constraint order_items_unit_price_non_negative check (unit_price_sek >= 0),
  constraint order_items_quantity_range check (quantity between 1 and 99),
  constraint order_items_product_type_check check (product_type in ('product', 'service'))
);

create index order_items_order_id_idx on public.order_items (order_id);

-- Which status changes are allowed, and by whom. API roles (UF owners via
-- RLS) may only mark paid orders as shipped; everything else happens in
-- privileged code (Stripe webhook, place_order/cancel_order functions).
create or replace function public.order_status_transition_allowed(
  p_from text,
  p_to text,
  p_privileged boolean
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_from = p_to then true
    when p_privileged then (p_from, p_to) in (
      ('pending', 'paid'),
      ('pending', 'cancelled'),
      ('paid', 'shipped'),
      ('paid', 'cancelled')
    )
    else (p_from, p_to) in (
      ('paid', 'shipped')
    )
  end;
$$;

-- Guards every order update: owners may only change the status (according to
-- the rules above); timestamps are filled in automatically.
create or replace function public.guard_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_privileged boolean := not public.is_api_role();
  v_mutable constant text[] := array['status', 'paid_at', 'shipped_at', 'cancelled_at', 'updated_at'];
begin
  if not v_privileged
     and (to_jsonb(new) - v_mutable) is distinct from (to_jsonb(old) - v_mutable) then
    raise exception 'Endast orderstatus kan ändras.' using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not public.order_status_transition_allowed(old.status, new.status, v_privileged) then
      raise exception 'Ogiltig statusändring: % → %.', old.status, new.status using errcode = '22023';
    end if;

    if new.status = 'paid' then
      new.paid_at := coalesce(new.paid_at, now());
    elsif new.status = 'shipped' then
      new.shipped_at := coalesce(new.shipped_at, now());
    elsif new.status = 'cancelled' then
      new.cancelled_at := coalesce(new.cancelled_at, now());
    end if;
  end if;

  return new;
end;
$$;

create trigger orders_guard_update
  before update on public.orders
  for each row execute function public.guard_order_update();

-- -----------------------------------------------------------------------------
-- Messages ("Kontakta / Beställ")
-- -----------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  sender_name text not null,
  sender_email text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),

  constraint messages_sender_name_length check (char_length(btrim(sender_name)) between 1 and 80),
  constraint messages_sender_email_format check (sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint messages_body_length check (char_length(btrim(body)) between 1 and 2000)
);

create index messages_company_id_idx on public.messages (company_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Order functions (Stripe checkout)
-- -----------------------------------------------------------------------------

-- Creates an order atomically: validates the company and every product,
-- takes prices from the database (never from the client), reserves stock and
-- returns {order_id, total_sek, status}. Called from /api/stripe/checkout.
create or replace function public.place_order(
  p_company_id uuid,
  p_items jsonb,
  p_customer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company public.uf_companies%rowtype;
  v_product public.products%rowtype;
  v_line record;
  v_order_id uuid := gen_random_uuid();
  v_ids uuid[] := '{}';
  v_qty integer[] := '{}';
  v_prices integer[] := '{}';
  v_names text[] := '{}';
  v_types text[] := '{}';
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_has_physical boolean := false;
  v_name text := btrim(coalesce(p_customer ->> 'name', ''));
  v_email text := lower(btrim(coalesce(p_customer ->> 'email', '')));
  v_delivery text := coalesce(p_customer ->> 'delivery_method', 'pickup');
  i integer;
begin
  select * into v_company
  from public.uf_companies
  where id = p_company_id and is_published;
  if not found then
    raise exception 'UF-företaget finns inte eller är inte publicerat.' using errcode = 'P0002';
  end if;

  if v_company.stripe_account_id is null or not v_company.stripe_charges_enabled then
    raise exception 'Kortbetalning är inte aktiverad för det här UF-företaget.' using errcode = 'P0001';
  end if;

  if char_length(v_name) < 2 then
    raise exception 'Ange ditt namn.' using errcode = '22023';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Ange en giltig e-postadress.' using errcode = '22023';
  end if;
  if v_delivery not in ('shipping', 'pickup') then
    raise exception 'Ogiltigt leveranssätt.' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Varukorgen är tom.' using errcode = '22023';
  end if;

  -- Lock products in a stable order to avoid deadlocks between buyers.
  for v_line in
    select (e ->> 'product_id')::uuid as product_id,
           sum((e ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as e
    group by 1
    order by 1
  loop
    if v_line.quantity is null or v_line.quantity < 1 or v_line.quantity > 99 then
      raise exception 'Ogiltigt antal i varukorgen.' using errcode = '22023';
    end if;

    select * into v_product
    from public.products
    where id = v_line.product_id and company_id = p_company_id and is_active
    for update;
    if not found then
      raise exception 'En vara i varukorgen finns inte längre.' using errcode = 'P0002';
    end if;
    if v_product.stock is not null and v_product.stock < v_line.quantity then
      raise exception 'Det finns bara % st kvar av "%".', v_product.stock, v_product.name using errcode = 'P0001';
    end if;

    v_ids := v_ids || v_product.id;
    v_qty := v_qty || v_line.quantity;
    v_prices := v_prices || v_product.price_sek;
    v_names := v_names || v_product.name;
    v_types := v_types || v_product.type;
    v_subtotal := v_subtotal + v_product.price_sek * v_line.quantity;
    v_has_physical := v_has_physical or v_product.type = 'product';
  end loop;

  -- Services only: nothing to ship.
  if not v_has_physical then
    v_delivery := 'pickup';
  end if;

  if v_delivery = 'shipping' then
    if coalesce(btrim(p_customer ->> 'address'), '') = ''
       or coalesce(btrim(p_customer ->> 'postal_code'), '') = ''
       or coalesce(btrim(p_customer ->> 'city'), '') = '' then
      raise exception 'Fyll i leveransadress, postnummer och ort.' using errcode = '22023';
    end if;
    v_shipping := v_company.shipping_fee_sek;
  end if;

  insert into public.orders (
    id, company_id, buyer_id, status, buyer_name, buyer_email, buyer_phone,
    delivery_method, shipping_address, shipping_postal_code, shipping_city, note,
    subtotal_sek, shipping_sek, total_sek
  ) values (
    v_order_id, p_company_id, auth.uid(), 'pending', v_name, v_email,
    nullif(btrim(p_customer ->> 'phone'), ''),
    v_delivery,
    case when v_delivery = 'shipping' then btrim(p_customer ->> 'address') end,
    case when v_delivery = 'shipping' then btrim(p_customer ->> 'postal_code') end,
    case when v_delivery = 'shipping' then btrim(p_customer ->> 'city') end,
    nullif(btrim(p_customer ->> 'note'), ''),
    v_subtotal, v_shipping, v_subtotal + v_shipping
  );

  for i in 1 .. coalesce(array_length(v_ids, 1), 0) loop
    insert into public.order_items (order_id, product_id, product_name, product_type, unit_price_sek, quantity)
    values (v_order_id, v_ids[i], v_names[i], v_types[i], v_prices[i], v_qty[i]);

    update public.products
    set stock = stock - v_qty[i]
    where id = v_ids[i] and stock is not null;
  end loop;

  return jsonb_build_object(
    'order_id', v_order_id,
    'total_sek', v_subtotal + v_shipping,
    'status', 'pending'
  );
end;
$$;

-- Cancels an unpaid order and puts the reserved stock back. Used by the
-- Stripe webhook when a Checkout Session expires (service role).
create or replace function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Behörighet saknas.' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Ordern finns inte.' using errcode = 'P0002';
  end if;
  if v_order.status <> 'pending' then
    raise exception 'Endast obetalda ordrar kan avbrytas.' using errcode = 'P0001';
  end if;

  update public.orders set status = 'cancelled' where id = p_order_id;

  update public.products p
  set stock = p.stock + oi.quantity
  from public.order_items oi
  where oi.order_id = p_order_id
    and oi.product_id = p.id
    and p.stock is not null;

  return jsonb_build_object('order_id', p_order_id, 'status', 'cancelled');
end;
$$;

-- Minimal, non-personal order summary for the buyer's receipt page.
-- Knowing the (unguessable) order UUID is the capability to read it.
create or replace function public.get_order_public(p_order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'status', o.status,
    'subtotal_sek', o.subtotal_sek,
    'shipping_sek', o.shipping_sek,
    'total_sek', o.total_sek,
    'delivery_method', o.delivery_method,
    'created_at', o.created_at,
    'paid_at', o.paid_at,
    'company', jsonb_build_object(
      'id', c.id,
      'slug', c.slug,
      'name', c.name,
      'logo_url', c.logo_url,
      'contact_email', c.contact_email
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_id', oi.product_id,
        'name', oi.product_name,
        'unit_price_sek', oi.unit_price_sek,
        'quantity', oi.quantity
      ) order by oi.created_at, oi.product_name)
      from public.order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  join public.uf_companies c on c.id = o.company_id
  where o.id = p_order_id;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.uf_companies enable row level security;
alter table public.products enable row level security;
alter table public.team_members enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.messages enable row level security;

-- uf_companies
create policy "Publicerade UF-företag är synliga för alla"
  on public.uf_companies for select
  to anon, authenticated
  using (is_published or owner_id = (select auth.uid()));

create policy "Inloggade kan skapa sitt UF-företag"
  on public.uf_companies for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Ägare kan uppdatera sitt UF-företag"
  on public.uf_companies for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Ägare kan ta bort sitt UF-företag"
  on public.uf_companies for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- products
create policy "Aktiva produkter hos publicerade UF-företag är synliga"
  on public.products for select
  to anon, authenticated
  using (
    (
      is_active
      and exists (
        select 1 from public.uf_companies c
        where c.id = products.company_id and c.is_published
      )
    )
    or public.is_company_owner(company_id)
  );

create policy "Ägare kan skapa produkter"
  on public.products for insert
  to authenticated
  with check (public.is_company_owner(company_id));

create policy "Ägare kan uppdatera produkter"
  on public.products for update
  to authenticated
  using (public.is_company_owner(company_id))
  with check (public.is_company_owner(company_id));

create policy "Ägare kan ta bort produkter"
  on public.products for delete
  to authenticated
  using (public.is_company_owner(company_id));

-- team_members
create policy "Teamet hos publicerade UF-företag är synligt"
  on public.team_members for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.uf_companies c
      where c.id = team_members.company_id and c.is_published
    )
    or public.is_company_owner(company_id)
  );

create policy "Ägare kan hantera teamet"
  on public.team_members for all
  to authenticated
  using (public.is_company_owner(company_id))
  with check (public.is_company_owner(company_id));

-- orders: created through place_order(); owners see and update their own
create policy "UF-ägare ser sitt företags ordrar"
  on public.orders for select
  to authenticated
  using (public.is_company_owner(company_id));

create policy "Köpare ser sina egna ordrar"
  on public.orders for select
  to authenticated
  using (buyer_id = (select auth.uid()));

create policy "UF-ägare kan uppdatera status på sina ordrar"
  on public.orders for update
  to authenticated
  using (public.is_company_owner(company_id))
  with check (public.is_company_owner(company_id));

-- order_items: read-only for owner and buyer
create policy "Orderrader är synliga för ägare och köpare"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (public.is_company_owner(o.company_id) or o.buyer_id = (select auth.uid()))
    )
  );

-- messages
create policy "Alla kan skicka meddelanden till publicerade UF-företag"
  on public.messages for insert
  to anon, authenticated
  with check (
    is_read = false
    and exists (
      select 1 from public.uf_companies c
      where c.id = messages.company_id and c.is_published
    )
  );

create policy "Ägare läser sina meddelanden"
  on public.messages for select
  to authenticated
  using (public.is_company_owner(company_id));

create policy "Ägare markerar meddelanden som lästa"
  on public.messages for update
  to authenticated
  using (public.is_company_owner(company_id))
  with check (public.is_company_owner(company_id));

create policy "Ägare tar bort meddelanden"
  on public.messages for delete
  to authenticated
  using (public.is_company_owner(company_id));

-- -----------------------------------------------------------------------------
-- Function privileges (functions are executable by PUBLIC by default)
-- -----------------------------------------------------------------------------

revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.protect_company_columns() from public, anon, authenticated;
revoke execute on function public.guard_order_update() from public, anon, authenticated;
revoke execute on function public.cancel_order(uuid) from public, anon, authenticated;

-- Called from the orders guard trigger, which runs with the caller's privileges.
grant execute on function public.is_api_role() to anon, authenticated, service_role;
grant execute on function public.order_status_transition_allowed(text, text, boolean) to anon, authenticated, service_role;
grant execute on function public.is_company_owner(uuid) to anon, authenticated, service_role;
grant execute on function public.place_order(uuid, jsonb, jsonb) to anon, authenticated, service_role;
grant execute on function public.cancel_order(uuid) to service_role;
grant execute on function public.get_order_public(uuid) to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Storage: public bucket for logos, covers and product photos.
-- Files live under "<auth.uid()>/<file>", so users can only write their own.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uf-media', 'uf-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "UF-media: inloggade laddar upp i egen mapp"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'uf-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "UF-media: inloggade ändrar egna filer"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'uf-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "UF-media: inloggade tar bort egna filer"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'uf-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

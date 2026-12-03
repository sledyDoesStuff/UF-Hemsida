-- =============================================================================
-- 002_swish_fallback.sql
-- Dual checkout: Stripe Connect (Card & Klarna) + Swish fallback.
--
-- Stripe requires the account holder to be 18+. Many UF students are younger,
-- so a UF company can instead (or additionally) accept Swish payments straight
-- to its own Swish number. Swish orders are created as `pending_swish` with a
-- short unique reference (e.g. UF-4821) that the buyer types as the Swish
-- message. The UF company confirms the payment manually in the dashboard.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- uf_companies: Swish settings
-- -----------------------------------------------------------------------------

alter table public.uf_companies
  add column swish_enabled boolean not null default false,
  add column swish_number text,
  add column swish_recipient_name text;

alter table public.uf_companies
  -- 123-number ("123 456 78 90") or Swedish mobile number ("070-123 45 67").
  add constraint uf_companies_swish_number_format check (
    swish_number is null
    or regexp_replace(swish_number, '[\s-]', '', 'g') ~ '^(123\d{7}|07\d{8})$'
  ),
  add constraint uf_companies_swish_recipient_length check (
    swish_recipient_name is null or char_length(btrim(swish_recipient_name)) between 2 and 80
  ),
  add constraint uf_companies_swish_enabled_requires_details check (
    not swish_enabled or (swish_number is not null and swish_recipient_name is not null)
  );

-- -----------------------------------------------------------------------------
-- orders: payment method, Swish reference and the new pending_swish status
-- -----------------------------------------------------------------------------

alter table public.orders
  add column payment_method text not null default 'stripe',
  add column swish_reference text,
  -- Set when the buyer taps "Jag har swishat" (informational for the seller).
  add column buyer_confirmed_at timestamptz;

alter table public.orders
  drop constraint orders_status_check;

alter table public.orders
  add constraint orders_status_check check (
    status in ('pending', 'pending_swish', 'paid', 'shipped', 'cancelled')
  ),
  add constraint orders_payment_method_check check (payment_method in ('stripe', 'swish')),
  add constraint orders_swish_reference_key unique (swish_reference),
  add constraint orders_swish_reference_format check (
    swish_reference is null or swish_reference ~ '^UF-[0-9]{4,6}$'
  ),
  add constraint orders_swish_requires_reference check (
    payment_method <> 'swish' or swish_reference is not null
  ),
  add constraint orders_status_matches_method check (
    (status <> 'pending_swish' or payment_method = 'swish')
    and (status <> 'pending' or payment_method = 'stripe')
  );

create index orders_pending_swish_idx
  on public.orders (company_id, created_at desc)
  where status = 'pending_swish';

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.company_accepts_swish(p_company_id uuid)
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
      and c.is_published
      and c.swish_enabled
      and c.swish_number is not null
  );
$$;

-- Status rules v2. UF owners (API role, via RLS) may now confirm a received
-- Swish payment (pending_swish → paid) and ship paid orders. Cancelling goes
-- through cancel_order() so reserved stock is always restored.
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
      ('pending_swish', 'paid'),
      ('pending_swish', 'cancelled'),
      ('paid', 'shipped'),
      ('paid', 'cancelled')
    )
    else (p_from, p_to) in (
      ('pending_swish', 'paid'),
      ('paid', 'shipped')
    )
  end;
$$;

-- -----------------------------------------------------------------------------
-- place_order v2: Stripe or Swish
-- -----------------------------------------------------------------------------

drop function if exists public.place_order(uuid, jsonb, jsonb);

-- Creates an order atomically for ONE UF company:
--   * validates that the company accepts the chosen payment method
--   * takes prices from the database (never from the client)
--   * locks and reserves stock
--   * for Swish: status `pending_swish` + unique reference "UF-1234"
--   * for Stripe: status `pending` (paid by the webhook)
-- Returns {order_id, status, total_sek, swish_reference}.
create or replace function public.place_order(
  p_company_id uuid,
  p_payment_method text,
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
  v_status text;
  v_reference text;
  v_attempt integer := 0;
  v_digits integer;
  v_name text := btrim(coalesce(p_customer ->> 'name', ''));
  v_email text := lower(btrim(coalesce(p_customer ->> 'email', '')));
  v_delivery text := coalesce(p_customer ->> 'delivery_method', 'pickup');
  i integer;
begin
  if p_payment_method is null or p_payment_method not in ('stripe', 'swish') then
    raise exception 'Ogiltigt betalsätt.' using errcode = '22023';
  end if;

  select * into v_company
  from public.uf_companies
  where id = p_company_id and is_published;
  if not found then
    raise exception 'UF-företaget finns inte eller är inte publicerat.' using errcode = 'P0002';
  end if;

  if p_payment_method = 'stripe'
     and (v_company.stripe_account_id is null or not v_company.stripe_charges_enabled) then
    raise exception 'Kortbetalning är inte aktiverad för det här UF-företaget.' using errcode = 'P0001';
  end if;
  if p_payment_method = 'swish'
     and not (v_company.swish_enabled and v_company.swish_number is not null) then
    raise exception 'Swish är inte aktiverat för det här UF-företaget.' using errcode = 'P0001';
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

  if p_payment_method = 'swish' then
    v_status := 'pending_swish';
    -- "UF-" + 4 digits; widen to 5–6 digits only if the 4-digit space is crowded.
    loop
      v_attempt := v_attempt + 1;
      v_digits := case when v_attempt <= 25 then 4 when v_attempt <= 50 then 5 else 6 end;
      v_reference := 'UF-' || (
        power(10, v_digits - 1)::bigint
        + floor(random() * 9 * power(10, v_digits - 1))::bigint
      )::text;
      exit when not exists (
        select 1 from public.orders o where o.swish_reference = v_reference
      );
      if v_attempt >= 75 then
        raise exception 'Kunde inte skapa en unik Swish-referens. Försök igen.' using errcode = 'P0001';
      end if;
    end loop;
  else
    v_status := 'pending';
    v_reference := null;
  end if;

  insert into public.orders (
    id, company_id, buyer_id, status, payment_method, swish_reference,
    buyer_name, buyer_email, buyer_phone,
    delivery_method, shipping_address, shipping_postal_code, shipping_city, note,
    subtotal_sek, shipping_sek, total_sek
  ) values (
    v_order_id, p_company_id, auth.uid(), v_status, p_payment_method, v_reference,
    v_name, v_email, nullif(btrim(p_customer ->> 'phone'), ''),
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
    'status', v_status,
    'total_sek', v_subtotal + v_shipping,
    'swish_reference', v_reference
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- cancel_order v2: "Avbryt / Ej betald" for Swish orders + Stripe expiry
-- -----------------------------------------------------------------------------

create or replace function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_is_service boolean := coalesce(auth.jwt() ->> 'role', '') = 'service_role';
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Ordern finns inte.' using errcode = 'P0002';
  end if;

  if not v_is_service then
    if not public.is_company_owner(v_order.company_id) then
      raise exception 'Du har inte behörighet att avbryta den här ordern.' using errcode = '42501';
    end if;
    -- Unfinished card payments are released automatically when the Stripe
    -- Checkout Session expires; owners cancel Swish orders only.
    if v_order.payment_method <> 'swish' then
      raise exception 'Kortordrar avbryts automatiskt om betalningen inte slutförs.' using errcode = 'P0001';
    end if;
  end if;

  if v_order.status not in ('pending', 'pending_swish') then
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

-- -----------------------------------------------------------------------------
-- Buyer-facing helpers for /kassa/swish/[orderId]
-- -----------------------------------------------------------------------------

-- Receipt / payment details. Swish fields are included only while the order
-- is a Swish order, so the payment box can show number, amount and message.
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
    'payment_method', o.payment_method,
    'swish_reference', o.swish_reference,
    'buyer_confirmed_at', o.buyer_confirmed_at,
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
      'contact_email', c.contact_email,
      'swish_number', case when o.payment_method = 'swish' then c.swish_number end,
      'swish_recipient_name', case when o.payment_method = 'swish' then c.swish_recipient_name end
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

-- "Jag har swishat": lets the seller know the buyer says the payment is sent.
create or replace function public.mark_swish_sent(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
  set buyer_confirmed_at = coalesce(buyer_confirmed_at, now())
  where id = p_order_id
    and payment_method = 'swish'
    and status = 'pending_swish';
  return found;
end;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

-- Buyers (guests or logged in) may only ever create *unpaid Swish* orders for
-- a UF company that has Swish turned on. The checkout API route goes through
-- place_order(), which applies the same rules and also prices the order and
-- reserves stock atomically.
create policy "Köpare kan skapa väntande Swish-ordrar"
  on public.orders for insert
  to anon, authenticated
  with check (
    payment_method = 'swish'
    and status = 'pending_swish'
    and swish_reference is not null
    and paid_at is null
    and shipped_at is null
    and cancelled_at is null
    and buyer_confirmed_at is null
    and stripe_checkout_session_id is null
    and stripe_payment_intent_id is null
    and (buyer_id is null or buyer_id = (select auth.uid()))
    and public.company_accepts_swish(company_id)
  );

-- Owners already have SELECT and UPDATE on their company's orders (001). With
-- the v2 transition rules above they can now confirm incoming Swish payments
-- ("Bekräfta mottagen Swish": pending_swish → paid). The guard trigger keeps
-- every other column read-only for them.

-- -----------------------------------------------------------------------------
-- Function privileges
-- -----------------------------------------------------------------------------

revoke execute on function public.cancel_order(uuid) from public, anon;

grant execute on function public.company_accepts_swish(uuid) to anon, authenticated, service_role;
grant execute on function public.place_order(uuid, text, jsonb, jsonb) to anon, authenticated, service_role;
grant execute on function public.cancel_order(uuid) to authenticated, service_role;
grant execute on function public.get_order_public(uuid) to anon, authenticated, service_role;
grant execute on function public.mark_swish_sent(uuid) to anon, authenticated, service_role;

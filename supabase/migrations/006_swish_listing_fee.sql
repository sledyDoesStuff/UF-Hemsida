-- =============================================================================
-- 006_swish_listing_fee.sql
-- Paying the registration fee with Swish straight to the people running
-- UF-Torget, approved by hand.
--
--   1. The UF company swishes the fee to the platform's Swish number with a
--      reference code (UFT-XXXXXX) and presses "Vi har swishat".
--      → a pending request.
--   2. An admin (ADMIN_EMAILS) checks the Swish app and approves it
--      → record_listing_fee() publishes the shop, or rejects it with a note
--      → the company can try again.
--
-- Everything is written by trusted server code with the service role. Owners
-- only read their own requests (status on /dashboard/abonnemang).
-- =============================================================================

create table public.fee_swish_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.uf_companies (id) on delete cascade,
  -- Shown in the Swish message so the payment can be matched to the company.
  reference text not null,
  amount_sek integer not null,
  -- The name (or number) the payment came from, as given by the company.
  payer_name text,
  status text not null default 'pending',
  -- Why it was rejected, shown to the company.
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,

  constraint fee_swish_requests_status_check check (status in ('pending', 'approved', 'rejected')),
  constraint fee_swish_requests_amount_positive check (amount_sek > 0),
  constraint fee_swish_requests_reference_format check (reference ~ '^[A-Z0-9-]{3,20}$'),
  constraint fee_swish_requests_payer_length check (payer_name is null or char_length(btrim(payer_name)) between 1 and 80),
  constraint fee_swish_requests_note_length check (note is null or char_length(note) <= 300),
  constraint fee_swish_requests_decided check ((status = 'pending') = (decided_at is null))
);

-- At most one request waiting per company.
create unique index fee_swish_requests_one_pending_idx
  on public.fee_swish_requests (company_id)
  where status = 'pending';

create index fee_swish_requests_company_idx on public.fee_swish_requests (company_id, created_at desc);
create index fee_swish_requests_status_idx on public.fee_swish_requests (status, created_at);

alter table public.fee_swish_requests enable row level security;

revoke insert, update, delete, truncate on public.fee_swish_requests from anon, authenticated;

create policy "Ägare ser sina Swish-avgifter"
  on public.fee_swish_requests for select
  to authenticated
  using (public.is_company_owner(company_id));

-- -----------------------------------------------------------------------------
-- "Vi har swishat"
-- -----------------------------------------------------------------------------

create or replace function public.submit_fee_swish_request(
  p_company_id uuid,
  p_amount_sek integer,
  p_reference text,
  p_payer_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paid_at timestamptz;
  v_id uuid;
begin
  -- Locks the company row: serialises submissions and approvals for it.
  select c.listing_fee_paid_at into v_paid_at
  from public.uf_companies c
  where c.id = p_company_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'UF-företaget hittades inte.';
  end if;
  if v_paid_at is not null then
    raise exception using errcode = 'P0001', message = 'Registreringsavgiften är redan betald.';
  end if;
  if exists (
    select 1 from public.fee_swish_requests r
    where r.company_id = p_company_id and r.status = 'pending'
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'Ni har redan en Swish-betalning som väntar på godkännande.';
  end if;

  insert into public.fee_swish_requests (company_id, reference, amount_sek, payer_name)
  values (p_company_id, p_reference, p_amount_sek, nullif(btrim(p_payer_name), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Admin: approve (publishes the shop) or reject
-- -----------------------------------------------------------------------------

create or replace function public.approve_fee_swish_request(p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.fee_swish_requests%rowtype;
  v_paid_at timestamptz;
begin
  select * into v_request from public.fee_swish_requests where id = p_request_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Swish-betalningen hittades inte.';
  end if;

  select c.listing_fee_paid_at into v_paid_at
  from public.uf_companies c
  where c.id = v_request.company_id
  for update;

  -- Re-read under the company lock (a second admin may have been quicker).
  select * into v_request from public.fee_swish_requests where id = p_request_id for update;
  if v_request.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'Swish-betalningen är redan hanterad.';
  end if;
  if v_paid_at is not null then
    raise exception using
      errcode = 'P0001',
      message = 'Avgiften är redan betald på annat sätt. Avvisa Swish-betalningen och swisha tillbaka pengarna.';
  end if;

  update public.fee_swish_requests
  set status = 'approved', decided_at = now()
  where id = p_request_id;

  perform public.record_listing_fee(
    v_request.company_id,
    v_request.amount_sek,
    'swish:' || v_request.id::text,
    null
  );
  return v_request.company_id;
end;
$$;

create or replace function public.reject_fee_swish_request(p_request_id uuid, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id uuid;
begin
  update public.fee_swish_requests
  set status = 'rejected',
      note = nullif(btrim(p_note), ''),
      decided_at = now()
  where id = p_request_id and status = 'pending'
  returning company_id into v_company_id;

  if not found then
    if exists (select 1 from public.fee_swish_requests where id = p_request_id) then
      raise exception using errcode = 'P0001', message = 'Swish-betalningen är redan hanterad.';
    end if;
    raise exception using errcode = 'P0002', message = 'Swish-betalningen hittades inte.';
  end if;
  return v_company_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges: trusted server code only
-- -----------------------------------------------------------------------------

revoke all on function public.submit_fee_swish_request(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.approve_fee_swish_request(uuid) from public, anon, authenticated;
revoke all on function public.reject_fee_swish_request(uuid, text) from public, anon, authenticated;

grant execute on function public.submit_fee_swish_request(uuid, integer, text, text) to service_role;
grant execute on function public.approve_fee_swish_request(uuid) to service_role;
grant execute on function public.reject_fee_swish_request(uuid, text) to service_role;

-- =============================================================================
-- 005: rate limits for anonymous actions (orders, contact messages).
--
-- Orders reserve stock, so a script that places thousands of unpaid Swish
-- orders could empty a shop. The app calls hit_rate_limit() with the service
-- role before placing an order or sending a message. Keys are
-- "<action>:<hashed IP>"; the IP itself is never stored. Rows are deleted as
-- soon as their window has passed (windows are at most one hour).
-- =============================================================================

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  expires_at timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start),
  constraint rate_limits_key_length check (char_length(key) <= 200)
);

create index rate_limits_expires_idx on public.rate_limits (expires_at);

-- No policies: only the service role (which bypasses RLS) can read or write.
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit for p_key in the current fixed window and returns true while
-- the count is within p_limit.
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_hits integer;
begin
  if p_key is null or p_limit < 1 or p_window_seconds < 1 or p_window_seconds > 3600 then
    raise exception 'invalid_rate_limit' using errcode = '22023';
  end if;

  delete from public.rate_limits where expires_at < now();

  v_window_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as r (key, window_start, expires_at, hits)
  values (p_key, v_window_start, v_window_start + make_interval(secs => p_window_seconds), 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

/**
 * Storefront statistics from the browser: one visit per shop and one click
 * per product, per tab session and day. No cookies, nothing personal – the
 * server only increments a daily counter (record_storefront_view).
 */
function once(key: string): boolean {
  try {
    const full = `uf-torget:${key}:${new Date().toDateString()}`;
    if (sessionStorage.getItem(full)) return false;
    sessionStorage.setItem(full, "1");
    return true;
  } catch {
    return true; // storage blocked – count it anyway
  }
}

function send(companyId: string, productId: string | null) {
  const body = JSON.stringify({ companyId, productId });
  if (navigator.sendBeacon?.("/api/stats/view", new Blob([body], { type: "application/json" }))) return;
  void fetch("/api/stats/view", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(
    () => undefined,
  );
}

export function trackStorefrontView(companyId: string) {
  if (once(`view:${companyId}`)) send(companyId, null);
}

export function trackProductClick(companyId: string, productId: string) {
  if (once(`click:${productId}`)) send(companyId, productId);
}

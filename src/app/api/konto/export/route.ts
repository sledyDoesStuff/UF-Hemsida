import { NextResponse } from "next/server";

import { data, getViewer } from "@/lib/data";

/** GET /api/konto/export – "Ladda ner mina uppgifter": the account and its orders as JSON. */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Du är utloggad. Logga in igen." }, { status: 401 });
  try {
    const [account, orders] = await Promise.all([data.getAccount(viewer), data.listBuyerOrders(viewer)]);
    const body = {
      exportedAt: new Date().toISOString(),
      account: {
        email: account.email,
        createdAt: account.createdAt,
        lastSignInAt: account.lastSignInAt,
        savedDetails: account.profile,
      },
      orders,
    };
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="uf-torget-mina-uppgifter.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[konto/export] failed", error);
    return NextResponse.json({ error: "Kunde inte hämta dina uppgifter." }, { status: 500 });
  }
}

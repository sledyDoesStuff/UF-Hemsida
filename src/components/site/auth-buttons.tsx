import Link from "next/link";
import { LayoutDashboard, ShieldCheck } from "lucide-react";

import { AccountMenu } from "@/components/site/account-menu";
import { Button } from "@/components/ui/button";
import { isAdminViewer } from "@/lib/admin";
import { data, getOwnCompany, getViewer } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

/** "Logga in / Registrera UF" – or the account menu (and the UF panel for owners) when signed in. */
export async function AuthButtons() {
  const viewer = await getViewer();
  const t = await getT();

  if (viewer) {
    const company = await getOwnCompany();
    return (
      <div className="flex items-center gap-1.5">
        {isAdminViewer(viewer) && <AdminButton />}
        {company && (
          <Button asChild variant="navy" className="hidden md:inline-flex">
            <Link href="/dashboard">
              <LayoutDashboard /> {t("Min UF-panel")}
            </Link>
          </Button>
        )}
        <AccountMenu email={viewer.email} hasCompany={Boolean(company)} />
      </div>
    );
  }

  return (
    <div className="hidden items-center gap-1 sm:flex">
      <Button asChild variant="ghost">
        <Link href="/logga-in">{t("Logga in")}</Link>
      </Button>
      <Button asChild>
        <Link href="/registrera">{t("Registrera UF")}</Link>
      </Button>
    </div>
  );
}

/** For the people running UF-Torget: Swish fees waiting for approval. Visible on phones too. */
async function AdminButton() {
  const t = await getT();
  let waiting = 0;
  try {
    waiting = (await data.listFeeSwishRequests({ handledLimit: 0 })).filter((r) => r.status === "pending").length;
  } catch {
    // The count is only a hint – the link still works.
  }
  return (
    <Button asChild variant="outline" className="relative">
      <Link href="/admin" aria-label={waiting ? t("Admin – {antal} väntar", { antal: waiting }) : t("Admin")}>
        <ShieldCheck /> <span className="hidden md:inline">{t("Admin")}</span>
        {waiting > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-sun-strong text-[11px] font-bold text-white">
            {waiting}
          </span>
        )}
      </Link>
    </Button>
  );
}

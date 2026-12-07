import Link from "next/link";
import { LayoutDashboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

/** "Logga in / Registrera UF" – or a shortcut to the dashboard when signed in. */
export async function AuthButtons() {
  const viewer = await getViewer();
  const t = await getT();

  if (viewer) {
    return (
      <Button asChild variant="navy" className="hidden sm:inline-flex">
        <Link href="/dashboard">
          <LayoutDashboard /> {t("Min UF-panel")}
        </Link>
      </Button>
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

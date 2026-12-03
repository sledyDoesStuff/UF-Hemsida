import Link from "next/link";
import { LayoutDashboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/data";

/** "Logga in / Registrera UF" – or a shortcut to the dashboard when signed in. */
export async function AuthButtons() {
  const viewer = await getViewer();

  if (viewer) {
    return (
      <Button asChild variant="navy" className="hidden sm:inline-flex">
        <Link href="/dashboard">
          <LayoutDashboard /> Min UF-panel
        </Link>
      </Button>
    );
  }

  return (
    <div className="hidden items-center gap-1 sm:flex">
      <Button asChild variant="ghost">
        <Link href="/logga-in">Logga in</Link>
      </Button>
      <Button asChild>
        <Link href="/registrera">Registrera UF</Link>
      </Button>
    </div>
  );
}

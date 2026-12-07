import Link from "next/link";
import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="container-page flex flex-col items-center gap-5 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-sun-soft text-sun-strong">
        <Compass className="size-7" aria-hidden />
      </span>
      <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">404</p>
      <h1 className="text-3xl font-extrabold tracking-tight">{t("Sidan finns inte")}</h1>
      <p className="max-w-md text-muted-foreground">{t("Länken kan vara gammal eller felstavad. Prova att börja om från startsidan.")}</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/">{t("Till startsidan")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/utforska">{t("Utforska UF-företag")}</Link>
        </Button>
      </div>
    </div>
  );
}

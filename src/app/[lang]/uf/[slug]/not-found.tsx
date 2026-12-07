import Link from "next/link";
import { Store } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function CompanyNotFound() {
  const t = await getT();
  return (
    <div className="container-page flex flex-col items-center gap-5 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
        <Store className="size-7" aria-hidden />
      </span>
      <h1 className="text-3xl font-extrabold tracking-tight">{t("UF-företaget hittades inte")}</h1>
      <p className="max-w-md text-muted-foreground">
        {t("Butiken kan ha bytt namn, avpublicerats eller avslutat sitt UF-år. Hitta fler UF-företag på marknadsplatsen.")}
      </p>
      <Button asChild size="lg">
        <Link href="/utforska?visa=foretag">{t("Utforska UF-företag")}</Link>
      </Button>
    </div>
  );
}

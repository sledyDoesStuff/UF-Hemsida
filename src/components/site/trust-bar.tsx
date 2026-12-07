import Link from "next/link";
import { BadgeCheck } from "lucide-react";

import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { getT } from "@/lib/i18n/server";

export async function TrustBar() {
  const t = await getT();
  return (
    <div className="bg-navy text-navy-foreground">
      <div className="container-page flex min-h-9 items-center justify-center gap-2 py-1.5 text-center text-xs font-medium sm:text-[13px]">
        <BadgeCheck className="size-4 shrink-0 text-emerald-300" aria-hidden />
        <p>
          {t("Alla företag på UF-Torget är registrerade UF-företag för läsåret {år}.", { år: CURRENT_SCHOOL_YEAR })}{" "}
          <Link href="/om#trygghet" className="font-semibold text-emerald-300 underline-offset-4 hover:underline">
            {t("Så funkar det")}
          </Link>
        </p>
      </div>
    </div>
  );
}

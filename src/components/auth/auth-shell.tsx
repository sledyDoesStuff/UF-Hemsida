import { BadgeCheck, CreditCard, Eye, Package, Smartphone, Zap } from "lucide-react";

import { LogoMark } from "@/components/site/logo";
import { getT } from "@/lib/i18n/server";
import { LISTING_FEE_SEK } from "@/lib/plans";

export async function AuthShell({
  title,
  subtitle,
  audience = "uf",
  children,
}: {
  title: string;
  subtitle: React.ReactNode;
  /** "kund" shows what a customer account gives instead of the UF company pitch. */
  audience?: "uf" | "kund";
  children: React.ReactNode;
}) {
  const t = await getT();
  const pitch =
    audience === "kund" ? (
      <>
        <p className="text-3xl leading-tight font-extrabold tracking-tight">
          {t("Handla direkt från")} <span className="text-emerald-300">{t("Sveriges UF-företag.")}</span>
        </p>
        <ul className="grid gap-3 text-sm text-white/80">
          <li className="flex items-center gap-2">
            <Package className="size-4 text-emerald-300" aria-hidden /> {t("Alla dina beställningar på ett ställe")}
          </li>
          <li className="flex items-center gap-2">
            <Zap className="size-4 text-emerald-300" aria-hidden /> {t("Snabbare i kassan – vi fyller i dina uppgifter")}
          </li>
          <li className="flex items-center gap-2">
            <CreditCard className="size-4 text-emerald-300" aria-hidden /> {t("Betala med kort, Klarna eller Swish")}
          </li>
          <li className="flex items-center gap-2">
            <BadgeCheck className="size-4 text-emerald-300" aria-hidden /> {t("Bara registrerade UF-företag")}
          </li>
        </ul>
      </>
    ) : (
      <>
        <p className="text-3xl leading-tight font-extrabold tracking-tight">
          {t("Er butik. Era kunder.")} <span className="text-emerald-300">{t("Ert UF-år.")}</span>
        </p>
        <ul className="grid gap-3 text-sm text-white/80">
          <li className="flex items-center gap-2">
            <Eye className="size-4 text-emerald-300" aria-hidden /> {t("Live-förhandsvisning innan ni publicerar")}
          </li>
          <li className="flex items-center gap-2">
            <CreditCard className="size-4 text-emerald-300" aria-hidden /> {t("Kort & Klarna via Stripe (18+)")}
          </li>
          <li className="flex items-center gap-2">
            <Smartphone className="size-4 text-emerald-300" aria-hidden /> {t("Swish för UF-företag under 18")}
          </li>
          <li className="flex items-center gap-2">
            <BadgeCheck className="size-4 text-emerald-300" aria-hidden />{" "}
            {t("{avgift} kr en gång per läsår – Plus om ni vill mer", { avgift: LISTING_FEE_SEK })}
          </li>
        </ul>
      </>
    );
  return (
    <div className="container-page py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border bg-card shadow-xl shadow-emerald-950/5 lg:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-navy p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-emerald-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <LogoMark />
            <span className="text-lg font-extrabold">UF-Torget</span>
          </div>
          <div className="relative space-y-4">{pitch}</div>
          <p className="relative text-xs text-white/50">
            {audience === "kund"
              ? t("Kontot är gratis och du kan ta bort det när du vill.")
              : t("Ett konto per UF-företag – dela inloggningen inom teamet.")}
          </p>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <div className="mt-2 text-muted-foreground">{subtitle}</div>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

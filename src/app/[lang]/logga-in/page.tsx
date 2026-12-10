import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Plus, ShoppingBag, Sparkles } from "lucide-react";

import { demoCustomerSignInAction, demoSignInAction, demoSignUpAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/auth-forms";
import { CompanyLogo } from "@/components/marketplace/media-image";
import { PaymentBadges } from "@/components/marketplace/payment-badges";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOwnCompany, getViewer } from "@/lib/data";
import { demoAccounts } from "@/lib/data/demo-backend";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Logga in"),
    robots: { index: false },
  };
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/logga-in">) {
  const demo = isDemoMode();
  const t = await getT();
  return (
    <AuthShell
      title={t("Logga in")}
      subtitle={demo ? t("Demoläge: logga in som kund eller som ett exempelföretag.") : t("Välkommen tillbaka till UF-Torget.")}
    >
      <Suspense fallback={<Skeleton className="h-72 rounded-3xl" />}>
        <LoginContent searchParams={searchParams} demo={demo} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginContent({
  searchParams,
  demo,
}: {
  searchParams: PageProps<"/[lang]/logga-in">["searchParams"];
  demo: boolean;
}) {
  const query = await searchParams;
  // Without ?next= the sign-in decides: customers to "Mitt konto", UF owners to the panel.
  const next = typeof query.next === "string" && query.next ? safeNextPath(query.next) : "";
  if (await getViewer()) redirect(next || ((await getOwnCompany()) ? "/dashboard" : "/konto"));

  if (!demo) return <SignInForm next={next} linkError={query.fel === "lank"} signedOutEverywhere={query.utloggad === "alla"} />;

  await connection();
  const [accounts, t] = await Promise.all([demoAccounts(), getT()]);
  return (
    <div className="grid gap-5">
      <form action={demoCustomerSignInAction} className="grid">
        <Button type="submit" size="lg">
          <ShoppingBag /> {t("Logga in som kund (demo)")}
        </Button>
      </form>
      <p className="-mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("Eller som ett UF-företag")}</p>
      <ul className="grid gap-2.5">
        {accounts.map((account) => (
          <li key={account.ownerId}>
            <form action={demoSignInAction}>
              <input type="hidden" name="ownerId" value={account.ownerId} />
              <input type="hidden" name="next" value={next || "/dashboard"} />
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-2xl border bg-background p-3 text-left transition hover:border-brand hover:bg-brand-soft/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <CompanyLogo name={account.companyName} src={account.logoUrl} className="size-11 rounded-xl" sizes="44px" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{account.companyName}</span>
                  <span className="block text-xs text-muted-foreground">{account.city}</span>
                </span>
                <PaymentBadges acceptsStripe={account.acceptsStripe} acceptsSwish={account.acceptsSwish} className="justify-end" />
              </button>
            </form>
          </li>
        ))}
      </ul>
      <form action={demoSignUpAction} className="grid">
        <Button type="submit" variant="outline" size="lg">
          <Plus /> {t("Skapa ett nytt UF-företag (demo)")}
        </Button>
      </form>
      <p className="flex items-start gap-2 rounded-2xl bg-sun-soft p-3 text-xs text-amber-900">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t("Demoläget delas av alla besökare och exempelföretagen återställs en gång per dygn. Ditt eget demoföretag finns kvar i den här webbläsaren i 30 dagar. Koppla Supabase (se README) för riktiga konton.")}
      </p>
    </div>
  );
}

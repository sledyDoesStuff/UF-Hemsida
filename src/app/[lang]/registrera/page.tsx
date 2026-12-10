import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Rocket } from "lucide-react";

import { demoSignUpAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { ShopperSignUpLink, SignUpForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { LISTING_FEE_SEK } from "@/lib/plans";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Registrera ditt UF-företag"),
    description: t("Skapa ett konto och en butik för ert UF-företag. Registreringsavgift {avgift} kr per läsår.", { avgift: LISTING_FEE_SEK }),
  };
}

export default async function RegisterPage() {
  const demo = isDemoMode();
  const t = await getT();
  return (
    <AuthShell
      title={t("Registrera ditt UF-företag")}
      subtitle={t("Skapa ett konto – sedan guidar vi er genom profil, team och produkter med live-förhandsvisning.")}
    >
      <Suspense fallback={<Skeleton className="h-72 rounded-3xl" />}>
        <RegisterContent demo={demo} />
      </Suspense>
    </AuthShell>
  );
}

async function RegisterContent({ demo }: { demo: boolean }) {
  if (await getViewer()) redirect("/dashboard");
  if (!demo) return <SignUpForm />;
  const t = await getT();
  return (
    <div className="grid gap-4">
      <ShopperSignUpLink />
      <p className="rounded-2xl bg-sun-soft p-4 text-sm text-amber-900">
        <strong>{t("Demoläge:")}</strong> {t("inget konto behövs. Ni får ett tillfälligt demokonto och går direkt till onboardingen.")}
      </p>
      <form action={demoSignUpAction} className="grid">
        <Button type="submit" size="xl">
          <Rocket /> {t("Starta onboardingen")}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t("Vill du hellre testa ett färdigt företag?")}{" "}
        <Link href="/logga-in" className="font-semibold text-brand-strong hover:underline">
          {t("Logga in som exempelföretag")}
        </Link>
      </p>
    </div>
  );
}

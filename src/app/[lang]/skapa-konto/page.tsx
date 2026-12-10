import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShoppingBag } from "lucide-react";

import { demoCustomerSignInAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { CustomerSignUpForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Skapa konto"),
    description: t("Ett konto på UF-Torget sparar dina beställningar och fyller i kassan åt dig."),
  };
}

export default async function CustomerSignUpPage() {
  const demo = isDemoMode();
  const t = await getT();
  return (
    <AuthShell
      audience="kund"
      title={t("Skapa ett konto")}
      subtitle={t("Se dina beställningar på ett ställe och handla snabbare nästa gång.")}
    >
      <Suspense fallback={<Skeleton className="h-72 rounded-3xl" />}>
        <SignUpContent demo={demo} />
      </Suspense>
    </AuthShell>
  );
}

async function SignUpContent({ demo }: { demo: boolean }) {
  if (await getViewer()) redirect("/konto");
  if (!demo) return <CustomerSignUpForm />;
  const t = await getT();
  return (
    <div className="grid gap-4">
      <p className="rounded-2xl bg-sun-soft p-4 text-sm text-amber-900">
        <strong>{t("Demoläge:")}</strong> {t("inget lösenord behövs. Du får ett tillfälligt kundkonto i den här webbläsaren.")}
      </p>
      <form action={demoCustomerSignInAction} className="grid">
        <Button type="submit" size="xl">
          <ShoppingBag /> {t("Skapa ett kundkonto (demo)")}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t("Driver du ett UF-företag?")}{" "}
        <Link href="/registrera" className="font-semibold text-brand-strong hover:underline">
          {t("Registrera ert UF-företag")}
        </Link>
      </p>
    </div>
  );
}

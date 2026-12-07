import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Rocket } from "lucide-react";

import { demoSignUpAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { LISTING_FEE_SEK } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Registrera ditt UF-företag",
  description: `Skapa ett konto och en butik för ert UF-företag. Registreringsavgift ${LISTING_FEE_SEK} kr per läsår.`,
};

export default function RegisterPage() {
  const demo = isDemoMode();
  return (
    <AuthShell
      title="Registrera ditt UF-företag"
      subtitle="Skapa ett konto – sedan guidar vi er genom profil, team och produkter med live-förhandsvisning."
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
  return (
    <div className="grid gap-4">
      <p className="rounded-2xl bg-sun-soft p-4 text-sm text-amber-900">
        <strong>Demoläge:</strong> inget konto behövs. Ni får ett tillfälligt demokonto och går direkt till onboardingen.
      </p>
      <form action={demoSignUpAction} className="grid">
        <Button type="submit" size="xl">
          <Rocket /> Starta onboardingen
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Vill du hellre testa ett färdigt företag?{" "}
        <Link href="/logga-in" className="font-semibold text-brand-strong hover:underline">
          Logga in som exempelföretag
        </Link>
      </p>
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

import { OnboardingWizard } from "@/components/dashboard/onboarding-wizard";
import { Skeleton } from "@/components/ui/skeleton";
import { getOwnCompany, requireViewer } from "@/lib/data";

export const metadata: Metadata = {
  title: "Registrera ert UF-företag",
  robots: { index: false },
};

export default function CreateCompanyPage() {
  return (
    <div className="container-page py-8 sm:py-12">
      <header className="mb-8 max-w-2xl">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-strong">
          <Sparkles className="size-3.5" aria-hidden /> Kom igång – det tar ungefär 10 minuter
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Skapa er UF-butik</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Sex korta steg. Ni ser butiken växa fram i förhandsvisningen medan ni fyller i.
        </p>
      </header>
      <Suspense fallback={<WizardSkeleton />}>
        <Gate />
      </Suspense>
    </div>
  );
}

async function Gate() {
  await requireViewer("/dashboard/skapa");
  if (await getOwnCompany()) redirect("/dashboard");
  return <OnboardingWizard />;
}

function WizardSkeleton() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]" role="status" aria-label="Laddar…">
      <div className="grid gap-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-[480px] rounded-3xl" />
      </div>
      <Skeleton className="hidden h-[560px] rounded-3xl lg:block" />
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Plus, Sparkles } from "lucide-react";

import { demoSignInAction, demoSignUpAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/auth-forms";
import { CompanyLogo } from "@/components/marketplace/media-image";
import { PaymentBadges } from "@/components/marketplace/payment-badges";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { demoAccounts } from "@/lib/data/demo-backend";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Logga in",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/logga-in">) {
  const demo = isDemoMode();
  return (
    <AuthShell
      title="Logga in"
      subtitle={demo ? "Demoläge: välj ett exempelföretag för att testa UF-panelen." : "Välkommen tillbaka till er UF-panel."}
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
  searchParams: PageProps<"/logga-in">["searchParams"];
  demo: boolean;
}) {
  const query = await searchParams;
  const next = safeNextPath(query.next);
  if (await getViewer()) redirect(next);

  if (!demo) return <SignInForm next={next} linkError={query.fel === "lank"} />;

  await connection();
  const accounts = demoAccounts();
  return (
    <div className="grid gap-5">
      <ul className="grid gap-2.5">
        {accounts.map((account) => (
          <li key={account.ownerId}>
            <form action={demoSignInAction}>
              <input type="hidden" name="ownerId" value={account.ownerId} />
              <input type="hidden" name="next" value={next} />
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
          <Plus /> Skapa ett nytt UF-företag (demo)
        </Button>
      </form>
      <p className="flex items-start gap-2 rounded-2xl bg-sun-soft p-3 text-xs text-amber-900">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
        Demodatan sparas i serverns minne och nollställs vid omstart. Koppla Supabase (se README) för riktiga konton.
      </p>
    </div>
  );
}

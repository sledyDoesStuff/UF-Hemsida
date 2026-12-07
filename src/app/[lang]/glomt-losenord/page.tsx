import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetRequestForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isDemoMode } from "@/lib/env";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Glömt lösenordet"), robots: { index: false } };
}

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/[lang]/glomt-losenord">) {
  const t = await getT();
  return (
    <AuthShell title={t("Glömt lösenordet?")} subtitle={t("Skriv er e-postadress så skickar vi en länk där ni väljer ett nytt lösenord.")}>
      {isDemoMode() ? (
        <div className="grid gap-4">
          <p className="text-muted-foreground">{t("I demoläget finns inga lösenord – välj ett exempelföretag under Logga in.")}</p>
          <Button asChild size="lg">
            <Link href="/logga-in">{t("Logga in")}</Link>
          </Button>
        </div>
      ) : (
        <Suspense fallback={<Skeleton className="h-56 rounded-3xl" />}>
          <ResetForm searchParams={searchParams} />
        </Suspense>
      )}
    </AuthShell>
  );
}

async function ResetForm({ searchParams }: { searchParams: PageProps<"/[lang]/glomt-losenord">["searchParams"] }) {
  const query = await searchParams;
  return <ResetRequestForm linkError={query.fel === "lank"} />;
}

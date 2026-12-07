import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Välj nytt lösenord"), robots: { index: false } };
}

/** Opened from the reset e-mail: the link has already signed the owner in. */
export default async function NewPasswordPage() {
  const t = await getT();
  return (
    <AuthShell title={t("Välj nytt lösenord")} subtitle={t("Ni är inloggade via länken i mejlet. Välj ett nytt lösenord för kontot.")}>
      <Suspense fallback={<Skeleton className="h-64 rounded-3xl" />}>
        <RequireLinkSession />
      </Suspense>
    </AuthShell>
  );
}

async function RequireLinkSession() {
  if (isDemoMode() || !(await getViewer())) redirect("/glomt-losenord?fel=lank");
  return <NewPasswordForm />;
}

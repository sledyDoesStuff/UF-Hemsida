import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { getLocale, getT } from "@/lib/i18n/server";
import { termsDoc } from "@/lib/legal";
import { operator } from "@/lib/operator";

export async function generateMetadata(): Promise<Metadata> {
  const doc = termsDoc(await getLocale(), operator());
  return { title: doc.title, description: doc.intro };
}

export default async function TermsPage() {
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  return <LegalPage doc={termsDoc(locale, operator())} contentsLabel={t("Innehåll")} />;
}

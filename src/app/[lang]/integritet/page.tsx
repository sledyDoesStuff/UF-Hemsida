import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { getLocale, getT } from "@/lib/i18n/server";
import { privacyDoc } from "@/lib/legal";
import { operator } from "@/lib/operator";

export async function generateMetadata(): Promise<Metadata> {
  const doc = privacyDoc(await getLocale(), operator());
  return { title: doc.title, description: doc.intro };
}

export default async function PrivacyPage() {
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  return <LegalPage doc={privacyDoc(locale, operator())} contentsLabel={t("Innehåll")} />;
}

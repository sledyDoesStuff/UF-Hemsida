import { Suspense } from "react";
import type { Metadata } from "next";

import { MessageList } from "@/components/dashboard/message-list";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Meddelanden") };
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<MessagesSkeleton />}>
      <Messages />
    </Suspense>
  );
}

async function Messages() {
  const { company } = await requireOwnCompany("/dashboard/meddelanden");
  const messages = await data.listOwnMessages(company.id);
  return <MessageList messages={messages} companyName={company.name} />;
}

async function MessagesSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-4" role="status" aria-label={t("Laddar meddelanden…")}>
      <Skeleton className="h-10 w-64" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-40 rounded-3xl" />
      ))}
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";

import { MessageList } from "@/components/dashboard/message-list";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";

export const metadata: Metadata = { title: "Meddelanden" };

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

function MessagesSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-label="Laddar meddelanden…">
      <Skeleton className="h-10 w-64" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-40 rounded-3xl" />
      ))}
    </div>
  );
}

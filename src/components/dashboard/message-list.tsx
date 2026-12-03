"use client";

import * as React from "react";
import { Check, Mail, MessageCircle, Reply, Tag } from "lucide-react";
import { toast } from "sonner";

import { markMessageReadAction } from "@/app/dashboard/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

function replyHref(message: Message, companyName: string): string {
  const subject = `Svar från ${companyName}${message.productName ? ` – ${message.productName}` : ""}`;
  const firstName = message.senderName.trim().split(/\s+/)[0] ?? "";
  const quoted = message.body
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const body = `Hej ${firstName}!\n\n\n\nVänliga hälsningar\n${companyName}\n\n${quoted}`;
  return `mailto:${message.senderEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function MessageList({ messages, companyName }: { messages: Message[]; companyName: string }) {
  const [optimistic, markOptimistic] = React.useOptimistic(messages, (state, id: string) =>
    state.map((m) => (m.id === id ? { ...m, isRead: true } : m)),
  );
  const [, startTransition] = React.useTransition();
  const unread = optimistic.filter((m) => !m.isRead).length;

  const markRead = (id: string) =>
    startTransition(async () => {
      markOptimistic(id);
      const result = await markMessageReadAction(id);
      if (!result.ok) toast.error(result.error);
    });

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Meddelanden</h2>
        <p className="text-muted-foreground">
          Frågor från kunder via &quot;Kontakta&quot; i er butik.{" "}
          {unread > 0 ? `${unread} olästa.` : "Inga olästa."}
        </p>
      </div>

      {optimistic.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
          <MessageCircle className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">Inga meddelanden än</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            När en kund ställer en fråga om en produkt eller vill boka en tjänst hamnar meddelandet här.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {optimistic.map((message) => (
            <li key={message.id}>
              <article
                className={cn(
                  "grid gap-4 rounded-3xl border bg-card p-5 sm:p-6",
                  !message.isRead && "border-brand/40 ring-1 ring-emerald-100",
                )}
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={cn("text-base", message.isRead ? "font-semibold" : "font-bold")}>{message.senderName}</h3>
                      {!message.isRead && <Badge variant="emerald">Ny</Badge>}
                      {message.productName && (
                        <Badge variant="outline">
                          <Tag /> {message.productName}
                        </Badge>
                      )}
                    </div>
                    <a
                      href={`mailto:${message.senderEmail}`}
                      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                      <Mail className="size-3.5" aria-hidden /> {message.senderEmail}
                    </a>
                  </div>
                  <time dateTime={message.createdAt} className="text-xs text-muted-foreground">
                    {formatDateTime(message.createdAt)}
                  </time>
                </header>
                <p className="leading-relaxed whitespace-pre-line">{message.body}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <a href={replyHref(message, companyName)} onClick={() => !message.isRead && markRead(message.id)}>
                      <Reply /> Svara via e-post
                    </a>
                  </Button>
                  {!message.isRead && (
                    <Button size="sm" variant="outline" onClick={() => markRead(message.id)}>
                      <Check /> Markera som läst
                    </Button>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

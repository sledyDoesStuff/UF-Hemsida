"use client";

import { useLocale, useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { Check, Mail, MessageCircle, Reply, Tag } from "lucide-react";
import { toast } from "sonner";

import { markMessageReadAction } from "@/app/actions/dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Translate } from "@/lib/i18n/translate";
import type { Message } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

function replyHref(message: Message, companyName: string, t: Translate): string {
  const subject = `${t("Svar från {namn}", { namn: companyName })}${message.productName ? ` – ${message.productName}` : ""}`;
  const firstName = message.senderName.trim().split(/\s+/)[0] ?? "";
  const quoted = message.body
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const body = `${t("Hej {namn}!", { namn: firstName })}\n\n\n\n${t("Vänliga hälsningar")}\n${companyName}\n\n${quoted}`;
  return `mailto:${message.senderEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function MessageList({ messages, companyName }: { messages: Message[]; companyName: string }) {
  const t = useT();
  const locale = useLocale();
  const [optimistic, markOptimistic] = React.useOptimistic(messages, (state, id: string) =>
    state.map((m) => (m.id === id ? { ...m, isRead: true } : m)),
  );
  const [, startTransition] = React.useTransition();
  const unread = optimistic.filter((m) => !m.isRead).length;

  const markRead = (id: string) =>
    startTransition(async () => {
      markOptimistic(id);
      const result = await markMessageReadAction(id);
      if (!result.ok) toast.error(t(result.error));
    });

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("Meddelanden")}</h2>
        <p className="text-muted-foreground">
          {t("Frågor från kunder via ”Kontakta” i er butik.")}{" "}
          {unread > 0 ? t("{antal} olästa.", { antal: unread }) : t("Inga olästa.")}
        </p>
      </div>

      {optimistic.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
          <MessageCircle className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">{t("Inga meddelanden än")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("När en kund ställer en fråga om en produkt eller vill boka en tjänst hamnar meddelandet här.")}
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
                      {!message.isRead && <Badge variant="emerald">{t("Ny")}</Badge>}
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
                    {formatDateTime(message.createdAt, locale)}
                  </time>
                </header>
                <p className="leading-relaxed whitespace-pre-line">{message.body}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <a href={replyHref(message, companyName, t)} onClick={() => !message.isRead && markRead(message.id)}>
                      <Reply /> {t("Svara via e-post")}
                    </a>
                  </Button>
                  {!message.isRead && (
                    <Button size="sm" variant="outline" onClick={() => markRead(message.id)}>
                      <Check /> {t("Markera som läst")}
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

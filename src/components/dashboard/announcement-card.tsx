"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import Link from "next/link";
import { LoaderCircle, Lock, Megaphone, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { saveAnnouncementAction } from "@/app/actions/dashboard";
import { AnnouncementBanner } from "@/components/storefront/announcement-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLANS } from "@/lib/plans";
import { ANNOUNCEMENT_MAX } from "@/lib/validation";
import { cn } from "@/lib/utils";

/** "Kampanjbanner" on /dashboard/profil – a Plus feature shown at the top of the storefront. */
export function AnnouncementCard({ isPlus, initial }: { isPlus: boolean; initial: string | null }) {
  const t = useT();
  const [text, setText] = React.useState(initial ?? "");
  const [saved, setSaved] = React.useState(initial ?? "");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const trimmed = text.trim();
  const tooLong = trimmed.length > ANNOUNCEMENT_MAX;

  const save = (value: string) =>
    startTransition(async () => {
      const result = await saveAnnouncementAction(value);
      if (!result.ok) {
        setError(t(result.fieldErrors?.announcement ?? result.error));
        toast.error(t(result.error));
        return;
      }
      setError(null);
      setText(value.trim());
      setSaved(value.trim());
      toast.success(t(result.message ?? ""));
    });

  return (
    <section
      id="kampanjbanner"
      aria-labelledby="kampanjbanner-rubrik"
      className="grid scroll-mt-28 gap-6 rounded-3xl border bg-card p-5 sm:p-8 lg:grid-cols-[260px_minmax(0,1fr)]"
    >
      <div>
        <h3 id="kampanjbanner-rubrik" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
          Kampanjbanner
          {!isPlus && <Lock className="size-4 text-muted-foreground" aria-label={t("Ingår i Plus")} />}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("En kort rad högst upp i butiken, till exempel nyheter, rea eller var ni står och säljer nästa gång.")}
        </p>
      </div>

      {isPlus ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="kampanjbanner-text">{t("Text")}</Label>
            <Input
              id="kampanjbanner-text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !tooLong && trimmed !== saved) save(text);
              }}
              placeholder={t("T.ex. Julrea: 20 % på allt till och med fredag!")}
              aria-invalid={error || tooLong ? true : undefined}
              aria-describedby="kampanjbanner-hjalp"
            />
            <p
              id="kampanjbanner-hjalp"
              className={cn("text-xs", error || tooLong ? "font-medium text-destructive" : "text-muted-foreground")}
            >
              {error ?? t("{antal} av {max} tecken. Lämna tomt för att inte visa någon banner.", { antal: trimmed.length, max: ANNOUNCEMENT_MAX })}
            </p>
          </div>
          {trimmed && !tooLong && (
            <div className="grid gap-1.5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("Förhandsvisning")}</p>
              <AnnouncementBanner text={trimmed} />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => save(text)} disabled={pending || tooLong || trimmed === saved}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Save />}
              {t("Spara banner")}
            </Button>
            {saved && (
              <Button type="button" variant="ghost" onClick={() => save("")} disabled={pending}>
                <Trash2 /> {t("Ta bort")}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-2xl border border-dashed p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-sm text-muted-foreground">
            <Megaphone className="mt-0.5 size-5 shrink-0 text-sun-strong" aria-hidden />
            {t("Kampanjbannern ingår i Plus ({pris} kr/mån) tillsammans med fler produkter, statistik och lägre avgift.", { pris: PLANS.plus.monthlyPriceSek })}
          </p>
          <Button asChild variant="navy" className="shrink-0">
            <Link href="/dashboard/abonnemang">
              <Sparkles /> {t("Läs om Plus")}
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

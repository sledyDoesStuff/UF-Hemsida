"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import Link from "next/link";
import { ExternalLink, LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";

import { updateProfileAction } from "@/app/actions/dashboard";
import {
  BasicsFields,
  ContactFields,
  PitchFields,
  type ProfileDraft,
  TeamEditor,
  type TeamDraft,
  cleanTeam,
  profileDraftFromCompany,
  profileDraftToValues,
  teamDraftFromMembers,
  teamToValues,
  validateProfile,
  validateTeam,
} from "@/components/dashboard/profile-fields";
import { Button } from "@/components/ui/button";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes";
import type { Company, TeamMember } from "@/lib/types";

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-6 rounded-3xl border bg-card p-5 sm:p-8 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div>
        <h3 id={id} className="text-lg font-bold tracking-tight">
          {title}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function ProfileForm({ company, team }: { company: Company; team: TeamMember[] }) {
  const t = useT();
  const [draft, setDraft] = React.useState<ProfileDraft>(() => profileDraftFromCompany(company));
  const [members, setMembers] = React.useState<TeamDraft[]>(() => teamDraftFromMembers(team));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [teamErrors, setTeamErrors] = React.useState<Record<string, string>>({});
  const [dirty, setDirty] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  useUnsavedChangesWarning(dirty);

  const patch = (change: Partial<ProfileDraft>) => {
    setDraft((d) => ({ ...d, ...change }));
    setDirty(true);
  };
  const changeTeam = (next: TeamDraft[]) => {
    setMembers(next);
    setDirty(true);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const profileErrors = validateProfile(draft);
    const memberErrors = validateTeam(members);
    setErrors(profileErrors);
    setTeamErrors(memberErrors);
    if (Object.keys(profileErrors).length || Object.keys(memberErrors).length) {
      toast.error(t("Kontrollera de markerade fälten."));
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    startTransition(async () => {
      const result = await updateProfileAction({ profile: profileDraftToValues(draft), team: teamToValues(members) });
      if (!result.ok) {
        const server = result.fieldErrors ?? {};
        const rows = cleanTeam(members);
        const mappedTeam: Record<string, string> = {};
        const profileOnly: Record<string, string> = {};
        for (const [key, message] of Object.entries(server)) {
          const match = /^team\.(\d+)\.(\w+)$/.exec(key);
          if (match && rows[Number(match[1])]) mappedTeam[`${rows[Number(match[1])].key}.${match[2]}`] = message;
          else if (key.startsWith("team")) mappedTeam.team = message;
          else profileOnly[key] = message;
        }
        setErrors(profileOnly);
        setTeamErrors(mappedTeam);
        toast.error(t(result.error));
        return;
      }
      setDirty(false);
      toast.success(t(result.message ?? ""));
    });
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("Profil & team")}</h2>
        <p className="text-muted-foreground">{t("Det här är er butik på UF-Torget. Ändringar syns direkt när ni sparar.")}</p>
      </div>

      <Section id="grunduppgifter" title={t("Grunduppgifter")} description={t("Namn, kategori och var ni finns – används i sök och filter.")}>
        <BasicsFields draft={draft} onChange={patch} errors={errors} />
      </Section>
      <Section id="pitch" title={t("Pitch & bilder")} description={t("Första intrycket: en tydlig mening, er historia, logga och omslagsbild.")}>
        <PitchFields draft={draft} onChange={patch} errors={errors} />
      </Section>
      <Section id="team" title={t("Möt teamet")} description={t("Visa vilka som driver företaget och vilka roller ni har.")}>
        <TeamEditor team={members} onChange={changeTeam} errors={teamErrors} />
      </Section>
      <Section
        id="kontakt"
        title={t("Sociala medier, kontakt & frakt")}
        description={t("Länkarna visas i butiken. Ange @användarnamn eller hela länken.")}
      >
        <ContactFields draft={draft} onChange={patch} errors={errors} />
      </Section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-full border bg-card/95 py-2 pr-2 pl-5 shadow-lg backdrop-blur">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {dirty ? t("Du har osparade ändringar.") : t("Allt är sparat.")}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="ghost">
            <Link href={`/uf/${company.slug}`}>
              <ExternalLink /> <span className="hidden sm:inline">{t("Visa butik")}</span>
            </Link>
          </Button>
          <Button type="submit" disabled={pending || !dirty}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Save />}
            {t("Spara ändringar")}
          </Button>
        </div>
      </div>
    </form>
  );
}

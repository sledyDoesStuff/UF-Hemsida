"use client";

import Image from "next/image";

import type { TeamMember } from "@/lib/types";
import { cn, isPreoptimizedImage } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

const AVATAR_TONES = [
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800",
  "bg-violet-100 text-violet-800",
  "bg-lime-100 text-lime-800",
];

function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function memberInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function TeamGrid({ team }: { team: Pick<TeamMember, "id" | "name" | "role" | "avatarUrl">[] }) {
  const t = useT();
  if (team.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("Teamet presenterar sig snart.")}</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {team.map((member) => (
        <li key={member.id} className="flex flex-col items-center gap-3 rounded-3xl border bg-card p-5 text-center">
          <span
            className={cn(
              "relative flex size-20 items-center justify-center overflow-hidden rounded-full text-xl font-bold ring-4 ring-background",
              toneFor(member.name),
            )}
          >
            {member.avatarUrl ? (
              <Image src={member.avatarUrl} alt="" fill sizes="80px" unoptimized={isPreoptimizedImage(member.avatarUrl)} className="object-cover" />
            ) : (
              <span aria-hidden>{memberInitials(member.name)}</span>
            )}
          </span>
          <span>
            <span className="block font-semibold">{member.name}</span>
            <span className="mt-1 inline-block rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
              {t(member.role)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

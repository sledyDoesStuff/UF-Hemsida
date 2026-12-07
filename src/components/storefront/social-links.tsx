"use client";

import { Globe } from "lucide-react";

import { InstagramIcon, LinkedInIcon, TikTokIcon } from "@/components/icons/brand-icons";
import type { PublicCompany } from "@/lib/types";
import { useT } from "@/components/i18n/i18n-provider";

type Socials = Pick<PublicCompany, "name" | "instagramUrl" | "tiktokUrl" | "linkedinUrl" | "websiteUrl">;

export function SocialLinks({ company }: { company: Socials }) {
  const t = useT();
  const links = [
    { href: company.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: company.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
    { href: company.linkedinUrl, label: "LinkedIn", Icon: LinkedInIcon },
    { href: company.websiteUrl, label: t("Webbplats"), Icon: Globe },
  ].filter((l): l is typeof l & { href: string } => Boolean(l.href));

  if (links.length === 0) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label={t("{namn} i sociala medier", { namn: company.name })}>
      {links.map(({ href, label, Icon }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-3 text-[13px] font-semibold transition hover:border-brand hover:text-brand-strong focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Icon className="size-4" />
            {label}
            <span className="sr-only">{t("(öppnas i ny flik)")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

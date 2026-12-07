"use client";

import Link from "next/link";

import { usePagePathname, useT } from "@/components/i18n/i18n-provider";
import { MAIN_NAV } from "@/components/site/nav-links";
import { cn } from "@/lib/utils";

function NavList({ activeHref }: { activeHref: string | null }) {
  const t = useT();
  return (
    <nav aria-label={t("Huvudmeny")} className="ml-6 hidden items-center gap-1 lg:flex">
      {MAIN_NAV.map((item) => {
        const active = activeHref === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
              active && "bg-secondary text-foreground",
            )}
          >
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Highlights the current section. Wrap in <Suspense>: pathnames of dynamic routes are only known at request time. */
export function MainNav() {
  const pathname = usePagePathname();
  const active = MAIN_NAV.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return <NavList activeHref={active?.href ?? null} />;
}

export function MainNavFallback() {
  return <NavList activeHref={null} />;
}

"use client";

import { useT } from "@/components/i18n/i18n-provider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, CreditCard, Inbox, LayoutDashboard, MessageCircle, Package, Sparkles, UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Översikt", icon: LayoutDashboard },
  { href: "/dashboard/bestallningar", label: "Beställningar", icon: Inbox },
  { href: "/dashboard/produkter", label: "Produkter", icon: Package },
  { href: "/dashboard/statistik", label: "Statistik", icon: ChartColumn },
  { href: "/dashboard/betalningar", label: "Betalningar", icon: CreditCard },
  { href: "/dashboard/abonnemang", label: "Abonnemang", icon: Sparkles },
  { href: "/dashboard/profil", label: "Profil & team", icon: UserRound },
  { href: "/dashboard/meddelanden", label: "Meddelanden", icon: MessageCircle },
];

export function DashboardNav() {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav aria-label={t("UF-panelen")} className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-full border bg-card p-1 shadow-xs">
        {TABS.map((tab) => {
          const active = tab.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition",
                  active ? "bg-navy text-white shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <tab.icon className="size-4" aria-hidden />
                {t(tab.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

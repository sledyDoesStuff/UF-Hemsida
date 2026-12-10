"use client";

import * as React from "react";
import Link from "next/link";
import { CircleUserRound, LayoutDashboard, LoaderCircle, LogOut, Receipt, Settings, Store } from "lucide-react";

import { signOutAction } from "@/app/actions/auth";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** The signed-in account: orders, the UF panel (or starting one), settings and signing out. */
export function AccountMenu({ email, hasCompany, className }: { email: string | null; hasCompany: boolean; className?: string }) {
  const t = useT();
  const [signingOut, startSignOut] = React.useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={cn("gap-1.5 px-2.5 sm:px-3.5", className)} aria-label={t("Mitt konto")}>
          {signingOut ? <LoaderCircle className="animate-spin" /> : <CircleUserRound className="size-5" />}
          <span className="hidden sm:inline">{t("Konto")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="grid gap-0.5">
          <span>{t("Mitt konto")}</span>
          {email && <span className="truncate text-xs font-normal text-muted-foreground">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/konto">
            <Receipt /> {t("Mina beställningar")}
          </Link>
        </DropdownMenuItem>
        {hasCompany ? (
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <LayoutDashboard /> {t("Min UF-panel")}
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/skapa">
              <Store /> {t("Starta en UF-butik")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/installningar">
            <Settings /> {t("Inställningar")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={signingOut}
          onSelect={(event) => {
            event.preventDefault();
            startSignOut(() => signOutAction());
          }}
        >
          <LogOut /> {t("Logga ut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

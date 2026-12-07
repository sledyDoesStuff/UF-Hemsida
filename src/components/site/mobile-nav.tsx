"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutDashboard, Menu, Rocket } from "lucide-react";

import { useT } from "@/components/i18n/i18n-provider";
import { LanguageChoice } from "@/components/i18n/language-switcher";
import { LogoMark } from "@/components/site/logo";
import { MAIN_NAV } from "@/components/site/nav-links";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);
  const t = useT();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label={t("Öppna menyn")} onClick={() => setOpen(true)}>
        <Menu className="size-5" />
      </Button>
      <SheetContent side="left" className="gap-0">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2.5">
            <LogoMark className="size-8" /> UF-Torget
          </SheetTitle>
          <SheetDescription>{t("Marknadsplatsen för Sveriges UF-företag")}</SheetDescription>
        </SheetHeader>
        <nav aria-label={t("Mobilmeny")} className="flex flex-col gap-1 px-3">
          {MAIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className="rounded-xl px-3 py-3 text-base font-semibold transition-colors hover:bg-secondary"
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <Separator className="my-4" />
        <div className="flex flex-col gap-2 px-5">
          <Button asChild size="lg" onClick={close}>
            <Link href="/registrera">
              <Rocket /> {t("Registrera UF")}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" onClick={close}>
            <Link href="/dashboard">
              <LayoutDashboard /> {t("Logga in / Min panel")}
            </Link>
          </Button>
        </div>
        <Separator className="my-4" />
        <LanguageChoice className="px-5" />
      </SheetContent>
    </Sheet>
  );
}

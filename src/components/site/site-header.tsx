import { Suspense } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { CartButton } from "@/components/cart/cart-button";
import { LanguageToggle } from "@/components/i18n/language-switcher";
import { AuthButtons } from "@/components/site/auth-buttons";
import { Logo } from "@/components/site/logo";
import { MainNav, MainNavFallback } from "@/components/site/main-nav";
import { MobileNav } from "@/components/site/mobile-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";

export async function SiteHeader() {
  const t = await getT();
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center gap-3">
        <MobileNav />
        <Logo />
        <Suspense fallback={<MainNavFallback />}>
          <MainNav />
        </Suspense>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="icon" className="lg:hidden" aria-label={t("Sök bland UF-företag")}>
            <Link href="/utforska">
              <Search className="size-5" />
            </Link>
          </Button>
          <LanguageToggle className="hidden sm:inline-flex" />
          <CartButton />
          <Suspense fallback={<Skeleton className="hidden h-10 w-44 rounded-full sm:block" />}>
            <AuthButtons />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { CATEGORY_ICONS } from "@/components/marketplace/category-icon";
import { CATEGORY_BY_SLUG } from "@/lib/constants";
import type { CategorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryBadge({ category, className }: { category: CategorySlug; className?: string }) {
  const t = useT();
  const info = CATEGORY_BY_SLUG[category];
  const Icon = CATEGORY_ICONS[category];
  // The onboarding preview renders before a category has been chosen.
  if (!info || !Icon) return null;
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        info.tone,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {t(info.label)}
    </span>
  );
}

import { Coffee, Leaf, Palette, PartyPopper, Smartphone, Wrench, type LucideIcon } from "lucide-react";

import { CATEGORY_BY_SLUG } from "@/lib/constants";
import type { CategorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<CategorySlug, LucideIcon> = {
  "design-hantverk": Palette,
  "tech-appar": Smartphone,
  "mat-dryck": Coffee,
  hallbarhet: Leaf,
  tjanster: Wrench,
  event: PartyPopper,
};

export function CategoryIcon({ category, className }: { category: CategorySlug; className?: string }) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon className={className} aria-hidden />;
}

export function CategoryBadge({ category, className }: { category: CategorySlug; className?: string }) {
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
      {info.label}
    </span>
  );
}

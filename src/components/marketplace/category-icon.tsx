import { Coffee, Leaf, Palette, PartyPopper, Smartphone, Wrench, type LucideIcon } from "lucide-react";

import type { CategorySlug } from "@/lib/types";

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

import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

/** Marks UF companies on Plus (listed first in Utforska and among Utvalda). */
export function PlusBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-white",
        className,
      )}
    >
      <Sparkles className="size-3 text-sun" aria-hidden /> Plus
    </span>
  );
}

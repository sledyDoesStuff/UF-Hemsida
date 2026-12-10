import { Megaphone } from "lucide-react";

import { cn } from "@/lib/utils";

/** Plus companies' campaign line at the top of the storefront. */
export function AnnouncementBanner({ text, className }: { text: string; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-amber-200 bg-sun-soft px-4 py-3 text-sm font-medium text-amber-950 dark:text-[#fef3c7]",
        className,
      )}
    >
      <Megaphone className="mt-0.5 size-4 shrink-0 text-sun-strong" aria-hidden />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}

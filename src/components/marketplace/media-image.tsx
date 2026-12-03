import Image from "next/image";

import { cn, initials } from "@/lib/utils";

/** Square company logo with an initials fallback. */
export function CompanyLogo({
  name,
  src,
  className,
  sizes = "64px",
  priority,
}: {
  name: string;
  src: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft font-bold text-brand-strong",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={`${name} logotyp`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
    </span>
  );
}

/** Cover / product image that fills its (relatively positioned) parent. */
export function FillImage({
  src,
  alt,
  sizes,
  className,
  priority,
  fallbackLabel,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  fallbackLabel?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn(
          "bg-dots absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-soft via-background to-sun-soft text-sm font-semibold text-muted-foreground",
          className,
        )}
      >
        {fallbackLabel}
      </div>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={cn("object-cover", className)} />;
}

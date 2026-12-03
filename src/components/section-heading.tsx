import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className,
  id,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
  id?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl space-y-2", align === "center" && "mx-auto")}>
        {eyebrow && <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">{eyebrow}</p>}
        <h2 id={id} className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          {title}
        </h2>
        {description && <p className="text-base text-pretty text-muted-foreground sm:text-lg">{description}</p>}
      </div>
      {action}
    </div>
  );
}

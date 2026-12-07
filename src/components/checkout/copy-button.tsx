"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / non-secure contexts.
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  }
}

export function CopyButton({
  value,
  label,
  className,
}: {
  /** The exact text placed on the clipboard. */
  value: string;
  /** What is being copied, e.g. "beloppet" – used for the accessible name and toast. */
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);
  const t = useT();
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onClick = async () => {
    const ok = await copyText(value);
    if (!ok) {
      toast.error(t("Kunde inte kopiera – markera och kopiera manuellt."));
      return;
    }
    setCopied(true);
    toast.success(t("Kopierade {vad}", { vad: label }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      type="button"
      variant={copied ? "default" : "outline"}
      size="sm"
      onClick={onClick}
      aria-label={t("Kopiera {vad}", { vad: label })}
      className={cn("shrink-0", className)}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? t("Kopierat") : t("Kopiera")}
    </Button>
  );
}

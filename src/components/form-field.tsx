"use client";

import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

/**
 * Label + control + hint/error, wired up for screen readers via ids.
 * Plain-string labels, hints and errors are looked up in the dictionary, so
 * Swedish validation messages from the shared schemas show up translated.
 */
export function Field({
  id,
  label,
  error,
  hint,
  optional,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  className?: string;
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
}) {
  const t = useT();
  const describedBy = error ? `${id}-fel` : hint ? `${id}-tips` : undefined;
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>
        {typeof label === "string" ? t(label) : label}
        {optional && <span className="font-normal text-muted-foreground">{t("(valfritt)")}</span>}
      </Label>
      {React.cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {error ? (
        <p id={`${id}-fel`} className="text-xs font-medium text-destructive">
          {t(error)}
        </p>
      ) : hint ? (
        <p id={`${id}-tips`} className="text-xs text-muted-foreground">
          {typeof hint === "string" ? t(hint) : hint}
        </p>
      ) : null}
    </div>
  );
}

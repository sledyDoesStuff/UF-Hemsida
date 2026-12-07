"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";

import { CopyButton } from "@/components/checkout/copy-button";

const noopSubscribe = () => () => {};

/** The storefront's absolute URL with a copy button (origin is only known in the browser). */
export function ShareStoreLink({ path }: { path: string }) {
  const t = useT();
  const origin = React.useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
  const url = `${origin}${path}`;
  return (
    <div className="flex items-center gap-2 rounded-full border bg-background py-1.5 pr-1.5 pl-4">
      <span className="min-w-0 flex-1 truncate text-sm font-medium" title={url}>
        {origin ? url.replace(/^https?:\/\//, "") : path}
      </span>
      <CopyButton value={url} label={t("butikslänken")} />
    </div>
  );
}

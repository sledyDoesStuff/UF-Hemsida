"use client";

import * as React from "react";

import { trackStorefrontView } from "@/lib/track";

/** Counts one storefront visit (see src/lib/track.ts). Renders nothing. */
export function StorefrontTracker({ companyId }: { companyId: string }) {
  React.useEffect(() => {
    trackStorefrontView(companyId);
  }, [companyId]);
  return null;
}

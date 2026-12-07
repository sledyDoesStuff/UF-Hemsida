"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { setPublishedAction } from "@/app/actions/dashboard";
import { BillingCheckoutButton } from "@/components/dashboard/billing-buttons";
import { Button } from "@/components/ui/button";
import { LISTING_FEE_SEK } from "@/lib/plans";

/**
 * "Publicera butiken" / "Avpublicera". Before the registration fee is paid it
 * starts the fee checkout instead – paying publishes the shop.
 */
export function PublishToggle({
  published,
  feePaid,
  size = "default",
}: {
  published: boolean;
  feePaid: boolean;
  size?: "default" | "sm";
}) {
  const t = useT();
  const [pending, startTransition] = React.useTransition();
  const toggle = () =>
    startTransition(async () => {
      const result = await setPublishedAction(!published);
      if (result.ok) toast.success(t(result.message ?? ""));
      else toast.error(t(result.error));
    });
  if (!feePaid) {
    return (
      <BillingCheckoutButton kind="listing_fee" size={size}>
        {t("Betala {avgift} kr och publicera", { avgift: LISTING_FEE_SEK })}
      </BillingCheckoutButton>
    );
  }
  return (
    <Button variant={published ? "outline" : "default"} size={size} onClick={toggle} disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" /> : published ? <EyeOff /> : <Eye />}
      {published ? t("Avpublicera") : t("Publicera butiken")}
    </Button>
  );
}

"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { toast } from "sonner";

import { setPublishedAction } from "@/app/actions/dashboard";
import { BillingCheckoutButton } from "@/components/dashboard/billing-buttons";
import { Button } from "@/components/ui/button";
import { LISTING_FEE_SEK } from "@/lib/plans";

/**
 * "Publicera butiken" / "Avpublicera". Before the registration fee is paid it
 * leads to paying it instead – paying publishes the shop. Card is the only way
 * to pay (`feeCheckout`) → straight to the checkout; otherwise (Swish to
 * UF-Torget on, or no card payments) → the fee section on /dashboard/abonnemang.
 */
export function PublishToggle({
  published,
  feePaid,
  feeCheckout,
  size = "default",
}: {
  published: boolean;
  feePaid: boolean;
  feeCheckout: boolean;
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
    const label = t("Betala {avgift} kr och publicera", { avgift: LISTING_FEE_SEK });
    if (feeCheckout) {
      return (
        <BillingCheckoutButton kind="listing_fee" size={size}>
          {label}
        </BillingCheckoutButton>
      );
    }
    return (
      <Button asChild size={size}>
        <Link href="/dashboard/abonnemang#registrering">
          <Lock /> {label}
        </Link>
      </Button>
    );
  }
  return (
    <Button variant={published ? "outline" : "default"} size={size} onClick={toggle} disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" /> : published ? <EyeOff /> : <Eye />}
      {published ? t("Avpublicera") : t("Publicera butiken")}
    </Button>
  );
}

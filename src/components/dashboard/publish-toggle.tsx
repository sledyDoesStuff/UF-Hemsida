"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { toast } from "sonner";

import { setPublishedAction } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { LISTING_FEE_SEK } from "@/lib/plans";

/**
 * "Publicera butiken" / "Avpublicera". Before the registration fee is paid it
 * links to /dashboard/abonnemang instead – paying publishes the shop.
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
  const [pending, startTransition] = React.useTransition();
  const toggle = () =>
    startTransition(async () => {
      const result = await setPublishedAction(!published);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  if (!feePaid) {
    return (
      <Button asChild size={size}>
        <Link href="/dashboard/abonnemang">
          <Lock /> Betala {LISTING_FEE_SEK} kr och publicera
        </Link>
      </Button>
    );
  }
  return (
    <Button variant={published ? "outline" : "default"} size={size} onClick={toggle} disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" /> : published ? <EyeOff /> : <Eye />}
      {published ? "Avpublicera" : "Publicera butiken"}
    </Button>
  );
}

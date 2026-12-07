"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { CircleCheck, LoaderCircle, Truck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { cancelOrderAction, confirmSwishOrderAction, markOrderShippedAction } from "@/app/actions/dashboard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import type { OrderStatus, PaymentMethod } from "@/lib/types";
import { formatSek } from "@/lib/utils";

export function OrderActions({
  orderId,
  status,
  paymentMethod,
  totalSek,
  swishReference,
}: {
  orderId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  totalSek: number;
  swishReference: string | null;
}) {
  const t = useT();
  const [pending, setPending] = React.useState<"confirm" | "cancel" | "ship" | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);

  const run = async (kind: "confirm" | "cancel" | "ship", action: () => Promise<ActionResult>) => {
    setPending(kind);
    const result = await action();
    setPending(null);
    if (result.ok) toast.success(t(result.message ?? ""));
    else toast.error(t(result.error));
  };

  if (status === "pending_swish" && paymentMethod === "swish") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setConfirmOpen(true)} disabled={pending !== null}>
          {pending === "confirm" ? <LoaderCircle className="animate-spin" /> : <CircleCheck />}
          {t("Bekräfta mottagen Swish")}
        </Button>
        <Button variant="outline" onClick={() => setCancelOpen(true)} disabled={pending !== null}>
          {pending === "cancel" ? <LoaderCircle className="animate-spin" /> : <XCircle />}
          {t("Avbryt / Ej betald")}
        </Button>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("Har ni fått betalningen?")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("Kontrollera i Swish-appen att {belopp} har kommit in med meddelandet {ref}. Ordern markeras sedan som betald.", {
                  belopp: formatSek(totalSek),
                  ref: swishReference ?? "",
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("Inte än")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => run("confirm", () => confirmSwishOrderAction(orderId))}>
                {t("Ja, bekräfta betalningen")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("Avbryta ordern {ref}?", { ref: swishReference ?? "" })}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("Gör detta om ingen betalning har kommit in. Ordern markeras som avbruten och de reserverade varorna läggs tillbaka i lagret.")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("Behåll ordern")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={() => run("cancel", () => cancelOrderAction(orderId))}
              >
                {t("Avbryt ordern")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  if (status === "paid") {
    return (
      <Button variant="navy" onClick={() => run("ship", () => markOrderShippedAction(orderId))} disabled={pending !== null}>
        {pending === "ship" ? <LoaderCircle className="animate-spin" /> : <Truck />}
        {t("Markera som skickad / levererad")}
      </Button>
    );
  }

  return null;
}

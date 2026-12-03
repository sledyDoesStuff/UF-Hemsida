"use client";

import * as React from "react";
import { CircleCheck, LoaderCircle, Truck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { cancelOrderAction, confirmSwishOrderAction, markOrderShippedAction } from "@/app/dashboard/actions";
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
  const [pending, setPending] = React.useState<"confirm" | "cancel" | "ship" | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);

  const run = async (kind: "confirm" | "cancel" | "ship", action: () => Promise<ActionResult>) => {
    setPending(kind);
    const result = await action();
    setPending(null);
    if (result.ok) toast.success(result.message);
    else toast.error(result.error);
  };

  if (status === "pending_swish" && paymentMethod === "swish") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setConfirmOpen(true)} disabled={pending !== null}>
          {pending === "confirm" ? <LoaderCircle className="animate-spin" /> : <CircleCheck />}
          Bekräfta mottagen Swish
        </Button>
        <Button variant="outline" onClick={() => setCancelOpen(true)} disabled={pending !== null}>
          {pending === "cancel" ? <LoaderCircle className="animate-spin" /> : <XCircle />}
          Avbryt / Ej betald
        </Button>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Har ni fått betalningen?</AlertDialogTitle>
              <AlertDialogDescription>
                Kontrollera i Swish-appen att <strong>{formatSek(totalSek)}</strong> har kommit in med meddelandet{" "}
                <strong>{swishReference}</strong>. Ordern markeras sedan som betald.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Inte än</AlertDialogCancel>
              <AlertDialogAction onClick={() => run("confirm", () => confirmSwishOrderAction(orderId))}>
                Ja, bekräfta betalningen
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Avbryta ordern {swishReference}?</AlertDialogTitle>
              <AlertDialogDescription>
                Gör detta om ingen betalning har kommit in. Ordern markeras som avbruten och de reserverade varorna läggs
                tillbaka i lagret.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Behåll ordern</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={() => run("cancel", () => cancelOrderAction(orderId))}
              >
                Avbryt ordern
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
        Markera som skickad / levererad
      </Button>
    );
  }

  return null;
}

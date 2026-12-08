"use client";

import * as React from "react";
import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { approveFeeSwishAction, rejectFeeSwishAction } from "@/app/actions/admin";
import { useT } from "@/components/i18n/i18n-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** "Godkänn" (publishes the shop) and "Avvisa" (with a note to the company) on /admin. */
export function FeeRequestActions({
  requestId,
  companyName,
  amountLabel,
  reference,
}: {
  requestId: string;
  companyName: string;
  amountLabel: string;
  reference: string;
}) {
  const t = useT();
  const [pending, startTransition] = React.useTransition();
  const [approveOpen, setApproveOpen] = React.useState(false);
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [note, setNote] = React.useState("");

  const approve = () =>
    startTransition(async () => {
      const result = await approveFeeSwishAction(requestId);
      if (result.ok) {
        toast.success(t(result.message ?? ""));
        setApproveOpen(false);
      } else toast.error(t(result.error));
    });

  const reject = () =>
    startTransition(async () => {
      const result = await rejectFeeSwishAction(requestId, note);
      if (result.ok) {
        toast.success(t(result.message ?? ""));
        setRejectOpen(false);
      } else toast.error(t(result.error));
    });

  return (
    <div className="flex flex-wrap gap-2">
      <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
        <AlertDialogTrigger asChild>
          <Button type="button" disabled={pending}>
            <CircleCheck /> {t("Godkänn")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Godkänna betalningen från {namn}?", { namn: companyName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Godkänn bara om ni ser {belopp} med meddelandet {ref} i Swish-appen. Butiken publiceras direkt.", {
                belopp: amountLabel,
                ref: reference,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t("Avbryt")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                approve();
              }}
              disabled={pending}
            >
              {pending && <LoaderCircle className="animate-spin" />}
              {t("Godkänn och publicera")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" disabled={pending}>
            <CircleX /> {t("Avvisa")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Avvisa betalningen från {namn}?", { namn: companyName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("UF-företaget ser ert meddelande och kan swisha och skicka in igen.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor={`avvisa-${requestId}`}>{t("Meddelande till UF-företaget (valfritt)")}</Label>
            <Textarea
              id={`avvisa-${requestId}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder={t("T.ex. Vi hittar ingen betalning med det meddelandet.")}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t("Avbryt")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                reject();
              }}
              disabled={pending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending && <LoaderCircle className="animate-spin" />}
              {t("Avvisa")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";

import { useT } from "@/components/i18n/i18n-provider";
import { ContactForm } from "@/components/storefront/contact-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function CompanyContactButton({
  companyId,
  companyName,
  contactEmail,
  preview = false,
}: {
  companyId: string;
  companyName: string;
  contactEmail: string | null;
  preview?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const t = useT();
  return (
    <>
      <Button variant="navy" onClick={() => setOpen(true)}>
        <MessageCircle /> {t("Kontakta oss")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Kontakta {namn}", { namn: companyName })}</DialogTitle>
            <DialogDescription>
              {t("Ställ en fråga, be om en offert eller boka en tjänst – teamet svarar via e-post.")}
            </DialogDescription>
          </DialogHeader>
          <ContactForm
            companyId={companyId}
            companyName={companyName}
            contactEmail={contactEmail}
            preview={preview}
            onSent={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

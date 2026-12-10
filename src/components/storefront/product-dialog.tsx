"use client";

import * as React from "react";
import { CreditCard, MessageCircle, PackageCheck, ShoppingBag, Smartphone, Store, Truck } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { useT } from "@/components/i18n/i18n-provider";
import { FillImage } from "@/components/marketplace/media-image";
import { ContactForm } from "@/components/storefront/contact-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Product, PublicCompany } from "@/lib/types";
import { formatSek } from "@/lib/utils";

export type StoreCompany = Pick<
  PublicCompany,
  "id" | "slug" | "name" | "logoUrl" | "contactEmail" | "shippingFeeSek" | "acceptsStripe" | "acceptsSwish"
>;

export function ProductDialog({
  product,
  company,
  open,
  onOpenChange,
  preview = false,
}: {
  product: Product | null;
  company: StoreCompany;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preview?: boolean;
}) {
  const { addItem, setOpen: setCartOpen } = useCart();
  const t = useT();
  const [quantity, setQuantity] = React.useState(1);
  const [tab, setTab] = React.useState("bestall");

  // Reset when another product is opened (state is kept per product id).
  const [shownId, setShownId] = React.useState<string | null>(null);
  if (product && product.id !== shownId) {
    setShownId(product.id);
    setQuantity(1);
    setTab("bestall");
  }

  if (!product) return null;

  const soldOut = product.stock === 0;
  const canCheckout = company.acceptsStripe || company.acceptsSwish;

  const addToCart = () => {
    addItem(
      { id: company.id, slug: company.slug, name: company.name, logoUrl: company.logoUrl },
      {
        productId: product.id,
        name: product.name,
        priceSek: product.priceSek,
        imageUrl: product.imageUrl,
        type: product.type,
        maxQuantity: product.stock,
      },
      quantity,
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="grid md:grid-cols-[1fr_1.1fr]">
          <div className="relative aspect-[4/3] bg-muted md:aspect-auto md:min-h-full">
            <FillImage src={product.imageUrl} alt={product.name} sizes="(min-width: 768px) 360px, 100vw" />
          </div>
          <div className="flex flex-col gap-5 p-6">
            <DialogHeader className="gap-2 text-left">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t(product.type === "service" ? "Tjänst från {namn}" : "Produkt från {namn}", { namn: company.name })}
              </p>
              <DialogTitle className="pr-8 text-2xl font-extrabold tracking-tight">{product.name}</DialogTitle>
              <p className="text-2xl font-extrabold text-brand-strong tabular-nums">{formatSek(product.priceSek)}</p>
              <DialogDescription className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                {product.description || t("Kontakta UF-företaget för mer information.")}
              </DialogDescription>
            </DialogHeader>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="w-full">
                <TabsTrigger value="bestall">
                  <ShoppingBag /> {t("Beställ")}
                </TabsTrigger>
                <TabsTrigger value="kontakta">
                  <MessageCircle /> {t("Kontakta")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="bestall" className="grid gap-4 pt-2">
                <ul className="grid gap-2 text-sm">
                  <li className="flex items-center gap-2">
                    <PackageCheck className="size-4 text-brand-strong" aria-hidden />
                    {soldOut
                      ? t("Slutsåld just nu")
                      : product.stock === null
                        ? product.type === "service"
                          ? t("Bokas direkt och UF-företaget kontaktar dig")
                          : t("Tillverkas på beställning")
                        : t("{antal} st i lager", { antal: product.stock })}
                  </li>
                  {product.type === "product" && (
                    <li className="flex items-center gap-2">
                      <Truck className="size-4 text-brand-strong" aria-hidden />
                      {t("Frakt {pris} eller gratis upphämtning", { pris: formatSek(company.shippingFeeSek) })}
                    </li>
                  )}
                  {company.acceptsStripe && (
                    <li className="flex items-center gap-2">
                      <CreditCard className="size-4 text-brand-strong" aria-hidden />
                      {t("Betala direkt med kort eller Klarna")}
                    </li>
                  )}
                  {company.acceptsSwish && (
                    <li className="flex items-start gap-2">
                      <Smartphone className="mt-0.5 size-4 shrink-0 text-sun-strong" aria-hidden />
                      <span>
                        {t("Betala med Swish. Swish-nummer och ett unikt referensnummer visas när du lagt din beställning.")}
                      </span>
                    </li>
                  )}
                </ul>

                {canCheckout ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <QuantityStepper
                      value={quantity}
                      max={product.stock}
                      label={product.name}
                      onChange={(q) => setQuantity(Math.max(1, q))}
                    />
                    <Button size="lg" className="flex-1" disabled={soldOut || preview} onClick={addToCart}>
                      <ShoppingBag /> {soldOut ? t("Slutsåld") : t("Lägg i varukorg · {pris}", { pris: formatSek(product.priceSek * quantity) })}
                    </Button>
                    {!preview && (
                      <Button
                        variant="link"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          onOpenChange(false);
                          setCartOpen(true);
                        }}
                      >
                        {t("Visa varukorgen")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-sun-soft p-4 text-sm text-amber-900">
                    <Store className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <p>
                      {t("Butiken förbereder sina betalningsalternativ. Skicka ett meddelande under Kontakta så hör UF-företaget av sig!")}
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="kontakta" className="pt-2">
                <ContactForm
                  companyId={company.id}
                  companyName={company.name}
                  contactEmail={company.contactEmail}
                  productId={product.id}
                  productName={product.name}
                  preview={preview}
                  onSent={() => onOpenChange(false)}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

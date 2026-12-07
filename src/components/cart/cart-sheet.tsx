"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Store, Trash2 } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatSek, isPreoptimizedImage } from "@/lib/utils";

export function CartSheet() {
  const { cart, count, subtotal, isOpen, setOpen, setQuantity, removeItem, clear } = useCart();
  const empty = cart.items.length === 0;
  const t = useT();

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="right" className="gap-0">
        <SheetHeader className="border-b pb-4">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <ShoppingBag className="size-5 text-brand-strong" /> {t("Varukorg")}
            {count > 0 && <span className="text-sm font-medium text-muted-foreground">{t("({antal} st)", { antal: count })}</span>}
          </SheetTitle>
          <SheetDescription>
            {cart.company ? (
              <>
                {t("Du handlar från")}{" "}
                <Link
                  href={`/uf/${cart.company.slug}`}
                  className="font-semibold text-foreground underline-offset-4 hover:underline"
                  onClick={() => setOpen(false)}
                >
                  {cart.company.name}
                </Link>
              </>
            ) : (
              t("En varukorg per UF-företag – enkelt för både dig och eleverna.")
            )}
          </SheetDescription>
        </SheetHeader>

        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
              <ShoppingBag className="size-7" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold">{t("Varukorgen är tom")}</p>
              <p className="text-sm text-muted-foreground">{t("Hitta något fint från ett UF-företag nära dig.")}</p>
            </div>
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/utforska">
                {t("Utforska UF-företag")} <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-4" aria-label={t("Varor i varukorgen")}>
              {cart.items.map((item) => (
                <li key={item.productId} className="flex gap-3 py-4">
                  <div className="relative size-18 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill sizes="72px" unoptimized={isPreoptimizedImage(item.imageUrl)} className="object-cover" />
                    ) : (
                      <Store className="absolute inset-0 m-auto size-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm leading-snug font-semibold">{item.name}</p>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="-mt-1 -mr-1 text-muted-foreground"
                        aria-label={t("Ta bort {namn}", { namn: item.name })}
                        onClick={() => removeItem(item.productId)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <QuantityStepper
                        value={item.quantity}
                        max={item.maxQuantity}
                        label={item.name}
                        onChange={(q) => setQuantity(item.productId, q)}
                      />
                      <span className="text-sm font-semibold tabular-nums">{formatSek(item.priceSek * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <SheetFooter className="gap-3 border-t bg-card">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("Delsumma")}</span>
                <span className="text-base font-bold tabular-nums">{formatSek(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">{t("Leverans och betalsätt (kort, Klarna eller Swish) väljer du i kassan.")}</p>
              <Button asChild size="lg" className="w-full" onClick={() => setOpen(false)}>
                <Link href="/kassa">
                  {t("Till kassan")} <ArrowRight />
                </Link>
              </Button>
              <Separator />
              <Button variant="ghost" size="sm" className="self-center text-muted-foreground" onClick={clear}>
                {t("Töm varukorgen")}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

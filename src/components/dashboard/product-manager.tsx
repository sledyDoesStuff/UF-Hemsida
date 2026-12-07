"use client";

import * as React from "react";
import Link from "next/link";
import { LoaderCircle, Package, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteProductAction, saveProductAction, setProductActiveAction } from "@/app/dashboard/actions";
import {
  EMPTY_PRODUCT,
  ProductFields,
  draftFromProduct,
  draftToValues,
  validateProduct,
} from "@/components/dashboard/product-form";
import { FillImage } from "@/components/marketplace/media-image";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { MAX_PRODUCTS, MAX_PRODUCTS_MESSAGE, PLANS, type PlanId } from "@/lib/plans";
import type { Product } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";

function stockLabel(product: Product): string {
  if (product.stock === null) return product.type === "service" ? "Bokas vid förfrågan" : "Obegränsat lager";
  if (product.stock === 0) return "Slut i lager";
  return `${product.stock} st i lager`;
}

function limitReason(plan: PlanId): string {
  const limit = PLANS[plan].visibleProductLimit;
  return plan === "plus"
    ? `Plus visar ${limit} åt gången – dölj en annan produkt först.`
    : `Bas visar ${limit} åt gången. Dölj en annan produkt eller uppgradera till Plus.`;
}

export function ProductManager({ products, plan }: { products: Product[]; plan: PlanId }) {
  const [optimistic, setOptimistic] = React.useOptimistic(
    products,
    (state, update: { id: string; isActive: boolean }) =>
      state.map((p) => (p.id === update.id ? { ...p, isActive: update.isActive } : p)),
  );
  const [, startTransition] = React.useTransition();
  const [editor, setEditor] = React.useState<{ open: boolean; product: Product | null; key: number }>({
    open: false,
    product: null,
    key: 0,
  });
  const [toDelete, setToDelete] = React.useState<Product | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const openEditor = (product: Product | null) => setEditor((e) => ({ open: true, product, key: e.key + 1 }));
  const limit = PLANS[plan].visibleProductLimit;
  const visibleCount = optimistic.filter((p) => p.isActive).length;
  const atLimit = visibleCount >= limit;
  const full = optimistic.length >= MAX_PRODUCTS;

  const toggleActive = (product: Product, isActive: boolean) =>
    startTransition(async () => {
      setOptimistic({ id: product.id, isActive });
      const result = await setProductActiveAction(product.id, isActive);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const result = await deleteProductAction(toDelete.id);
    setDeleting(false);
    setToDelete(null);
    if (result.ok) toast.success(result.message);
    else toast.error(result.error);
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Produkter &amp; tjänster</h2>
          <p className="text-muted-foreground">Det här visas under &quot;Våra produkter &amp; tjänster&quot; i er butik.</p>
        </div>
        <Button size="lg" onClick={() => openEditor(null)} disabled={full} title={full ? MAX_PRODUCTS_MESSAGE : undefined}>
          <Plus /> Lägg till
        </Button>
      </div>

      {optimistic.length > 0 && (
        <div className="flex flex-col gap-4 rounded-3xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="grid min-w-0 flex-1 gap-2 sm:max-w-md">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-semibold">
                {visibleCount} av {limit} synliga i butiken
              </span>
              <span className="text-xs text-muted-foreground">
                {PLANS[plan].name} · dolda produkter räknas inte
              </span>
            </p>
            <Progress value={(visibleCount / limit) * 100} label={`${visibleCount} av ${limit} synliga produkter`} />
          </div>
          {plan === "bas" && (
            <Button asChild variant={atLimit ? "navy" : "outline"} size="sm" className="self-start sm:self-center">
              <Link href="/dashboard/abonnemang">
                <Sparkles /> Visa upp till {PLANS.plus.visibleProductLimit} med Plus
              </Link>
            </Button>
          )}
        </div>
      )}

      {optimistic.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
          <Package className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">Inga produkter än</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Lägg till det ni säljer – en bild, ett pris och en kort beskrivning räcker långt.
          </p>
          <Button onClick={() => openEditor(null)} className="mt-2">
            <Plus /> Lägg till första produkten
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3">
          {optimistic.map((product) => (
            <li
              key={product.id}
              className={cn(
                "flex flex-col gap-4 rounded-3xl border bg-card p-4 sm:flex-row sm:items-center",
                !product.isActive && "bg-card/60",
              )}
            >
              <div className={cn("relative size-20 shrink-0 overflow-hidden rounded-2xl bg-muted", !product.isActive && "opacity-60")}>
                <FillImage src={product.imageUrl} alt="" sizes="80px" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{product.name}</h3>
                  <Badge variant="outline">{product.type === "product" ? "Produkt" : "Tjänst"}</Badge>
                  {!product.isActive && <Badge variant="muted">Dold</Badge>}
                  {product.stock === 0 && <Badge variant="destructive">Slut i lager</Badge>}
                </div>
                {product.description && (
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{product.description}</p>
                )}
                <p className="mt-1 text-sm">
                  <strong>{formatSek(product.priceSek)}</strong>
                  <span className="text-muted-foreground"> · {stockLabel(product)}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="mr-2 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <Switch
                    checked={product.isActive}
                    onCheckedChange={(checked) => toggleActive(product, checked)}
                    disabled={!product.isActive && atLimit}
                    title={!product.isActive && atLimit ? limitReason(plan) : undefined}
                    aria-label={`Visa ${product.name} i butiken`}
                  />
                  Visas
                </label>
                <Button variant="outline" size="sm" onClick={() => openEditor(product)}>
                  <Pencil /> Redigera
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setToDelete(product)}
                  aria-label={`Ta bort ${product.name}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editor.open} onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}>
        <DialogContent className="sm:max-w-xl">
          <ProductEditor
            key={editor.key}
            product={editor.product}
            lockedReason={atLimit && !editor.product?.isActive ? limitReason(plan) : null}
            onDone={() => setEditor((e) => ({ ...e, open: false }))}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ta bort {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Produkten försvinner från butiken. Tidigare beställningar påverkas inte. Vill ni bara pausa försäljningen
              kan ni dölja produkten i stället.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting && <LoaderCircle className="animate-spin" />} Ta bort
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ProductEditor({
  product,
  lockedReason,
  onDone,
}: {
  product: Product | null;
  /** The visible-product limit is reached: new products start hidden. */
  lockedReason: string | null;
  onDone: () => void;
}) {
  const [draft, setDraft] = React.useState(() =>
    product ? draftFromProduct(product) : { ...EMPTY_PRODUCT, isActive: lockedReason === null },
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, startTransition] = React.useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateProduct(draft);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    startTransition(async () => {
      const result = await saveProductAction(draftToValues(draft), product?.id);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      onDone();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{product ? "Redigera produkt" : "Ny produkt eller tjänst"}</DialogTitle>
        <DialogDescription>Kunderna ser namn, bild, pris och beskrivning i er butik.</DialogDescription>
      </DialogHeader>
      <ProductFields
        draft={draft}
        onChange={setDraft}
        errors={errors}
        idPrefix="produkt"
        showActive
        activeLockedReason={lockedReason}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          Avbryt
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" />}
          {product ? "Spara ändringar" : "Lägg till"}
        </Button>
      </DialogFooter>
    </form>
  );
}

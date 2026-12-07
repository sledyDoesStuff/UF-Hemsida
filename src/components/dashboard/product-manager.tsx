"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import Link from "next/link";
import { LoaderCircle, Package, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteProductAction, saveProductAction, setProductActiveAction } from "@/app/actions/dashboard";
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
import type { Translate } from "@/lib/i18n/translate";
import type { Product } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";

function stockLabel(product: Product, t: Translate): string {
  if (product.stock === null) return product.type === "service" ? t("Bokas vid förfrågan") : t("Obegränsat lager");
  if (product.stock === 0) return t("Slut i lager");
  return t("{antal} st i lager", { antal: product.stock });
}

function limitReason(plan: PlanId, t: Translate): string {
  const limit = PLANS[plan].visibleProductLimit;
  return plan === "plus"
    ? t("Plus visar {antal} åt gången – dölj en annan produkt först.", { antal: limit })
    : t("Bas visar {antal} åt gången. Dölj en annan produkt eller uppgradera till Plus.", { antal: limit });
}

export function ProductManager({ products, plan }: { products: Product[]; plan: PlanId }) {
  const t = useT();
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
      if (result.ok) toast.success(t(result.message ?? ""));
      else toast.error(t(result.error));
    });

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const result = await deleteProductAction(toDelete.id);
    setDeleting(false);
    setToDelete(null);
    if (result.ok) toast.success(t(result.message ?? ""));
    else toast.error(t(result.error));
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("Produkter & tjänster")}</h2>
          <p className="text-muted-foreground">{t("Det här visas under ”Våra produkter & tjänster” i er butik.")}</p>
        </div>
        <Button size="lg" onClick={() => openEditor(null)} disabled={full} title={full ? t(MAX_PRODUCTS_MESSAGE) : undefined}>
          <Plus /> {t("Lägg till")}
        </Button>
      </div>

      {optimistic.length > 0 && (
        <div className="flex flex-col gap-4 rounded-3xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="grid min-w-0 flex-1 gap-2 sm:max-w-md">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-semibold">
                {t("{antal} av {max} synliga i butiken", { antal: visibleCount, max: limit })}
              </span>
              <span className="text-xs text-muted-foreground">
                {t(PLANS[plan].name)} · {t("dolda produkter räknas inte")}
              </span>
            </p>
            <Progress value={(visibleCount / limit) * 100} label={t("{antal} av {max} synliga produkter", { antal: visibleCount, max: limit })} />
          </div>
          {plan === "bas" && (
            <Button asChild variant={atLimit ? "navy" : "outline"} size="sm" className="self-start sm:self-center">
              <Link href="/dashboard/abonnemang">
                <Sparkles /> {t("Visa upp till {antal} med Plus", { antal: PLANS.plus.visibleProductLimit })}
              </Link>
            </Button>
          )}
        </div>
      )}

      {optimistic.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
          <Package className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">{t("Inga produkter än")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("Lägg till det ni säljer – en bild, ett pris och en kort beskrivning räcker långt.")}
          </p>
          <Button onClick={() => openEditor(null)} className="mt-2">
            <Plus /> {t("Lägg till första produkten")}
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
                  <Badge variant="outline">{product.type === "product" ? t("Produkt") : t("Tjänst")}</Badge>
                  {!product.isActive && <Badge variant="muted">{t("Dold")}</Badge>}
                  {product.stock === 0 && <Badge variant="destructive">{t("Slut i lager")}</Badge>}
                </div>
                {product.description && (
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{product.description}</p>
                )}
                <p className="mt-1 text-sm">
                  <strong>{formatSek(product.priceSek)}</strong>
                  <span className="text-muted-foreground"> · {stockLabel(product, t)}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="mr-2 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <Switch
                    checked={product.isActive}
                    onCheckedChange={(checked) => toggleActive(product, checked)}
                    disabled={!product.isActive && atLimit}
                    title={!product.isActive && atLimit ? limitReason(plan, t) : undefined}
                    aria-label={t("Visa {namn} i butiken", { namn: product.name })}
                  />
                  {t("Visas")}
                </label>
                <Button variant="outline" size="sm" onClick={() => openEditor(product)}>
                  <Pencil /> {t("Redigera")}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setToDelete(product)}
                  aria-label={t("Ta bort {namn}", { namn: product.name })}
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
            lockedReason={atLimit && !editor.product?.isActive ? limitReason(plan, t) : null}
            onDone={() => setEditor((e) => ({ ...e, open: false }))}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Ta bort {namn}?", { namn: toDelete?.name ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Produkten försvinner från butiken. Tidigare beställningar påverkas inte. Vill ni bara pausa försäljningen kan ni dölja produkten i stället.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t("Avbryt")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting && <LoaderCircle className="animate-spin" />} {t("Ta bort")}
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
  const t = useT();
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
        toast.error(t(result.error));
        return;
      }
      toast.success(t(result.message ?? ""));
      onDone();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{product ? t("Redigera produkt") : t("Ny produkt eller tjänst")}</DialogTitle>
        <DialogDescription>{t("Kunderna ser namn, bild, pris och beskrivning i er butik.")}</DialogDescription>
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
          {t("Avbryt")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" />}
          {product ? t("Spara ändringar") : t("Lägg till")}
        </Button>
      </DialogFooter>
    </form>
  );
}

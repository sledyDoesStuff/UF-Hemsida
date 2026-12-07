"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { Field } from "@/components/form-field";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { OfferingType, Product } from "@/lib/types";
import { type ProductFormValues, type ProductValues, fieldErrors, productInputSchema } from "@/lib/validation";

/** Form state – numbers stay strings while typing. */
export interface ProductDraft {
  name: string;
  description: string;
  type: OfferingType;
  priceSek: string;
  /** "" = no limit */
  stock: string;
  imageUrl: string | null;
  isActive: boolean;
}

export const EMPTY_PRODUCT: ProductDraft = {
  name: "",
  description: "",
  type: "product",
  priceSek: "",
  stock: "",
  imageUrl: null,
  isActive: true,
};

export function draftFromProduct(
  product: Pick<Product, "name" | "description" | "type" | "priceSek" | "stock" | "imageUrl" | "isActive">,
): ProductDraft {
  return {
    name: product.name,
    description: product.description,
    type: product.type,
    priceSek: String(product.priceSek),
    stock: product.stock === null ? "" : String(product.stock),
    imageUrl: product.imageUrl,
    isActive: product.isActive,
  };
}

export function draftToValues(draft: ProductDraft): ProductFormValues {
  return {
    ...draft,
    priceSek: draft.priceSek.trim(),
    stock: draft.stock.trim() === "" ? null : draft.stock.trim(),
  };
}

/** Same schema as the server, for instant inline errors. */
export function validateProduct(
  draft: ProductDraft,
): { ok: true; value: ProductValues } | { ok: false; errors: Record<string, string> } {
  const parsed = productInputSchema.safeParse(draftToValues(draft));
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, errors: fieldErrors(parsed.error) };
}

const TYPES: { value: OfferingType; label: string; hint: string }[] = [
  { value: "product", label: "Produkt", hint: "Något fysiskt som skickas eller hämtas" },
  { value: "service", label: "Tjänst", hint: "T.ex. workshop, design eller service" },
];

export function ProductFields({
  draft,
  onChange,
  errors = {},
  idPrefix,
  showActive = false,
  activeLockedReason = null,
}: {
  draft: ProductDraft;
  onChange: (draft: ProductDraft) => void;
  errors?: Record<string, string>;
  idPrefix: string;
  showActive?: boolean;
  /** Set when the plan's visible-product limit is reached: the product can only be saved hidden. */
  activeLockedReason?: string | null;
}) {
  const t = useT();
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => onChange({ ...draft, [key]: value });

  return (
    <div className="grid gap-5">
      <RadioGroup
        value={draft.type}
        onValueChange={(value) => set("type", value as OfferingType)}
        className="grid-cols-2"
        aria-label={t("Produkt eller tjänst")}
      >
        {TYPES.map((type) => (
          <Label
            key={type.value}
            htmlFor={`${idPrefix}-typ-${type.value}`}
            className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-3.5 leading-snug transition has-data-[state=checked]:border-brand has-data-[state=checked]:bg-brand-soft/50"
          >
            <RadioGroupItem value={type.value} id={`${idPrefix}-typ-${type.value}`} className="mt-0.5" />
            <span className="grid gap-0.5">
              <span className="font-semibold">{t(type.label)}</span>
              <span className="text-xs font-normal text-muted-foreground">{t(type.hint)}</span>
            </span>
          </Label>
        ))}
      </RadioGroup>

      <Field id={`${idPrefix}-namn`} label={t("Namn")} error={errors.name}>
        <Input
          value={draft.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder={draft.type === "product" ? "t.ex. Bivaxduk 3-pack" : "t.ex. Cykelservice Bas"}
          maxLength={80}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${idPrefix}-pris`} label={t("Pris (kr)")} error={errors.priceSek}>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={draft.priceSek}
            onChange={(e) => set("priceSek", e.target.value)}
            placeholder="149"
          />
        </Field>
        <Field
          id={`${idPrefix}-lager`}
          label={t("Antal i lager")}
          optional
          error={errors.stock}
          hint={t("Tomt = ingen gräns (tjänster, beställningsvaror)")}
        >
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={draft.stock}
            onChange={(e) => set("stock", e.target.value)}
            placeholder={t("Obegränsat")}
          />
        </Field>
      </div>

      <Field id={`${idPrefix}-beskrivning`} label={t("Beskrivning")} optional error={errors.description}>
        <Textarea
          rows={3}
          value={draft.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder={t("Vad ingår, material, storlek, hur lång tid tar det…")}
          maxLength={1000}
        />
      </Field>

      <div className="grid gap-2">
        <span className="text-sm font-semibold">{t("Bild")}</span>
        <ImageUpload
          kind="product"
          label={t("Produktbild")}
          value={draft.imageUrl}
          onChange={(url) => set("imageUrl", url)}
          error={errors.imageUrl}
          className="max-w-sm"
        />
      </div>

      {showActive && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border bg-background p-4">
          <Label htmlFor={`${idPrefix}-aktiv`} className="grid gap-1 leading-snug">
            <span className="font-semibold">{t("Visas i butiken")}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {activeLockedReason && !draft.isActive ? activeLockedReason : t("Dolda produkter kan inte beställas.")}
            </span>
          </Label>
          <Switch
            id={`${idPrefix}-aktiv`}
            checked={draft.isActive}
            onCheckedChange={(v) => set("isActive", v)}
            disabled={Boolean(activeLockedReason) && !draft.isActive}
          />
        </div>
      )}
    </div>
  );
}

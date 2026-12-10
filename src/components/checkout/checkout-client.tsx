"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Info,
  LoaderCircle,
  Lock,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
  Truck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { Field } from "@/components/form-field";
import { useT } from "@/components/i18n/i18n-provider";
import { richText } from "@/components/i18n/rich-text";
import { CompanyLogo } from "@/components/marketplace/media-image";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cartStore } from "@/lib/cart/store";
import type { CheckoutInfo, DeliveryMethod, PaymentMethod } from "@/lib/types";
import { cn, formatSek, isPreoptimizedImage } from "@/lib/utils";
import { checkoutRequestSchema, fieldErrors } from "@/lib/validation";

interface CustomerState {
  name: string;
  email: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  postalCode: string;
  city: string;
  note: string;
}

const EMPTY_CUSTOMER: CustomerState = {
  name: "",
  email: "",
  phone: "",
  deliveryMethod: "shipping",
  address: "",
  postalCode: "",
  city: "",
  note: "",
};

const PAYMENT_LABEL = {
  both: { stripe: "Betala direkt med Kort / Klarna", swish: "Betala med Swish" },
  single: { stripe: "Betala säkert med Kort / Klarna", swish: "Betala med Swish" },
} as const;

/** Saved details of a signed-in customer (/installningar) – filled in, still editable. */
export type CheckoutPrefill = Partial<Pick<CustomerState, "name" | "email" | "phone" | "address" | "postalCode" | "city">>;

export function CheckoutClient({ demo, prefill, signedIn = false }: { demo: boolean; prefill?: CheckoutPrefill | null; signedIn?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, ready, subtotal, setQuantity, removeItem, clear } = useCart();
  const companyId = cart.company?.id ?? null;
  const t = useT();

  const [options, setOptions] = React.useState<CheckoutInfo | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [customer, setCustomer] = React.useState<CustomerState>(() => ({
    ...EMPTY_CUSTOMER,
    ...Object.fromEntries(Object.entries(prefill ?? {}).filter(([, value]) => value)),
  }));
  const [chosenMethod, setChosenMethod] = React.useState<PaymentMethod | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);

  // Fresh prices, stock and payment options for the cart's store.
  React.useEffect(() => {
    if (!companyId) return;
    let active = true;
    fetch(`/api/checkout/options?companyId=${companyId}`, { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(t(body.error ?? "Kunde inte ladda kassan."));
        return body as CheckoutInfo;
      })
      .then((info) => {
        if (!active) return;
        setOptions(info);
        setLoadError(null);
        if (cartStore.sync(info.products)) {
          toast.info(t("Varukorgen har uppdaterats med aktuella priser och lagersaldon."));
        }
      })
      .catch((error: Error) => {
        if (active) setLoadError(error.message);
      });
    return () => {
      active = false;
    };
  }, [companyId, reloadKey, t]);

  // Back from Stripe Checkout via "Tillbaka": release the reserved stock right away.
  const cancelledOrderId = searchParams.get("avbruten");
  const handledCancel = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!cancelledOrderId || handledCancel.current === cancelledOrderId) return;
    handledCancel.current = cancelledOrderId;
    void fetch("/api/stripe/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: cancelledOrderId }),
    }).catch(() => undefined);
    toast.info(t("Betalningen avbröts – din varukorg finns kvar."));
    router.replace("/kassa", { scroll: false });
  }, [cancelledOrderId, router, t]);

  if (!ready) return <CheckoutSkeleton />;

  if (!cart.company || cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
          <ShoppingBag className="size-7" aria-hidden />
        </span>
        <h2 className="text-xl font-bold">{t("Varukorgen är tom")}</h2>
        <p className="text-sm text-muted-foreground">{t("Lägg till något från ett UF-företag först – sedan ses vi här igen.")}</p>
        <Button asChild size="lg">
          <Link href="/utforska">
            {t("Utforska UF-företag")} <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  }

  const store = cart.company;
  const info = options?.company.id === store.id ? options : null;
  const hasPhysical = cart.items.some((i) => i.type === "product");
  const delivery: DeliveryMethod = hasPhysical ? customer.deliveryMethod : "pickup";
  const shippingFee = delivery === "shipping" ? (info?.company.shippingFeeSek ?? 0) : 0;
  const total = subtotal + shippingFee;

  const acceptsStripe = info?.company.acceptsStripe ?? false;
  const acceptsSwish = info?.company.acceptsSwish ?? false;
  const bothMethods = acceptsStripe && acceptsSwish;
  const method: PaymentMethod | null = bothMethods
    ? (chosenMethod ?? "stripe")
    : acceptsStripe
      ? "stripe"
      : acceptsSwish
        ? "swish"
        : null;
  const labelSet = bothMethods ? PAYMENT_LABEL.both : PAYMENT_LABEL.single;
  const labels = { stripe: t(labelSet.stripe), swish: t(labelSet.swish) };

  const update = (patch: Partial<CustomerState>) => {
    setCustomer((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[`customer.${key}`];
      return next;
    });
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!method || submitting) return;

    const request = {
      companyId: store.id,
      items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      customer: { ...customer, deliveryMethod: delivery },
    };
    const parsed = checkoutRequestSchema.safeParse(request);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      toast.error(t("Kontrollera dina uppgifter."));
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(method === "swish" ? "/api/orders/swish" : "/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.fieldErrors) setErrors(body.fieldErrors);
        toast.error(t(body.error ?? "Något gick fel. Försök igen."));
        if (res.status === 409 || res.status === 404) setReloadKey((k) => k + 1);
        setSubmitting(false);
        return;
      }
      if (method === "swish") {
        clear();
        router.push(`/kassa/swish/${body.orderId}`);
      } else {
        // Card/Klarna: the cart is emptied on the thank-you page once paid.
        window.location.assign(body.url);
      }
    } catch {
      toast.error(t("Kunde inte nå servern. Kontrollera din uppkoppling och försök igen."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <div className="grid gap-6">
        {demo && (
          <Alert variant="warning">
            <Info />
            <AlertTitle>{t("Demoläge")}</AlertTitle>
            <AlertDescription>
              {t("Kortbetalningen simuleras och Swish-numren är påhittade – skicka inga riktiga pengar.")}
            </AlertDescription>
          </Alert>
        )}
        {loadError && (
          <Alert variant="destructive">
            <Info />
            <AlertTitle>{t("Kassan kunde inte laddas")}</AlertTitle>
            <AlertDescription>
              {loadError}{" "}
              <button type="button" className="font-semibold underline" onClick={() => setReloadKey((k) => k + 1)}>
                {t("Försök igen")}
              </button>
            </AlertDescription>
          </Alert>
        )}

        {/* 1. Kontaktuppgifter */}
        <fieldset className="grid gap-4 rounded-3xl border bg-card p-6">
          <legend className="sr-only">{t("Dina uppgifter")}</legend>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="text-lg font-bold">1. {t("Dina uppgifter")}</h2>
            {signedIn ? (
              <p className="text-xs text-muted-foreground">{t("Beställningen sparas under Mitt konto.")}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                <Link href="/logga-in?next=/kassa" className="font-semibold text-brand-strong hover:underline">
                  {t("Logga in")}
                </Link>{" "}
                {t("för att spara beställningen i ditt konto.")}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="kassa-namn" label="Namn" error={errors["customer.name"]}>
              <Input value={customer.name} onChange={(e) => update({ name: e.target.value })} autoComplete="name" />
            </Field>
            <Field id="kassa-epost" label="E-post" error={errors["customer.email"]} hint="Orderbekräftelse och frågor om leveransen.">
              <Input
                type="email"
                value={customer.email}
                onChange={(e) => update({ email: e.target.value })}
                autoComplete="email"
              />
            </Field>
          </div>
          <Field id="kassa-telefon" label="Mobilnummer" optional error={errors["customer.phone"]}>
            <Input
              type="tel"
              value={customer.phone}
              onChange={(e) => update({ phone: e.target.value })}
              autoComplete="tel"
              inputMode="tel"
            />
          </Field>
        </fieldset>

        {/* 2. Leverans */}
        <fieldset className="grid gap-4 rounded-3xl border bg-card p-6">
          <legend className="sr-only">{t("Leverans")}</legend>
          <h2 className="text-lg font-bold">2. {t("Leverans")}</h2>
          {hasPhysical ? (
            <>
              <RadioGroup
                value={customer.deliveryMethod}
                onValueChange={(value) => update({ deliveryMethod: value as DeliveryMethod })}
                className="grid gap-3 sm:grid-cols-2"
                aria-label={t("Leveranssätt")}
              >
                <ChoiceCard value="shipping" id="leverans-frakt" active={customer.deliveryMethod === "shipping"}>
                  <Truck className="size-5 text-brand-strong" aria-hidden />
                  <span className="grid">
                    <span className="font-semibold">{t("Hemleverans")}</span>
                    <span className="text-xs text-muted-foreground">
                      {info ? t("{pris} · skickas av UF-företaget", { pris: formatSek(info.company.shippingFeeSek) }) : t("Frakt enligt butiken")}
                    </span>
                  </span>
                </ChoiceCard>
                <ChoiceCard value="pickup" id="leverans-hamta" active={customer.deliveryMethod === "pickup"}>
                  <Store className="size-5 text-brand-strong" aria-hidden />
                  <span className="grid">
                    <span className="font-semibold">{t("Hämta själv")}</span>
                    <span className="text-xs text-muted-foreground">{t("0 kr · vi kommer överens om plats")}</span>
                  </span>
                </ChoiceCard>
              </RadioGroup>
              {customer.deliveryMethod === "shipping" && (
                <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1.4fr]">
                  <Field id="kassa-adress" label="Gatuadress" error={errors["customer.address"]}>
                    <Input
                      value={customer.address}
                      onChange={(e) => update({ address: e.target.value })}
                      autoComplete="street-address"
                    />
                  </Field>
                  <Field id="kassa-postnr" label="Postnummer" error={errors["customer.postalCode"]}>
                    <Input
                      value={customer.postalCode}
                      onChange={(e) => update({ postalCode: e.target.value })}
                      autoComplete="postal-code"
                      inputMode="numeric"
                      placeholder="123 45"
                    />
                  </Field>
                  <Field id="kassa-ort" label="Ort" error={errors["customer.city"]}>
                    <Input
                      value={customer.city}
                      onChange={(e) => update({ city: e.target.value })}
                      autoComplete="address-level2"
                    />
                  </Field>
                </div>
              )}
            </>
          ) : (
            <p className="flex items-start gap-2 rounded-2xl bg-secondary/60 p-4 text-sm">
              <Wrench className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
              {t("Du beställer tjänster – UF-företaget kontaktar dig för att boka tid och plats. Ingen frakt.")}
            </p>
          )}
          <Field id="kassa-meddelande" label="Meddelande till UF-företaget" optional error={errors["customer.note"]}>
            <Textarea
              rows={3}
              value={customer.note}
              onChange={(e) => update({ note: e.target.value })}
              placeholder={t("T.ex. önskad upphämtningsdag eller storlek")}
            />
          </Field>
        </fieldset>

        {/* 3. Betalning */}
        <fieldset className="grid gap-4 rounded-3xl border bg-card p-6">
          <legend className="sr-only">{t("Betalning")}</legend>
          <h2 className="text-lg font-bold">3. {t("Betalning")}</h2>
          {!info && !loadError ? (
            <Skeleton className="h-20 rounded-2xl" />
          ) : !method ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-sun-soft p-4 text-sm text-amber-900">
              <Store className="mt-0.5 size-5 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">{t("Butiken förbereder sina betalningsalternativ")}</p>
                <p className="mt-1">
                  {t("Det går inte att beställa från {namn} ännu.", { namn: store.name })}{" "}
                  <Link href={`/uf/${store.slug}`} className="font-semibold underline">
                    {t("Skicka ett meddelande")}
                  </Link>{" "}
                  {t("så hör de av sig.")}
                </p>
              </div>
            </div>
          ) : bothMethods ? (
            <RadioGroup
              value={method}
              onValueChange={(value) => setChosenMethod(value as PaymentMethod)}
              className="grid gap-3"
              aria-label={t("Betalsätt")}
            >
              <ChoiceCard value="stripe" id="betala-kort" active={method === "stripe"}>
                <CreditCard className="size-5 text-navy" aria-hidden />
                <span className="grid">
                  <span className="font-semibold">{labels.stripe}</span>
                  <span className="text-xs text-muted-foreground">{t("Säker betalning via Stripe – kort, Apple Pay/Google Pay eller Klarna.")}</span>
                </span>
              </ChoiceCard>
              <ChoiceCard value="swish" id="betala-swish" active={method === "swish"}>
                <Smartphone className="size-5 text-sun-strong" aria-hidden />
                <span className="grid">
                  <span className="font-semibold">{labels.swish}</span>
                  <span className="text-xs text-muted-foreground">{t("Du får QR-kod och ett unikt referensnummer efter beställningen.")}</span>
                </span>
              </ChoiceCard>
            </RadioGroup>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-primary bg-brand-soft/40 p-4">
              {method === "stripe" ? (
                <CreditCard className="mt-0.5 size-5 shrink-0 text-navy" aria-hidden />
              ) : (
                <Smartphone className="mt-0.5 size-5 shrink-0 text-sun-strong" aria-hidden />
              )}
              <span className="grid">
                <span className="font-semibold">{labels[method]}</span>
                <span className="text-xs text-muted-foreground">
                  {method === "stripe"
                    ? t("Säker betalning via Stripe – kort, Apple Pay/Google Pay eller Klarna.")
                    : t("Du får Swish-nummer, QR-kod och ett unikt referensnummer efter beställningen.")}
                </span>
              </span>
            </div>
          )}
        </fieldset>
      </div>

      {/* Sammanfattning */}
      <aside className="grid gap-4 lg:sticky lg:top-24">
        <div className="rounded-3xl border bg-card p-6">
          <div className="flex items-center gap-3">
            <CompanyLogo name={store.name} src={store.logoUrl} className="size-11 rounded-xl" sizes="44px" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("Du handlar från")}</p>
              <Link href={`/uf/${store.slug}`} className="block truncate font-bold hover:underline">
                {store.name}
              </Link>
            </div>
          </div>
          <ul className="mt-5 divide-y" aria-label={t("Varor")}>
            {cart.items.map((item) => (
              <li key={item.productId} className="flex gap-3 py-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" unoptimized={isPreoptimizedImage(item.imageUrl)} className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                    <button
                      type="button"
                      className="text-muted-foreground transition hover:text-destructive"
                      aria-label={t("Ta bort {namn}", { namn: item.name })}
                      onClick={() => removeItem(item.productId)}
                    >
                      <Trash2 className="size-4" />
                    </button>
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
          <dl className="mt-2 grid gap-1.5 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("Delsumma")}</dt>
              <dd className="tabular-nums">{formatSek(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{delivery === "shipping" ? t("Frakt") : t("Leverans")}</dt>
              <dd className="tabular-nums">{delivery === "shipping" ? formatSek(shippingFee) : "0 kr"}</dd>
            </div>
            <div className="mt-2 flex justify-between text-lg font-extrabold">
              <dt>{t("Att betala")}</dt>
              <dd className="tabular-nums">{formatSek(total)}</dd>
            </div>
          </dl>
          <Button
            type="submit"
            size="xl"
            variant={method === "swish" ? "amber" : "default"}
            className="mt-5 w-full"
            disabled={!method || submitting || !info}
          >
            {submitting ? (
              <LoaderCircle className="animate-spin" />
            ) : method === "swish" ? (
              <Smartphone />
            ) : (
              <Lock />
            )}
            {method ? labels[method] : t("Butiken förbereder sina betalningsalternativ")}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            {method === "swish"
              ? t("Varorna reserveras åt dig. Swisha direkt efter beställningen så kan UF-företaget bekräfta.")
              : t("Du skickas vidare till Stripes säkra betalsida.")}
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {richText(t("Genom att beställa godkänner du <villkor>villkoren</villkor>. Så hanterar vi dina uppgifter: <integritet>integritet</integritet>."), {
              villkor: (chunk) => (
                <Link href="/villkor" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
                  {chunk}
                </Link>
              ),
              integritet: (chunk) => (
                <Link href="/integritet" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
                  {chunk}
                </Link>
              ),
            })}
          </p>
        </div>
        <Button asChild variant="ghost" className="justify-self-start">
          <Link href={`/uf/${store.slug}`}>
            <ArrowLeft /> {t("Fortsätt handla hos {namn}", { namn: store.name })}
          </Link>
        </Button>
      </aside>
    </form>
  );
}

function ChoiceCard({
  value,
  id,
  active,
  children,
}: {
  value: string;
  id: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition",
        active ? "border-primary bg-brand-soft/40" : "border-border bg-card hover:border-emerald-200",
      )}
    >
      <RadioGroupItem value={value} id={id} className="mt-0.5" />
      <span className="flex flex-1 items-start gap-3">{children}</span>
    </label>
  );
}

export function CheckoutSkeleton() {
  const t = useT();
  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]" role="status" aria-label={t("Laddar kassan…")}>
      <div className="grid gap-6">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
      </div>
      <Skeleton className="h-96 rounded-3xl" />
    </div>
  );
}

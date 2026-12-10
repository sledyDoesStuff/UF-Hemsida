"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { plural } from "@/lib/i18n/translate";
import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Eye,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Rocket,
  Save,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { createCompanyAction } from "@/app/actions/dashboard";
import { PreviewFrame } from "@/components/dashboard/preview-frame";
import {
  EMPTY_PRODUCT,
  type ProductDraft,
  ProductFields,
  draftToValues,
  validateProduct,
} from "@/components/dashboard/product-form";
import {
  BASICS_KEYS,
  BasicsFields,
  CONTACT_KEYS,
  ContactFields,
  EMPTY_PROFILE,
  PITCH_KEYS,
  PitchFields,
  type ProfileDraft,
  type ProfileKey,
  type TeamDraft,
  TeamEditor,
  buildPreviewStorefront,
  cleanTeam,
  newTeamMember,
  profileDraftToValues,
  teamToValues,
  validateProfile,
  validateTeam,
} from "@/components/dashboard/profile-fields";
import { FillImage } from "@/components/marketplace/media-image";
import { StorefrontView } from "@/components/storefront/storefront-view";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useUnsavedChangesWarning } from "@/hooks/use-unsaved-changes";
import { CATEGORY_BY_SLUG, CURRENT_SCHOOL_YEAR, REGION_BY_SLUG } from "@/lib/constants";
import { LISTING_FEE_SEK, PLANS } from "@/lib/plans";
import { cn, formatSek, slugify } from "@/lib/utils";

const STEPS = [
  { title: "Företaget", lead: "Vad heter ert UF-företag och var finns ni?" },
  { title: "Pitch & bilder", lead: "Första intrycket: berätta vad ni gör och visa upp er." },
  { title: "Teamet", lead: "Vilka driver företaget? Kunder handlar gärna av människor de kan se." },
  { title: "Sociala medier & frakt", lead: "Var kan kunderna följa er, och vad kostar frakten?" },
  { title: "Produkter & tjänster", lead: "Lägg till det ni säljer med bild och pris." },
  { title: "Granska & publicera", lead: "Titta på förhandsvisningen och betala registreringsavgiften. Sedan är ni live!" },
] as const;

const LAST = STEPS.length - 1;
/** Everything starts on Bas – more products can be added (hidden) or shown with Plus afterwards. */
const WIZARD_PRODUCT_LIMIT = PLANS.bas.visibleProductLimit;
/** One validation toast at a time; closed again as soon as the user moves to another step. */
const VALIDATION_TOAST = "wizard-validation";
const STEP_KEYS: Partial<Record<number, readonly ProfileKey[]>> = { 0: BASICS_KEYS, 1: PITCH_KEYS, 3: CONTACT_KEYS };

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

export function OnboardingWizard() {
  const t = useT();
  const [step, setStep] = React.useState(0);
  const [furthest, setFurthest] = React.useState(0);
  const [profile, setProfile] = React.useState<ProfileDraft>(EMPTY_PROFILE);
  const [team, setTeam] = React.useState<TeamDraft[]>(() => [newTeamMember()]);
  const [products, setProducts] = React.useState<ProductDraft[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [teamErrors, setTeamErrors] = React.useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = React.useState(false);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState<"pay" | "draft" | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const [editor, setEditor] = React.useState<{ open: boolean; index: number | null; key: number }>({
    open: false,
    index: null,
    key: 0,
  });
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  useUnsavedChangesWarning(touched && submitting === null);

  const storefront = React.useMemo(
    () => buildPreviewStorefront({ profile, team, products }),
    [profile, team, products],
  );
  const storePath = `/uf/${slugify(profile.name) || "ert-uf-foretag"}`;

  const patchProfile = (change: Partial<ProfileDraft>) => {
    setProfile((p) => ({ ...p, ...change }));
    setTouched(true);
  };
  const changeTeam = (next: TeamDraft[]) => {
    setTeam(next);
    setTouched(true);
  };

  const errorsForStep = (index: number) => {
    const keys = STEP_KEYS[index];
    const profileErrors = keys ? validateProfile(profile, keys) : {};
    let memberErrors: Record<string, string> = {};
    if (index === 2) {
      memberErrors = validateTeam(team);
      if (!Object.keys(memberErrors).length && cleanTeam(team).length === 0) {
        memberErrors = { team: "Lägg till minst en person i teamet." };
      }
    }
    return { profileErrors, memberErrors, ok: !Object.keys(profileErrors).length && !Object.keys(memberErrors).length };
  };

  const goTo = (index: number) => {
    setStep(index);
    setFurthest((f) => Math.max(f, index));
    toast.dismiss(VALIDATION_TOAST);
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };

  const showErrors = (index: number) => {
    const result = errorsForStep(index);
    setErrors(result.profileErrors);
    setTeamErrors(result.memberErrors);
    return result.ok;
  };

  const next = () => {
    if (!showErrors(step)) {
      toast.error(t("Kontrollera de markerade fälten."), { id: VALIDATION_TOAST });
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-wizard-step] [aria-invalid=true]")?.focus());
      return;
    }
    goTo(Math.min(step + 1, LAST));
  };

  const back = () => {
    setErrors({});
    setTeamErrors({});
    goTo(Math.max(step - 1, 0));
  };

  const jumpTo = (index: number) => {
    if (index === step || index > furthest) return;
    // Moving forward still requires the current step to be valid.
    if (index > step && !showErrors(step)) {
      toast.error(t("Kontrollera de markerade fälten först."), { id: VALIDATION_TOAST });
      return;
    }
    setErrors({});
    setTeamErrors({});
    goTo(index);
  };

  const submit = async (payNow: boolean) => {
    for (let index = 0; index < LAST; index++) {
      if (!errorsForStep(index).ok) {
        goTo(index);
        showErrors(index);
        toast.error(t("Något saknas i steget ”{steg}”.", { steg: t(STEPS[index].title) }), { id: VALIDATION_TOAST });
        return;
      }
    }
    if (!confirmed) {
      setConfirmError(t("Bekräfta att ert UF-företag är registrerat hos Ung Företagsamhet."));
      return;
    }
    setSubmitting(payNow ? "pay" : "draft");
    try {
      // Redirects to the registration fee payment (or /dashboard/abonnemang) on success; only errors come back.
      const result = await createCompanyAction({
        profile: profileDraftToValues(profile),
        team: teamToValues(team),
        products: products.map(draftToValues),
        confirmRegistered: true,
        payNow,
      });
      if (result.ok) return;
      setSubmitting(null);
      toast.error(t(result.error));
      const fieldKeys = Object.keys(result.fieldErrors ?? {});
      const first = fieldKeys[0] ?? "";
      if (first.startsWith("profile.")) {
        const key = first.slice("profile.".length);
        const index = Number(Object.entries(STEP_KEYS).find(([, keys]) => keys?.includes(key as ProfileKey))?.[0] ?? 0);
        goTo(index);
        showErrors(index);
      } else if (first.startsWith("team")) {
        goTo(2);
        showErrors(2);
      } else if (first.startsWith("products")) {
        goTo(4);
      }
    } catch (error) {
      if (isRedirect(error)) return;
      setSubmitting(null);
      toast.error(t("Något gick fel. Kontrollera anslutningen och försök igen."));
    }
  };

  const saveProduct = (draft: ProductDraft, index: number | null) => {
    setProducts((list) => (index === null ? [...list, draft] : list.map((p, i) => (i === index ? draft : p))));
    setTouched(true);
    setEditor((e) => ({ ...e, open: false }));
  };

  const preview = <StorefrontView storefront={storefront} mode="preview" />;

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
      {/* grid-cols-1 = minmax(0, 1fr): long, unbreakable text can't push this column under the preview. */}
      <div className="grid min-w-0 grid-cols-1 gap-6">
        {/* Stegindikator */}
        <nav aria-label={t("Steg i registreringen")} className="grid gap-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold">
              {t("Steg {nr} av {antal}", { nr: step + 1, antal: STEPS.length })}
            </span>
            <Button type="button" variant="outline" size="sm" className="xl:hidden" onClick={() => setPreviewOpen(true)}>
              <Eye /> {t("Förhandsvisa")}
            </Button>
          </div>
          <Progress value={((step + 1) / STEPS.length) * 100} label={t("Hur långt du har kommit")} />
          <ol className="hidden flex-wrap gap-1.5 md:flex">
            {STEPS.map((s, index) => {
              const done = index < step || (index <= furthest && index !== step);
              const reachable = index <= furthest;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => jumpTo(index)}
                    disabled={!reachable}
                    aria-current={index === step ? "step" : undefined}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
                      index === step
                        ? "bg-navy text-white"
                        : reachable
                          ? "bg-brand-soft text-brand-strong hover:bg-brand-soft/70"
                          : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="size-3.5" aria-hidden /> : <span aria-hidden>{index + 1}</span>}
                    {t(s.title)}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section data-wizard-step className="min-w-0 rounded-3xl border bg-card p-5 sm:p-8" aria-labelledby="steg-rubrik">
          <h2 id="steg-rubrik" ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-2xl font-bold tracking-tight outline-none">
            {t(STEPS[step].title)}
          </h2>
          <p className="mt-1 mb-6 text-muted-foreground">{t(STEPS[step].lead)}</p>

          {step === 0 && <BasicsFields draft={profile} onChange={patchProfile} errors={errors} />}
          {step === 1 && <PitchFields draft={profile} onChange={patchProfile} errors={errors} />}
          {step === 2 && <TeamEditor team={team} onChange={changeTeam} errors={teamErrors} />}
          {step === 3 && <ContactFields draft={profile} onChange={patchProfile} errors={errors} />}
          {step === 4 && (
            <ProductsStep
              products={products}
              onEdit={(index) => setEditor((e) => ({ open: true, index, key: e.key + 1 }))}
              onRemove={(index) => {
                setProducts((list) => list.filter((_, i) => i !== index));
                setTouched(true);
              }}
            />
          )}
          {step === LAST && (
            <ReviewStep
              profile={profile}
              teamCount={cleanTeam(team).length}
              products={products}
              onEdit={jumpTo}
              confirmed={confirmed}
              onConfirmedChange={(value) => {
                setConfirmed(value);
                if (value) setConfirmError(null);
              }}
              confirmError={confirmError}
            />
          )}

          <div className="mt-8 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={back} disabled={submitting !== null}>
                <ArrowLeft /> {t("Tillbaka")}
              </Button>
            ) : (
              <span />
            )}
            {step < LAST ? (
              <Button type="button" size="lg" onClick={next}>
                {t("Nästa: {steg}", { steg: t(STEPS[step + 1].title) })} <ArrowRight />
              </Button>
            ) : (
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => submit(false)}
                  disabled={submitting !== null}
                >
                  {submitting === "draft" ? <LoaderCircle className="animate-spin" /> : <Save />}
                  {t("Spara som utkast")}
                </Button>
                <Button type="button" size="lg" onClick={() => submit(true)} disabled={submitting !== null}>
                  {submitting === "pay" ? <LoaderCircle className="animate-spin" /> : <Rocket />}
                  {t("Betala {avgift} kr och publicera", { avgift: LISTING_FEE_SEK })}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Live-förhandsvisning (desktop) */}
      <aside aria-label={t("Live-förhandsvisning")} className="sticky top-24 hidden gap-3 xl:grid">
        <p className="inline-flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-brand" />
          </span>
          {t("Live-förhandsvisning")}
          <span className="font-normal text-muted-foreground">{t("(så ser kunderna er butik)")}</span>
        </p>
        <PreviewFrame path={storePath}>{preview}</PreviewFrame>
      </aside>

      {/* Förhandsvisning (mobil) */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="h-[92dvh] gap-0">
          <SheetHeader className="border-b pb-4">
            <SheetTitle>{t("Förhandsvisning")}</SheetTitle>
            <SheetDescription>{t("Så ser er butik ut på {sökväg}", { sökväg: storePath })}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4">{preview}</div>
        </SheetContent>
      </Sheet>

      {/* Lägg till / redigera produkt */}
      <Dialog open={editor.open} onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}>
        <DialogContent className="sm:max-w-xl">
          <ProductEditor
            key={editor.key}
            initial={editor.index === null ? EMPTY_PRODUCT : products[editor.index] ?? EMPTY_PRODUCT}
            isNew={editor.index === null}
            onSave={(draft) => saveProduct(draft, editor.index)}
            onCancel={() => setEditor((e) => ({ ...e, open: false }))}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductsStep({
  products,
  onEdit,
  onRemove,
}: {
  products: ProductDraft[];
  onEdit: (index: number | null) => void;
  onRemove: (index: number) => void;
}) {
  const t = useT();
  return (
    <div className="grid gap-4">
      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center">
          <Package className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">{t("Inga produkter än")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("Butiker med bilder och tydliga priser får flest beställningar. Ni kan också lägga till fler senare.")}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {products.map((product, index) => (
            <li key={index} className="flex items-center gap-4 rounded-2xl border bg-card p-3">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                <FillImage src={product.imageUrl} alt="" sizes="64px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatSek(Number(product.priceSek) || 0)} · {product.type === "product" ? t("Produkt") : t("Tjänst")}
                  {product.stock.trim() !== "" && ` · ${t("{antal} st", { antal: product.stock })}`}
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onEdit(index)} aria-label={t("Redigera {namn}", { namn: product.name })}>
                <Pencil />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(index)} aria-label={t("Ta bort {namn}", { namn: product.name })}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {products.length < WIZARD_PRODUCT_LIMIT ? (
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => onEdit(null)}>
          <Plus /> {t("Lägg till produkt eller tjänst")}
        </Button>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {t("{antal} av {max} · Med Bas syns {max} produkter i butiken. Vill ni visa fler kan ni uppgradera till Plus ({pris} kr/mån, upp till {plusMax} st) när butiken är skapad.", {
          antal: products.length,
          max: WIZARD_PRODUCT_LIMIT,
          pris: PLANS.plus.monthlyPriceSek,
          plusMax: PLANS.plus.visibleProductLimit,
        })}
      </p>
    </div>
  );
}

function ProductEditor({
  initial,
  isNew,
  onSave,
  onCancel,
}: {
  initial: ProductDraft;
  isNew: boolean;
  onSave: (draft: ProductDraft) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = React.useState(initial);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateProduct(draft);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    onSave(draft);
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{isNew ? t("Lägg till produkt eller tjänst") : t("Redigera")}</DialogTitle>
        <DialogDescription>{t("Syns direkt i förhandsvisningen.")}</DialogDescription>
      </DialogHeader>
      <ProductFields draft={draft} onChange={setDraft} errors={errors} idPrefix="ny-produkt" />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("Avbryt")}
        </Button>
        <Button type="submit">{isNew ? t("Lägg till") : t("Spara")}</Button>
      </DialogFooter>
    </form>
  );
}

function ReviewStep({
  profile,
  teamCount,
  products,
  onEdit,
  confirmed,
  onConfirmedChange,
  confirmError,
}: {
  profile: ProfileDraft;
  teamCount: number;
  products: ProductDraft[];
  onEdit: (step: number) => void;
  confirmed: boolean;
  onConfirmedChange: (value: boolean) => void;
  confirmError: string | null;
}) {
  const t = useT();
  const region = profile.region ? REGION_BY_SLUG[profile.region] : null;
  const category = profile.category ? CATEGORY_BY_SLUG[profile.category] : null;
  const rows: { label: string; value: string; step: number; missing?: boolean }[] = [
    { label: "Namn", value: profile.name || t("Saknas"), step: 0 },
    { label: "Kategori", value: category ? t(category.label) : t("Saknas"), step: 0 },
    { label: "Plats", value: [profile.city, region && t(region.county)].filter(Boolean).join(", ") || t("Saknas"), step: 0 },
    { label: "Skola", value: profile.school || t("Saknas"), step: 0 },
    {
      label: "Logga & omslag",
      value: [profile.logoUrl ? t("Logga ✓") : t("Ingen logga"), profile.coverUrl ? t("Omslag ✓") : t("Inget omslag")].join(" · "),
      step: 1,
      missing: !profile.logoUrl || !profile.coverUrl,
    },
    { label: "Pitch", value: profile.tagline || t("Saknas"), step: 1, missing: !profile.tagline },
    { label: "Teamet", value: plural(t, teamCount, "{n} person", "{n} personer"), step: 2 },
    {
      label: "Produkter & tjänster",
      value: products.length ? t("{antal} st", { antal: products.length }) : t("Inga än"),
      step: 4,
      missing: products.length === 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6">
      <dl className="divide-y rounded-2xl border">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3 px-4 py-3 text-sm">
            <dt className="w-36 shrink-0 text-muted-foreground">{t(row.label)}</dt>
            <dd className={cn("line-clamp-2 min-w-0 flex-1 font-medium break-words", row.missing && "text-sun-strong")}>{row.value}</dd>
            <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => onEdit(row.step)}>
              {t("Ändra")}
            </Button>
          </div>
        ))}
      </dl>

      <div className="rounded-2xl border border-brand/30 bg-brand-soft/40 p-4 text-sm">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
          {t("Registreringsavgift")} <span className="text-lg tabular-nums">{LISTING_FEE_SEK} kr</span>
        </p>
        <p className="mt-1 text-muted-foreground">
          {t("En engångsavgift som gäller hela läsåret {år}. Betala med kort eller Swish. Butiken publiceras när betalningen är klar. Ni kan också spara som utkast och betala senare.", { år: CURRENT_SCHOOL_YEAR })}
        </p>
      </div>

      <div className="rounded-2xl bg-secondary/60 p-4 text-sm">
        <p className="font-semibold">{t("Sedan: välj hur kunderna betalar")}</p>
        <p className="mt-1 text-muted-foreground">
          {t("Direkt efter publiceringen kopplar ni")}{" "}
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <CreditCard className="size-3.5" aria-hidden /> Stripe
          </span>{" "}
          {t("(kort & Klarna, kräver en myndig kontoinnehavare) och/eller aktiverar")}{" "}
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <Smartphone className="size-3.5" aria-hidden /> Swish
          </span>
          .
        </p>
      </div>

      <div className="grid gap-2">
        <Label
          htmlFor="bekrafta-uf"
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 leading-snug has-data-[state=checked]:border-brand has-data-[state=checked]:bg-brand-soft/40",
            confirmError && "border-destructive",
          )}
        >
          <Checkbox
            id="bekrafta-uf"
            checked={confirmed}
            onCheckedChange={(value) => onConfirmedChange(value === true)}
            aria-invalid={confirmError ? true : undefined}
            aria-describedby={confirmError ? "bekrafta-uf-fel" : undefined}
            className="mt-0.5"
          />
          <span className="font-normal">
            {t("Vi intygar att")} <strong>{profile.name || t("vårt UF-företag")}</strong>{" "}
            {t("är ett registrerat UF-företag hos Ung Företagsamhet för läsåret {år}.", { år: CURRENT_SCHOOL_YEAR })}
          </span>
        </Label>
        {confirmError && (
          <p id="bekrafta-uf-fel" className="text-xs font-medium text-destructive">
            {confirmError}
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { Globe, Leaf, Trash2, UserPlus } from "lucide-react";

import { ImageUpload } from "@/components/dashboard/image-upload";
import { type ProductDraft } from "@/components/dashboard/product-form";
import { Field } from "@/components/form-field";
import { InstagramIcon, LinkedInIcon, TikTokIcon } from "@/components/icons/brand-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, CURRENT_SCHOOL_YEAR, DEFAULT_SHIPPING_FEE_SEK, ORDERED_REGIONS, TEAM_ROLES } from "@/lib/constants";
import { socialInputValue } from "@/lib/profile";
import type { PlanId } from "@/lib/plans";
import type { CategorySlug, Company, Product, PublicCompany, RegionSlug, Storefront, TeamMember } from "@/lib/types";
import {
  type CompanyProfileFormValues,
  companyProfileSchema,
  fieldErrors,
  normalizeSocialUrl,
  teamSchema,
} from "@/lib/validation";

// -----------------------------------------------------------------------------
// Drafts (form state) ↔ schema values
// -----------------------------------------------------------------------------

export interface ProfileDraft {
  name: string;
  tagline: string;
  about: string;
  category: CategorySlug | "";
  region: RegionSlug | "";
  city: string;
  school: string;
  logoUrl: string | null;
  coverUrl: string | null;
  instagram: string;
  tiktok: string;
  linkedin: string;
  website: string;
  contactEmail: string;
  shippingFeeSek: string;
  isSustainable: boolean;
}

export type ProfileKey = keyof ProfileDraft;

export const EMPTY_PROFILE: ProfileDraft = {
  name: "",
  tagline: "",
  about: "",
  category: "",
  region: "",
  city: "",
  school: "",
  logoUrl: null,
  coverUrl: null,
  instagram: "",
  tiktok: "",
  linkedin: "",
  website: "",
  contactEmail: "",
  shippingFeeSek: String(DEFAULT_SHIPPING_FEE_SEK),
  isSustainable: false,
};

export function profileDraftFromCompany(company: Company): ProfileDraft {
  return {
    name: company.name,
    tagline: company.tagline,
    about: company.about,
    category: company.category,
    region: company.region,
    city: company.city,
    school: company.school,
    logoUrl: company.logoUrl,
    coverUrl: company.coverUrl,
    instagram: socialInputValue("instagram", company.instagramUrl),
    tiktok: socialInputValue("tiktok", company.tiktokUrl),
    linkedin: socialInputValue("linkedin", company.linkedinUrl),
    website: socialInputValue("website", company.websiteUrl),
    contactEmail: company.contactEmail ?? "",
    shippingFeeSek: String(company.shippingFeeSek),
    isSustainable: company.isSustainable,
  };
}

export function profileDraftToValues(draft: ProfileDraft): CompanyProfileFormValues {
  return {
    ...draft,
    // "" fails the enum check with a Swedish message ("Välj en kategori.").
    category: draft.category as CategorySlug,
    region: draft.region as RegionSlug,
    shippingFeeSek: draft.shippingFeeSek.trim(),
  };
}

/** Validates with the server schema; returns errors for `keys` only (all fields if omitted). */
export function validateProfile(draft: ProfileDraft, keys?: readonly ProfileKey[]): Record<string, string> {
  const parsed = companyProfileSchema.safeParse(profileDraftToValues(draft));
  if (parsed.success) return {};
  const errors = fieldErrors(parsed.error);
  if (!keys) return errors;
  return Object.fromEntries(Object.entries(errors).filter(([key]) => (keys as readonly string[]).includes(key)));
}

export interface TeamDraft {
  key: string;
  name: string;
  role: string;
  avatarUrl: string | null;
}

let teamKeySeq = 0;
export function newTeamMember(partial: Partial<Omit<TeamDraft, "key">> = {}): TeamDraft {
  teamKeySeq += 1;
  return { key: `medlem-${teamKeySeq}`, name: "", role: "", avatarUrl: null, ...partial };
}

export function teamDraftFromMembers(team: TeamMember[]): TeamDraft[] {
  return team.map((m) => newTeamMember({ name: m.name, role: m.role, avatarUrl: m.avatarUrl }));
}

/** Rows where nothing was filled in are ignored. */
export function cleanTeam(team: TeamDraft[]): TeamDraft[] {
  return team.filter((m) => m.name.trim() || m.role.trim() || m.avatarUrl);
}

export function teamToValues(team: TeamDraft[]) {
  return cleanTeam(team).map(({ name, role, avatarUrl }) => ({ name: name.trim(), role: role.trim(), avatarUrl }));
}

/** Errors keyed by the draft's row key + field, e.g. { "medlem-3.name": "Ange namn." }. */
export function validateTeam(team: TeamDraft[]): Record<string, string> {
  const rows = cleanTeam(team);
  const parsed = teamSchema.safeParse(teamToValues(team));
  if (parsed.success) return {};
  const errors: Record<string, string> = {};
  for (const [path, message] of Object.entries(fieldErrors(parsed.error))) {
    const [index, field] = path.split(".");
    const row = rows[Number(index)];
    errors[row && field ? `${row.key}.${field}` : "team"] = message;
  }
  if (!Object.keys(errors).length) errors.team = parsed.error.issues[0]?.message ?? "Kontrollera teamet.";
  return errors;
}

// -----------------------------------------------------------------------------
// Live preview
// -----------------------------------------------------------------------------

export function buildPreviewStorefront({
  profile,
  team,
  products,
  acceptsStripe = false,
  acceptsSwish = false,
  plan = "bas",
  announcement = null,
}: {
  profile: ProfileDraft;
  team: TeamDraft[];
  products: ProductDraft[];
  acceptsStripe?: boolean;
  acceptsSwish?: boolean;
  plan?: PlanId;
  announcement?: string | null;
}): Storefront {
  const id = "00000000-0000-4000-8000-000000000000";
  const fee = Number(profile.shippingFeeSek);
  const company: PublicCompany = {
    id,
    slug: "forhandsvisning",
    name: profile.name.trim(),
    tagline: profile.tagline.trim(),
    about: profile.about.trim(),
    category: profile.category as CategorySlug,
    region: profile.region as RegionSlug,
    city: profile.city.trim(),
    school: profile.school.trim(),
    logoUrl: profile.logoUrl,
    coverUrl: profile.coverUrl,
    instagramUrl: normalizeSocialUrl("instagram", profile.instagram),
    tiktokUrl: normalizeSocialUrl("tiktok", profile.tiktok),
    linkedinUrl: normalizeSocialUrl("linkedin", profile.linkedin),
    websiteUrl: normalizeSocialUrl("website", profile.website),
    contactEmail: profile.contactEmail.trim() || null,
    shippingFeeSek: Number.isFinite(fee) && fee >= 0 ? Math.round(fee) : 0,
    isSustainable: profile.isSustainable,
    isFeatured: false,
    isVerified: false,
    isPublished: false,
    schoolYear: CURRENT_SCHOOL_YEAR,
    acceptsStripe,
    acceptsSwish,
    plan,
    announcement: plan === "plus" ? announcement : null,
  };
  const previewProducts: Product[] = products.map((p, index) => {
    const price = Number(p.priceSek);
    const stock = p.stock.trim() === "" ? null : Number(p.stock);
    return {
      id: `forhandsvisning-${index}`,
      companyId: id,
      name: p.name.trim() || "Namnlös produkt",
      description: p.description.trim(),
      type: p.type,
      priceSek: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
      stock: stock === null || !Number.isFinite(stock) ? null : Math.max(0, Math.round(stock)),
      imageUrl: p.imageUrl,
      isActive: true,
      sortOrder: index,
      createdAt: "",
    };
  });
  const previewTeam: TeamMember[] = cleanTeam(team).map((m, index) => ({
    id: m.key,
    companyId: id,
    name: m.name.trim() || "Namn",
    role: m.role.trim() || "Roll",
    avatarUrl: m.avatarUrl,
    sortOrder: index,
  }));
  return { company, products: previewProducts, team: previewTeam, isOwnerPreview: false };
}

// -----------------------------------------------------------------------------
// Field groups (shared by onboarding + /dashboard/profil)
// -----------------------------------------------------------------------------

interface GroupProps {
  draft: ProfileDraft;
  onChange: (patch: Partial<ProfileDraft>) => void;
  errors: Record<string, string>;
}

export const BASICS_KEYS = ["name", "category", "region", "city", "school", "isSustainable"] as const;
export const PITCH_KEYS = ["tagline", "about", "logoUrl", "coverUrl"] as const;
export const CONTACT_KEYS = ["instagram", "tiktok", "linkedin", "website", "contactEmail", "shippingFeeSek"] as const;

export function BasicsFields({ draft, onChange, errors }: GroupProps) {
  const t = useT();
  return (
    <div className="grid gap-5">
      <Field id="uf-namn" label={t("UF-företagets namn")} error={errors.name} hint={t("T.ex. EcoWrap UF eller KaffeKultur UF")}>
        <Input
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={t("Namn UF")}
          maxLength={80}
          autoComplete="organization"
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="uf-kategori" label={t("Kategori")} error={errors.category}>
          <NativeSelect value={draft.category} onChange={(e) => onChange({ category: e.target.value as CategorySlug | "" })}>
            <option value="" disabled>
              {t("Välj kategori")}
            </option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {t(c.label)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="uf-lan" label={t("Län")} error={errors.region}>
          <NativeSelect value={draft.region} onChange={(e) => onChange({ region: e.target.value as RegionSlug | "" })}>
            <option value="" disabled>
              {t("Välj län")}
            </option>
            {ORDERED_REGIONS.map((r) => (
              <option key={r.slug} value={r.slug}>
                {t(r.county)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="uf-stad" label={t("Stad / kommun")} error={errors.city}>
          <Input
            value={draft.city}
            onChange={(e) => onChange({ city: e.target.value })}
            placeholder={t("t.ex. Göteborg")}
            maxLength={60}
            autoComplete="address-level2"
          />
        </Field>
        <Field id="uf-skola" label={t("Skola")} error={errors.school}>
          <Input
            value={draft.school}
            onChange={(e) => onChange({ school: e.target.value })}
            placeholder={t("t.ex. Hvitfeldtska gymnasiet")}
            maxLength={100}
          />
        </Field>
      </div>
      <Label
        htmlFor="uf-hallbart"
        className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 leading-snug has-data-[state=checked]:border-brand has-data-[state=checked]:bg-brand-soft/40"
      >
        <Checkbox
          id="uf-hallbart"
          checked={draft.isSustainable}
          onCheckedChange={(v) => onChange({ isSustainable: v === true })}
          className="mt-0.5"
        />
        <span className="grid gap-1">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Leaf className="size-4 text-brand-strong" aria-hidden /> {t("Hållbart UF")}
          </span>
          <span className="text-xs font-normal text-muted-foreground">
            {t("Hållbarhet är en central del av vår affärsidé. Ni syns då under filtret ”Hållbart UF”.")}
          </span>
        </span>
      </Label>
    </div>
  );
}

export function PitchFields({ draft, onChange, errors }: GroupProps) {
  const t = useT();
  return (
    <div className="grid gap-5">
      <Field
        id="uf-pitch"
        label={t("Pitch – en mening om er")}
        error={errors.tagline}
        hint={t("Syns på företagskortet och högst upp i butiken. {antal}/140", { antal: draft.tagline.length })}
      >
        <Input
          value={draft.tagline}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder={t("t.ex. Plastfria matförpackningar av bivax – gjorda i Göteborg")}
          maxLength={140}
        />
      </Field>
      <Field
        id="uf-om"
        label={t("Om oss")}
        error={errors.about}
        hint={t("Berätta om idén, varför ni startade och vad som gör er unika.")}
      >
        <Textarea
          rows={6}
          value={draft.about}
          onChange={(e) => onChange({ about: e.target.value })}
          placeholder={t("Vi är tre elever på … som brinner för …")}
          maxLength={2000}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="grid content-start gap-2">
          <span className="text-sm font-semibold">{t("Logotyp")}</span>
          <ImageUpload
            kind="logo"
            label={t("Logotyp")}
            name={draft.name}
            value={draft.logoUrl}
            onChange={(logoUrl) => onChange({ logoUrl })}
            error={errors.logoUrl}
          />
        </div>
        <div className="grid content-start gap-2">
          <span className="text-sm font-semibold">{t("Omslagsbild")}</span>
          <ImageUpload
            kind="cover"
            label={t("Omslagsbild")}
            value={draft.coverUrl}
            onChange={(coverUrl) => onChange({ coverUrl })}
            error={errors.coverUrl}
          />
        </div>
      </div>
    </div>
  );
}

export function ContactFields({ draft, onChange, errors }: GroupProps) {
  const t = useT();
  const socials = [
    { key: "instagram", label: "Instagram", Icon: InstagramIcon, placeholder: "@ert.uf" },
    { key: "tiktok", label: "TikTok", Icon: TikTokIcon, placeholder: "@ert.uf" },
    { key: "linkedin", label: "LinkedIn", Icon: LinkedInIcon, placeholder: "linkedin.com/company/ert-uf" },
    { key: "website", label: t("Webbplats"), Icon: Globe, placeholder: "ertuf.se" },
  ] as const;
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {socials.map(({ key, label, Icon, placeholder }) => (
          <Field
            key={key}
            id={`uf-${key}`}
            label={
              <span className="inline-flex items-center gap-1.5">
                <Icon className="size-4" /> {label}
              </span>
            }
            optional
            error={errors[key]}
          >
            <Input
              value={draft[key]}
              onChange={(e) => onChange({ [key]: e.target.value } as Partial<ProfileDraft>)}
              placeholder={placeholder}
              maxLength={200}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </Field>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="uf-epost"
          label={t("Kontakt-e-post")}
          optional
          error={errors.contactEmail}
          hint={t("Visas i butiken. Kunder kan också alltid använda kontaktformuläret.")}
        >
          <Input
            type="email"
            value={draft.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
            placeholder={t("hej@ertuf.se")}
            autoComplete="email"
          />
        </Field>
        <Field
          id="uf-frakt"
          label={t("Fraktkostnad (kr)")}
          error={errors.shippingFeeSek}
          hint={t("Läggs på ordrar med fysiska produkter. Upphämtning är alltid gratis. 0 = fri frakt.")}
        >
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={500}
            step={1}
            value={draft.shippingFeeSek}
            onChange={(e) => onChange({ shippingFeeSek: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}

export function TeamEditor({
  team,
  onChange,
  errors,
}: {
  team: TeamDraft[];
  onChange: (team: TeamDraft[]) => void;
  errors: Record<string, string>;
}) {
  const t = useT();
  const update = (key: string, patch: Partial<TeamDraft>) =>
    onChange(team.map((m) => (m.key === key ? { ...m, ...patch } : m)));
  return (
    <div className="grid gap-4">
      {errors.team && <p className="text-sm font-medium text-destructive">{t(errors.team)}</p>}
      <ul className="grid gap-3">
        {team.map((member, index) => (
          <li key={member.key} className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-start">
            <ImageUpload
              kind="avatar"
              label={t("Profilbild för {namn}", { namn: member.name || t("teammedlem {nr}", { nr: index + 1 }) })}
              name={member.name || "?"}
              value={member.avatarUrl}
              onChange={(avatarUrl) => update(member.key, { avatarUrl })}
            />
            <Field id={`${member.key}-namn`} label={t("Namn")} error={errors[`${member.key}.name`]}>
              <Input
                value={member.name}
                onChange={(e) => update(member.key, { name: e.target.value })}
                placeholder={t("Förnamn Efternamn")}
                maxLength={60}
                autoComplete="off"
              />
            </Field>
            <Field id={`${member.key}-roll`} label={t("Roll")} error={errors[`${member.key}.role`]}>
              <Input
                value={member.role}
                onChange={(e) => update(member.key, { role: e.target.value })}
                placeholder={t("t.ex. VD")}
                list="uf-roller"
                maxLength={40}
                autoComplete="off"
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="sm:mt-7"
              onClick={() => onChange(team.filter((m) => m.key !== member.key))}
              aria-label={t("Ta bort {namn}", { namn: member.name || t("teammedlem {nr}", { nr: index + 1 }) })}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <datalist id="uf-roller">
        {TEAM_ROLES.map((role) => (
          <option key={role} value={role} />
        ))}
      </datalist>
      {team.length < 12 && (
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => onChange([...team, newTeamMember()])}>
          <UserPlus /> {t("Lägg till teammedlem")}
        </Button>
      )}
    </div>
  );
}

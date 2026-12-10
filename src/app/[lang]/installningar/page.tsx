import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CircleCheck,
  CircleUserRound,
  Download,
  Globe,
  KeyRound,
  LogIn,
  Palette,
  ShieldCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import {
  ChangePasswordForm,
  DeleteAccountButton,
  ProfileForm,
  SignOutEverywhereButton,
  ThemeChoice,
} from "@/components/account/settings-forms";
import { LanguageChoice } from "@/components/i18n/language-switcher";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { data, getOwnCompany, getViewer } from "@/lib/data";
import { getLocale, getT } from "@/lib/i18n/server";
import { formatDate, formatDateTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Inställningar"), robots: { index: false } };
}

const SECTIONS = [
  { id: "konto", label: "Konto" },
  { id: "uppgifter", label: "Dina uppgifter" },
  { id: "losenord", label: "Lösenord" },
  { id: "utseende", label: "Utseende" },
  { id: "sprak", label: "Språk" },
  { id: "integritet", label: "Integritet och säkerhet" },
] as const;

export default async function SettingsPage({ searchParams }: PageProps<"/[lang]/installningar">) {
  const t = await getT();
  return (
    <div className="container-page py-8 sm:py-10">
      <header className="animate-fade-up mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Inställningar")}</h1>
        <p className="mt-1 text-muted-foreground">{t("Ditt konto, lösenord, språk, utseende och integritet.")}</p>
      </header>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>
      <div className="grid items-start gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label={t("Inställningar")} className="sticky top-24 hidden gap-1 lg:grid">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {t(section.label)}
            </a>
          ))}
        </nav>
        <div className="grid min-w-0 gap-6">
          <Suspense fallback={<SectionSkeleton tall />}>
            <AccountSections />
          </Suspense>
          <Section id="utseende" icon={Palette} title={t("Utseende")} description={t("Välj ljust eller mörkt tema. Valet sparas i den här webbläsaren.")}>
            <ThemeChoice />
          </Section>
          <Section id="sprak" icon={Globe} title={t("Språk")} description={t("Välj språk för hela UF-Torget.")}>
            <LanguageChoice />
          </Section>
          <Suspense fallback={<SectionSkeleton />}>
            <PrivacySection />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function DeletedNotice({ searchParams }: { searchParams: PageProps<"/[lang]/installningar">["searchParams"] }) {
  const [query, t] = await Promise.all([searchParams, getT()]);
  if (query.borttaget !== "1") return null;
  return (
    <Alert variant="success" className="mb-6">
      <CircleCheck aria-hidden />
      <AlertTitle>{t("Ditt konto är borttaget")}</AlertTitle>
      <AlertDescription>{t("Tack för att du handlade på UF-Torget. Du är utloggad.")}</AlertDescription>
    </Alert>
  );
}

/** Konto, Dina uppgifter and Lösenord – or a sign-in card when signed out. */
async function AccountSections() {
  const [viewer, t, locale] = await Promise.all([getViewer(), getT(), getLocale()]);
  if (!viewer) {
    return (
      <Section id="konto" icon={CircleUserRound} title={t("Konto")} description={t("Logga in för att se ditt konto, dina beställningar och byta lösenord.")}>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/logga-in?next=/installningar">
              <LogIn /> {t("Logga in")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/skapa-konto">
              <UserPlus /> {t("Skapa ett konto")}
            </Link>
          </Button>
        </div>
      </Section>
    );
  }
  const [account, company] = await Promise.all([data.getAccount(viewer), getOwnCompany()]);
  return (
    <>
      <Section id="konto" icon={CircleUserRound} title={t("Konto")} description={t("Uppgifterna du loggar in med.")}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <Info label={t("E-post")}>
            {account.email ?? <span className="text-muted-foreground">{t("Demokonto – ingen e-post")}</span>}
          </Info>
          <Info label={t("Kontotyp")}>
            {company ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                {t("UF-företag")} <Badge variant="emerald">{company.name}</Badge>
              </span>
            ) : (
              t("Kund")
            )}
          </Info>
          {account.createdAt && <Info label={t("Medlem sedan")}>{formatDate(account.createdAt, locale)}</Info>}
          {account.lastSignInAt && <Info label={t("Senast inloggad")}>{formatDateTime(account.lastSignInAt, locale)}</Info>}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/konto">{t("Mina beställningar")}</Link>
          </Button>
          {company && (
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">{t("Min UF-panel")}</Link>
            </Button>
          )}
        </div>
      </Section>

      <Section
        id="uppgifter"
        icon={CircleUserRound}
        title={t("Dina uppgifter")}
        description={t("Fylls i åt dig i kassan. Bara du ser dem – UF-företaget får dem först när du beställer.")}
      >
        <ProfileForm profile={account.profile} />
      </Section>

      <Section id="losenord" icon={KeyRound} title={t("Lösenord")} description={t("Byt lösenordet du loggar in med.")}>
        {viewer.isDemo ? (
          <p className="text-sm text-muted-foreground">{t("I demoläget finns inga lösenord.")}</p>
        ) : (
          <>
            <ChangePasswordForm />
            <p className="text-sm text-muted-foreground">
              {t("Kommer du inte ihåg det nuvarande?")}{" "}
              <Link href="/glomt-losenord" className="font-semibold text-brand-strong hover:underline">
                {t("Få en länk via e-post")}
              </Link>
            </p>
          </>
        )}
      </Section>
    </>
  );
}

async function PrivacySection() {
  const [viewer, t] = await Promise.all([getViewer(), getT()]);
  const company = viewer ? await getOwnCompany() : null;
  return (
    <Section
      id="integritet"
      icon={ShieldCheck}
      title={t("Integritet och säkerhet")}
      description={t("Vi sparar bara det som behövs för att du ska kunna handla. Läs mer i integritetspolicyn.")}
    >
      <ul className="grid gap-2 text-sm text-muted-foreground">
        <li>• {t("Inga cookies för reklam eller spårning – bara det som behövs för inloggning, varukorg, språk och utseende.")}</li>
        <li>• {t("Kortuppgifter hanteras av Stripe och når aldrig UF-Torget.")}</li>
        <li>• {t("UF-företaget du handlar av får namn, kontaktuppgifter och adress för att kunna leverera.")}</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/integritet">{t("Integritetspolicy och cookies")}</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/villkor">{t("Villkor")}</Link>
        </Button>
      </div>
      {viewer && (
        <div className="grid gap-5 border-t pt-5">
          <Row title={t("Ladda ner mina uppgifter")} text={t("Ditt konto och dina beställningar som en fil (JSON).")}>
            <Button asChild variant="outline">
              <a href="/api/konto/export" download>
                <Download /> {t("Ladda ner")}
              </a>
            </Button>
          </Row>
          <Row title={t("Logga ut från alla enheter")} text={t("Har du loggat in på en dator som inte är din? Då loggas du ut överallt, även här.")}>
            <SignOutEverywhereButton />
          </Row>
          <Row title={t("Ta bort kontot")} text={t("Raderar kontot och dina sparade uppgifter för gott.")}>
            <DeleteAccountButton ownsCompany={Boolean(company)} />
          </Row>
        </div>
      )}
    </Section>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-rubrik`} className="animate-fade-up grid scroll-mt-24 gap-5 rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-rubrik`} className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 rounded-2xl bg-secondary/60 p-3">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words">{children}</dd>
    </div>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
      <div className="min-w-0 sm:max-w-sm sm:shrink-0">{children}</div>
    </div>
  );
}

function SectionSkeleton({ tall = false }: { tall?: boolean }) {
  return <Skeleton className={tall ? "h-96 rounded-3xl" : "h-56 rounded-3xl"} />;
}

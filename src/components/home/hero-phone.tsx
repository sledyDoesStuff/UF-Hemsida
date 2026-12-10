import Image from "next/image";
import {
  BadgeCheck,
  BatteryFull,
  ChevronLeft,
  CreditCard,
  Plus,
  Search,
  ShoppingBag,
  SignalHigh,
  Smartphone,
  Wifi,
} from "lucide-react";

import { CategoryIcon } from "@/components/marketplace/category-icon";
import { LogoMark } from "@/components/site/logo";
import { getT } from "@/lib/i18n/server";

/**
 * The start page's hero picture: UF-Torget in a phone, showing real UF
 * companies (images in public/showcase/), with hand-drawn arrows around it.
 * Purely illustrative – no prices, nothing clickable.
 */
const SHOWCASE = {
  featured: {
    name: "Whiskd UF",
    logo: "/showcase/whiskd-uf-logo.webp",
    product: "Biscoff-tiramisu",
    photo: "/showcase/whiskd-biscoff-tiramisu.webp",
  },
  more: [{ name: "Vestis UF", logo: "/showcase/vestis-uf-logo.webp" }],
};

export async function HeroPhone() {
  const t = await getT();
  const { featured, more } = SHOWCASE;
  return (
    <div
      role="img"
      aria-label={t("UF-Torget i mobilen: {foretag} säljer {produkt}, och fler UF-företag som {fler}.", {
        foretag: featured.name,
        produkt: featured.product,
        fler: more.map((m) => m.name).join(", "),
      })}
      className="relative mx-auto grid w-full max-w-[30rem] place-items-center sm:aspect-[3/4]"
    >
      <Doodles />

      {/* Phone */}
      <div className="animate-pop-in relative mx-auto w-[16.5rem] sm:w-[18rem]">
        <div className="animate-float">
          <div className="relative rounded-[2.9rem] bg-[#16181d] p-[0.55rem] shadow-2xl ring-1 shadow-emerald-950/25 ring-black/40 dark:shadow-black/50 dark:ring-white/15">
            {/* side buttons */}
            <span className="absolute top-24 -left-[3px] h-10 w-[3px] rounded-l bg-[#16181d]" />
            <span className="absolute top-36 -left-[3px] h-14 w-[3px] rounded-l bg-[#16181d]" />
            <span className="absolute top-32 -right-[3px] h-16 w-[3px] rounded-r bg-[#16181d]" />

            <div className="relative overflow-hidden rounded-[2.35rem] bg-background" inert>
              {/* status bar + dynamic island */}
              <div className="relative flex h-10 items-center justify-between px-6 pt-1 text-[11px] font-bold">
                <span>9:41</span>
                <span className="absolute top-2 left-1/2 h-[1.35rem] w-[5.5rem] -translate-x-1/2 rounded-full bg-[#16181d]" />
                <span className="flex items-center gap-1">
                  <SignalHigh className="size-3.5" />
                  <Wifi className="size-3.5" />
                  <BatteryFull className="size-4" />
                </span>
              </div>

              {/* app bar */}
              <div className="flex items-center justify-between px-4 pt-1 pb-2">
                <span className="grid size-7 place-items-center rounded-full bg-card shadow-sm">
                  <ChevronLeft className="size-4" />
                </span>
                <span className="flex items-center gap-1.5 text-[13px] font-extrabold tracking-tight">
                  <LogoMark className="size-5" /> UF-Torget
                </span>
                <span className="relative grid size-7 place-items-center rounded-full bg-card shadow-sm">
                  <ShoppingBag className="size-3.5" />
                  <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-sun ring-2 ring-background" />
                </span>
              </div>

              <div className="grid gap-3 px-3 pb-20">
                {/* the company */}
                <div className="flex items-center gap-2.5 rounded-2xl bg-card p-2.5 shadow-sm">
                  <Image
                    src={featured.logo}
                    alt=""
                    width={44}
                    height={44}
                    sizes="44px"
                    priority
                    className="size-11 shrink-0 rounded-full ring-2 ring-background"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] leading-tight font-extrabold">{featured.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-brand-strong">
                      <BadgeCheck className="size-3" /> {t("Registrerat")}
                    </p>
                  </div>
                  <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700">
                    <CategoryIcon category="mat-dryck" className="size-2.5" /> {t("Mat & Dryck")}
                  </span>
                </div>

                {/* the product */}
                <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
                  <div className="relative aspect-[5/4]">
                    <Image src={featured.photo} alt="" fill sizes="270px" priority className="object-cover" />
                    <span className="absolute top-2 left-2 rounded-full bg-card/95 px-2 py-0.5 text-[9px] font-bold text-brand-strong shadow-sm">
                      {t("Nytt")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold">{featured.product}</p>
                      <p className="truncate text-[10px] text-muted-foreground">{featured.name}</p>
                    </div>
                    <span className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Plus className="size-4" />
                    </span>
                  </div>
                </div>

                {/* more companies */}
                <div>
                  <p className="px-1 pb-1.5 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                    {t("Fler UF-företag")}
                  </p>
                  <div className="flex gap-2">
                    {more.map((company) => (
                      <div key={company.name} className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-card p-2 shadow-sm">
                        <Image src={company.logo} alt="" width={32} height={32} sizes="32px" className="size-8 shrink-0 rounded-full" />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold">{company.name}</p>
                          <p className="flex items-center gap-0.5 text-[9px] font-semibold text-brand-strong">
                            <BadgeCheck className="size-2.5" /> {t("Registrerat")}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div className="grid w-16 shrink-0 place-items-center rounded-2xl border border-dashed text-[10px] font-bold text-muted-foreground">
                      {t("+ fler")}
                    </div>
                  </div>
                </div>
              </div>

              {/* bottom bar: search + buy */}
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-background via-background to-background/0 px-3 pt-6 pb-4">
                <span className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-full bg-card px-3 text-[11px] text-muted-foreground shadow-sm">
                  <Search className="size-3.5 shrink-0" /> <span className="truncate">{t("Sök UF-företag…")}</span>
                </span>
                <span className="relative grid h-9 w-[4.5rem] shrink-0 place-items-center">
                  <span className="absolute left-0 size-9 rounded-full bg-sun/90" />
                  <span className="absolute right-0 h-9 w-14 rounded-full bg-primary/90 mix-blend-multiply dark:mix-blend-screen" />
                  <span className="relative text-[12px] font-extrabold text-primary-foreground">{t("Köp")}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* floating chips */}
      <div className="animate-pop-in absolute top-[24%] -left-2 hidden [animation-delay:700ms] sm:block lg:-left-8">
        <div className="animate-float flex items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-xs font-semibold shadow-lg [animation-delay:-2s]">
          <BadgeCheck className="size-4 text-brand" /> {t("Registrerat UF-företag")}
        </div>
      </div>
      <div className="animate-pop-in absolute right-0 bottom-[27%] hidden [animation-delay:900ms] sm:block lg:-right-8">
        <div className="animate-float flex items-center gap-2 rounded-2xl bg-navy px-3 py-2 text-xs font-semibold text-white shadow-lg [animation-delay:-4s]">
          <Smartphone className="size-4 text-sun" /> Swish <span className="text-white/40">·</span>
          <CreditCard className="size-4 text-emerald-300" /> {t("Kort & Klarna")}
        </div>
      </div>
    </div>
  );
}

type Point = [number, number];

/** A hand-drawn arrow: the curve plus a head angled along the curve's last stretch. */
function arrow(d: string, tip: Point, from: Point) {
  const [dx, dy] = [tip[0] - from[0], tip[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  const wing = (angle: number): Point => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [tip[0] - 17 * (ux * cos - uy * sin), tip[1] - 17 * (ux * sin + uy * cos)];
  };
  const [a, b] = [wing(0.55), wing(-0.55)];
  const fmt = (p: Point) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return { d, head: `M${fmt(a)} L${fmt(tip)} L${fmt(b)}` };
}

/*
 * Drawn in a 480 × 640 box – the size of the hero picture, with the phone
 * from x = 96 to 384. Every arrow stops just short of the phone.
 */
const ARROWS = [
  // top left: a loop, then in towards the screen
  { ...arrow("M20 70 C 64 46, 84 104, 54 112 C 26 120, 22 78, 52 82 C 66 84, 76 96, 80 112", [80, 112], [76, 96]), len: 300, delay: 0 },
  // left: a long sweep up
  { ...arrow("M8 338 C 40 336, 66 316, 82 290", [82, 290], [66, 316]), len: 120, delay: 250 },
  // bottom left: down and in
  { ...arrow("M10 512 C 40 512, 64 528, 82 548", [82, 548], [64, 528]), len: 110, delay: 500 },
  // top right: in from the right
  { ...arrow("M470 176 C 452 138, 430 118, 400 110", [400, 110], [430, 118]), len: 120, delay: 150 },
  // right: a curl
  { ...arrow("M474 318 C 434 340, 418 290, 446 284 C 472 278, 470 322, 438 338 C 424 345, 412 350, 400 352", [400, 352], [412, 350]), len: 300, delay: 400 },
  // bottom right: down and in
  { ...arrow("M472 548 C 452 574, 428 588, 400 594", [400, 594], [428, 588]), len: 110, delay: 650 },
];

/** Hand-drawn arrows pointing at the phone; they draw themselves in on load. */
function Doodles() {
  return (
    <svg
      viewBox="0 0 480 640"
      className="pointer-events-none absolute inset-0 hidden size-full text-foreground/80 sm:block"
      fill="none"
      stroke="currentColor"
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ARROWS.map((a) => (
        <g key={a.d} className="animate-draw" style={{ "--len": a.len + 40, animationDelay: `${a.delay}ms` } as React.CSSProperties}>
          <path d={a.d} />
          <path d={a.head} />
        </g>
      ))}
    </svg>
  );
}

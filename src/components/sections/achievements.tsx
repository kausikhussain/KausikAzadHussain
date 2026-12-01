"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { gsap, ScrollTrigger } from "@/components/motion/smooth-scroll";
import { Medallion } from "@/components/achievements/medallion";
import { getProject, profile, type Achievement } from "@/content";
import { cn } from "@/lib/utils";

/**
 * 07 · Achievements: a ledger lit by a warm amber key light.
 * Standings are rendered EXACTLY from content and never upgraded. The top
 * standing is the hero plate (engraved medallion); other finals get a smaller
 * medallion; participations and milestones are neutral ledger rows.
 * No certificates exist in the repo, so none are shown or implied.
 */

type Standing = Achievement["standing"];

/** Exact public wording for each standing. Never upgrade a participant. */
export const STANDING_LABEL: Record<Standing, string> = {
  "national-finalist": "National Finalist",
  finalist: "Finalist",
  participant: "Participant",
  milestone: "Milestone",
};

const RANK: Record<Standing, number> = { "national-finalist": 0, finalist: 1, milestone: 2, participant: 3 };
const isFinal = (s: Standing) => s === "national-finalist" || s === "finalist";

const entryNo = (i: number) => `L-${String(i + 1).padStart(2, "0")}`;

function StandingStamp({ standing, size = "md" }: { standing: Standing; size?: "md" | "lg" }) {
  return (
    <span
      data-testid="standing-label"
      className={cn(
        "inline-flex items-center rounded-full border font-mono tracking-[0.18em] uppercase",
        size === "lg" ? "h-10 px-5 text-xs" : "h-8 px-3.5 text-[0.66rem]",
        standing === "national-finalist" && "border-warm/70 bg-warm text-background",
        standing === "finalist" && "border-warm/60 bg-warm/10 text-warm",
        standing === "participant" && "border-foreground/25 text-ink-soft",
        standing === "milestone" && "border-dashed border-foreground/35 text-ink-soft",
      )}
    >
      {STANDING_LABEL[standing]}
    </span>
  );
}

function Links({ a }: { a: Achievement }) {
  const project = a.projectSlug ? getProject(a.projectSlug) : undefined;
  if (!project && !a.link) return null;
  const cls =
    "group/link inline-flex min-h-10 items-center gap-2 text-sm text-foreground underline decoration-warm/40 underline-offset-[6px] transition-colors hover:decoration-warm";
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-1">
      {project ? (
        <Link href={`/projects/${project.slug}`} data-cursor="link" className={cls}>
          Case study: {project.title}
          <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:translate-x-1" />
        </Link>
      ) : null}
      {a.link ? (
        <a href={a.link.href} target="_blank" rel="noopener noreferrer" data-cursor="link" className={cls}>
          {a.link.label}
          <span className="sr-only"> (opens in a new tab)</span>
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero plate (top standing)                                                  */
/* -------------------------------------------------------------------------- */

function HeroPlate({ a, no }: { a: Achievement; no: string }) {
  const label = STANDING_LABEL[a.standing];
  const showTitle = a.title.trim().toLowerCase() !== label.toLowerCase();
  return (
    <article
      data-standing={a.standing}
      aria-labelledby={`achievement-${a.id}`}
      data-a-hero
      className="mat-brushed relative isolate overflow-hidden rounded-[1.75rem] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_60px_140px_-60px_color-mix(in_oklab,var(--warm)_60%,transparent)]"
    >
      {/* Warm key light raking across the plate */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_22%_45%,color-mix(in_oklab,var(--warm)_26%,transparent),transparent_70%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-warm/70 to-transparent" />

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 lg:p-12">
        <div className="relative mx-auto w-full max-w-[22rem] md:max-w-[26rem]">
          <Medallion
            arcText={`${a.event} · ${label}`}
            centerTop={a.year}
            centerBottom={label}
            tone="amber"
            rosetteClassName="a-rosette"
          />
        </div>

        <div className="min-w-0">
          <p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.62rem]">
            <span className="text-warm">{no}</span>
            <span aria-hidden className="h-px w-6 bg-warm/40" />
            <span>{a.year}</span>
            <span aria-hidden>·</span>
            <span>Highest standing on record</span>
          </p>
          <h3 id={`achievement-${a.id}`} className="display-grotesk mt-5 text-[clamp(2rem,4.6vw,4.4rem)] text-foreground">
            {a.event}
          </h3>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="sr-only">Standing: </span>
            <StandingStamp standing={a.standing} size="lg" />
            {showTitle ? <span className="text-base text-ink-soft">{a.title}</span> : null}
          </div>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">{a.detail}</p>
          <div className="mt-6">
            <Links a={a} />
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Ledger rows                                                                */
/* -------------------------------------------------------------------------- */

function LedgerRow({ a, no, showYear }: { a: Achievement; no: string; showYear: boolean }) {
  const label = STANDING_LABEL[a.standing];
  const showTitle = a.title.trim().toLowerCase() !== label.toLowerCase();
  const final = isFinal(a.standing);

  return (
    <li
      data-standing={a.standing}
      data-a-row
      className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[4.5rem_8.5rem_minmax(0,1fr)] md:gap-x-6"
    >
      {/* Spine marker */}
      <div className="relative flex justify-center pt-7 md:justify-start md:pt-9">
        <span
          aria-hidden
          data-a-marker
          data-on="true"
          className={cn(
            "relative z-10 grid size-4 place-items-center rounded-full border bg-background transition-colors duration-500 md:ml-[0.4rem]",
            "border-foreground/30 data-[on=true]:border-warm",
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full transition-colors duration-500",
              final ? "bg-foreground/30 [[data-on=true]>&]:bg-warm" : "bg-foreground/25 [[data-on=true]>&]:bg-foreground/70",
            )}
          />
        </span>
        <span aria-hidden className="absolute top-[2.3rem] left-[2.1rem] hidden font-mono text-[0.6rem] tracking-[0.14em] text-muted-foreground md:block">
          {no}
        </span>
      </div>

      {/* Year (desktop column) */}
      <div aria-hidden className="hidden pt-5 md:block">
        {showYear ? <span className="display-grotesk text-outline block text-[3.4rem] leading-none">{a.year}</span> : null}
      </div>

      {/* Entry */}
      <div
        className={cn(
          "relative min-w-0 rounded-2xl border p-5 sm:p-6",
          final
            ? "mat-brushed overflow-hidden border-warm/30 shadow-[0_40px_90px_-50px_color-mix(in_oklab,var(--warm)_55%,transparent)]"
            : "border-hairline bg-[color-mix(in_oklab,var(--surface)_70%,transparent)]",
        )}
      >
        {final ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_90%_at_100%_0%,color-mix(in_oklab,var(--warm)_16%,transparent),transparent_70%)]" />
        ) : null}
        <div className={cn("relative grid gap-5", final && "sm:grid-cols-[minmax(0,1fr)_8.5rem] sm:items-center")}>
          <div className="min-w-0">
            <p className="label-mono flex items-center gap-2 text-[0.6rem]">
              <span className="md:hidden">{no} ·</span>
              <span>{a.year}</span>
            </p>
            <h3 id={`achievement-${a.id}`} className="display mt-2 text-[clamp(1.6rem,2.8vw,2.4rem)] leading-[1.04] text-foreground">
              {a.event}
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="sr-only">Standing: </span>
              <StandingStamp standing={a.standing} />
              {showTitle ? <span className="text-[0.95rem] text-ink-soft">{a.title}</span> : null}
            </div>
            <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">{a.detail}</p>
            <div className="mt-3">
              <Links a={a} />
            </div>
          </div>
          {final ? (
            <div className="mx-auto w-28 sm:w-full">
              <Medallion arcText={`${a.event} · ${label}`} centerTop={a.year} centerBottom={label} tone="steel" />
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** A non-semantic pointer row in the ledger for the entry featured on the hero plate. */
function PointerRow({ a, no, showYear }: { a: Achievement; no: string; showYear: boolean }) {
  return (
    <li aria-hidden className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[4.5rem_8.5rem_minmax(0,1fr)] md:gap-x-6">
      <div className="relative flex justify-center pt-5 md:justify-start">
        <span data-a-marker data-on="true" className="relative z-10 grid size-4 place-items-center rounded-full border border-foreground/30 bg-background data-[on=true]:border-warm md:ml-[0.4rem]">
          <span className="size-2 rounded-full bg-warm" />
        </span>
      </div>
      <div className="hidden md:block">
        {showYear ? <span className="display-grotesk text-outline block text-[3.4rem] leading-none">{a.year}</span> : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-dashed border-warm/35 px-5 py-4">
        <span className="font-mono text-[0.6rem] tracking-[0.14em] text-warm">{no}</span>
        <span className="text-base text-foreground">{a.event}</span>
        <span className="font-mono text-[0.62rem] tracking-[0.16em] text-warm uppercase">{STANDING_LABEL[a.standing]}</span>
        <span className="ml-auto font-mono text-[0.6rem] tracking-[0.14em] text-muted-foreground uppercase">↑ Featured plate</span>
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export function Achievements() {
  const rootRef = useRef<HTMLElement>(null);

  // Hero = the best standing (ties keep content order). Ledger = everything by year, newest first.
  const all = profile.achievements;
  const hero = [...all].sort((x, y) => RANK[x.standing] - RANK[y.standing])[0];
  const ledger = [...all].sort((x, y) => y.year.localeCompare(x.year));
  const numbers = new Map(ledger.map((a, i) => [a.id, entryNo(i)]));

  const totals = [
    { label: "Finals reached", value: all.filter((a) => isFinal(a.standing)).length },
    { label: "Participations", value: all.filter((a) => a.standing === "participant").length },
    { label: "Milestones", value: all.filter((a) => a.standing === "milestone").length },
  ];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const ledgerEl = root.querySelector<HTMLElement>("[data-a-ledger]");
        // Scroll-drawn amber spine.
        gsap.fromTo(
          "[data-a-spine]",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: { trigger: ledgerEl, start: "top 70%", end: "bottom 65%", scrub: 0.6 },
          },
        );
        // Markers light as the spine reaches them.
        const markers = gsap.utils.toArray<HTMLElement>("[data-a-marker]");
        markers.forEach((m) => {
          m.dataset.on = "false";
          ScrollTrigger.create({
            trigger: m,
            start: "top 66%",
            onEnter: () => (m.dataset.on = "true"),
            onLeaveBack: () => (m.dataset.on = "false"),
          });
        });
        gsap.utils.toArray<HTMLElement>("[data-a-row]").forEach((row) => {
          gsap.from(row, { x: 36, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: row, start: "top 85%", once: true } });
        });
        // The hero medallion's engraving turns slowly with scroll; the key light drifts.
        gsap.to(".a-rosette", {
          rotation: 50,
          ease: "none",
          scrollTrigger: { trigger: "[data-a-hero]", start: "top bottom", end: "bottom top", scrub: true },
        });
        gsap.fromTo(
          "[data-a-light]",
          { "--y": "10%" },
          { "--y": "60%", ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } },
        );
        gsap.fromTo(
          "[data-a-ghost]",
          { xPercent: 6 },
          { xPercent: -10, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } },
        );
        return () => markers.forEach((m) => (m.dataset.on = "true"));
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      id="achievements"
      aria-labelledby="achievements-title"
      className="relative isolate scroll-mt-20 overflow-hidden py-24 md:py-36"
    >
      {/* Warm key light + ledger rules */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--background)_86%,transparent)_8%,color-mix(in_oklab,var(--background)_90%,transparent)_92%,transparent)]" />
        <div
          data-a-light
          className="absolute inset-0 [--y:12%] bg-[radial-gradient(45%_40%_at_18%_var(--y),color-mix(in_oklab,var(--warm)_20%,transparent),transparent_70%),radial-gradient(30%_30%_at_90%_80%,color-mix(in_oklab,var(--warm)_7%,transparent),transparent_70%)]"
        />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0_47px,color-mix(in_oklab,var(--foreground)_5%,transparent)_47px_48px)] [mask-image:linear-gradient(180deg,transparent,black_25%,black_80%,transparent)]" />
      </div>

      <div className="container-wide">
        {/* ---------- Header ---------- */}
        <div className="relative">
          <p
            aria-hidden
            data-a-ghost
            className="display-grotesk text-outline pointer-events-none absolute -top-[0.3em] right-0 text-[clamp(5rem,20vw,21rem)] leading-none whitespace-nowrap opacity-40 select-none"
          >
            Ledger
          </p>
          <p className="label-mono relative flex items-center gap-3">
            <span className="text-warm">07</span>
            <span aria-hidden className="h-px w-8 bg-warm/40" />
            <span>Recognition</span>
          </p>
          <div className="relative mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12 lg:items-end">
            <h2 id="achievements-title" className="display-grotesk text-[clamp(2.4rem,7.4vw,7.5rem)] text-foreground lg:col-span-8">
              Where the work was{" "}
              <em className="display font-normal tracking-[-0.03em] text-warm normal-case italic">tested.</em>
            </h2>
            <dl className="grid grid-cols-3 border-y border-warm/25 lg:col-span-4">
              {totals.map((t) => (
                <div key={t.label} className="border-r border-warm/15 px-3 py-4 last:border-r-0">
                  <dt className="font-mono text-[0.58rem] tracking-[0.14em] text-muted-foreground uppercase">{t.label}</dt>
                  <dd className="display-grotesk mt-2 text-3xl text-foreground tabular-nums">{String(t.value).padStart(2, "0")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* ---------- Hero plate ---------- */}
        {hero ? (
          <div className="mt-14 md:mt-20">
            <HeroPlate a={hero} no={numbers.get(hero.id) ?? entryNo(0)} />
          </div>
        ) : null}

        {/* ---------- Ledger ---------- */}
        <div className="mt-16 md:mt-24">
          <div aria-hidden className="mb-6 hidden grid-cols-[4.5rem_8.5rem_minmax(0,1fr)] gap-x-6 border-b border-warm/25 pb-3 font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase md:grid">
            <span>Entry</span>
            <span>Year</span>
            <span>Event · standing · linked work</span>
          </div>
          <div data-a-ledger className="relative">
            {/* Spine: hairline track + amber line drawn by scroll */}
            <span aria-hidden className="pointer-events-none absolute top-0 bottom-0 left-[1.125rem] w-px bg-hairline md:left-[0.9rem]" />
            <span
              aria-hidden
              data-a-spine
              className="pointer-events-none absolute top-0 bottom-0 left-[1.125rem] w-px origin-top bg-gradient-to-b from-warm via-warm/80 to-warm/30 shadow-[0_0_12px_color-mix(in_oklab,var(--warm)_60%,transparent)] md:left-[0.9rem]"
            />
            <ol aria-label="Hackathons, finals and milestones by year" className="relative space-y-6 md:space-y-8">
              {ledger.map((a, i) => {
                const showYear = i === 0 || a.year !== ledger[i - 1].year;
                const no = numbers.get(a.id) ?? "";
                return a.id === hero?.id ? (
                  <PointerRow key={a.id} a={a} no={no} showYear={showYear} />
                ) : (
                  <LedgerRow key={a.id} a={a} no={no} showYear={showYear} />
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

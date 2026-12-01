"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Download, FileText, Mail, MapPin } from "lucide-react";
import { profile, siteArtwork } from "@/content";
import { ContactForm } from "@/components/contact/contact-form";
import { SignalField } from "@/components/contact/signal-field";
import { Magnetic } from "@/components/layout/footer-client";
import { gsap } from "@/components/motion/smooth-scroll";
import { BRAND_LABELS, BrandIcon, SOCIALS } from "@/components/sections/hero";
import { cn } from "@/lib/utils";

/** "https://linkedin.com/in/skkausik" → "linkedin.com/in/skkausik" */
function displayUrl(href: string): string {
  try {
    const url = new URL(href);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
  } catch {
    return href;
  }
}

const RESUME_FILENAME = `${profile.name.replace(/\s+/g, "-")}-Resume.pdf`;

type CopyState = "idle" | "copied" | "error";

/** Copies the public email and announces the result politely to screen readers. */
function CopyEmailButton({ email }: { email: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("error");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2400);
  };

  const copied = state === "copied";
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className={cn(
          "relative z-10 inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 font-mono text-[0.68rem] uppercase tracking-[0.14em] transition-colors",
          copied
            ? "border-success/40 bg-success/10 text-success"
            : "border-hairline bg-background/40 text-ink-soft hover:border-signal/50 hover:text-foreground",
        )}
      >
        {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        <span>
          {copied ? "Copied" : "Copy"}
          <span className="sr-only"> email address</span>
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Copied" : state === "error" ? "Copy failed. Select the address to copy it manually." : ""}
      </span>
    </>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Action tiles
 * -----------------------------------------------------------------------------------------------*/

/** Tracks the pointer for the tile's spotlight via CSS variables (no React state per move). */
function trackSpotlight(event: ReactPointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

const tileBase =
  "group/tile relative isolate flex h-full flex-col overflow-hidden rounded-[1.35rem] p-5 transition-[border-color,box-shadow] duration-500 ease-out-expo hover:border-signal/40 sm:p-6";

function Spotlight() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover/tile:opacity-100 bg-[radial-gradient(260px_circle_at_var(--mx,50%)_var(--my,50%),color-mix(in_oklab,var(--signal)_16%,transparent),transparent_70%)]"
    />
  );
}

function TileIndex({ n, label }: { n: string; label: string }) {
  return (
    <span className="label-mono flex items-center gap-2 text-[0.62rem]">
      <span className="text-signal">{n}</span>
      <span aria-hidden className="h-px w-4 bg-hairline" />
      {label}
    </span>
  );
}

function SocialTile({ name, href, n }: { name: keyof typeof BRAND_LABELS; href: string; n: string }) {
  return (
    <Magnetic strength={0.06} className="h-full">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onPointerMove={trackSpotlight}
        data-cursor="link"
        className={cn(tileBase, "mat-frost min-h-40 justify-between")}
      >
        <Spotlight />
        <span className="flex items-start justify-between gap-3">
          <TileIndex n={n} label="Profile" />
          <ArrowUpRight
            aria-hidden
            className="size-5 shrink-0 text-muted-foreground transition-transform duration-500 ease-out-expo group-hover/tile:-translate-y-1 group-hover/tile:translate-x-1 group-hover/tile:text-signal"
          />
        </span>
        <span className="mt-8 block">
          <BrandIcon name={name} className="size-6 text-foreground/85 transition-colors group-hover/tile:text-signal" />
          <span className="display-grotesk mt-4 block text-[1.15rem] leading-none tracking-[-0.02em] text-foreground sm:text-[1.3rem]">
            {BRAND_LABELS[name]}
          </span>
          <span className="mt-2 block truncate font-mono text-[0.7rem] text-muted-foreground">{displayUrl(href)}</span>
        </span>
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </Magnetic>
  );
}

function ResumeTile({ n }: { n: string }) {
  return (
    <Magnetic strength={0.06} className="h-full">
      <div onPointerMove={trackSpotlight} className={cn(tileBase, "mat-frost min-h-40 justify-between")}>
        <Spotlight />
        <span className="flex items-start justify-between gap-3">
          <TileIndex n={n} label="Document" />
          <FileText aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </span>
        <span className="mt-8 block">
          <span className="display-grotesk block text-[1.15rem] leading-none tracking-[-0.02em] text-foreground sm:text-[1.3rem]">
            Résumé
          </span>
          <span className="mt-3 flex flex-wrap gap-2">
            <a
              href="/resume/pdf"
              download={RESUME_FILENAME}
              data-cursor="link"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[0.78rem] font-medium text-background transition-opacity hover:opacity-90"
            >
              <Download aria-hidden className="size-3.5" />
              Download PDF
            </a>
            <Link
              href="/resume"
              data-cursor="link"
              className="inline-flex h-10 items-center rounded-full border border-hairline px-3.5 text-[0.78rem] text-ink-soft transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              View online
            </Link>
          </span>
        </span>
      </div>
    </Magnetic>
  );
}

function EmailTile() {
  return (
    <Magnetic strength={0.04} className="sm:col-span-2">
      <div onPointerMove={trackSpotlight} className={cn(tileBase, "mat-brushed mat-edge-glow min-h-48 justify-between")}>
        <Spotlight />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-6 top-0 -z-10 h-px bg-linear-to-r from-transparent via-signal/70 to-transparent"
        />
        <span className="flex items-start justify-between gap-3">
          <TileIndex n="01" label="Email · direct line" />
          <Mail aria-hidden className="size-5 shrink-0 text-signal" />
        </span>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <a
            href={`mailto:${profile.email}`}
            data-cursor="link"
            className="group/mail display relative min-w-0 text-[clamp(1.7rem,3.1vw,2.6rem)] leading-[1.05] text-foreground [overflow-wrap:anywhere]"
          >
            {profile.email}
            <span
              aria-hidden
              className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-[0.18] bg-signal transition-transform duration-700 ease-out-expo group-hover/mail:scale-x-100 group-focus-visible/mail:scale-x-100"
            />
          </a>
          <CopyEmailButton email={profile.email} />
        </div>
      </div>
    </Magnetic>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Headline
 * -----------------------------------------------------------------------------------------------*/

/** One masked line of the finale headline; GSAP lifts `[data-line]` out of its clip. */
function Line({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("block overflow-hidden pb-[0.08em] -mb-[0.08em]", className)}>
      <span data-line className="block will-change-transform">
        {children}
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Section
 * -----------------------------------------------------------------------------------------------*/

/**
 * Contact finale: the chamber where the lattice resolves into one luminous node. Full-bleed
 * pointer-reactive signal field, a giant masked headline, magnetic action tiles and the
 * contact form on a frosted plate.
 */
export function ContactSection() {
  const rootRef = useRef<HTMLElement>(null);
  const artwork = siteArtwork["chamber-contact"];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let mm: ReturnType<typeof gsap.matchMedia> | undefined;
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-line]", {
          yPercent: 118,
          rotate: 1.5,
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.1,
          scrollTrigger: { trigger: "[data-headline]", start: "top 85%", once: true },
        });
        gsap.from("[data-rise]", {
          y: 36,
          opacity: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: "[data-actions]", start: "top 88%", once: true },
        });
        gsap.fromTo(
          "[data-ghost]",
          { yPercent: 14 },
          {
            yPercent: -10,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    }, root);
    return () => {
      mm?.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      id="contact"
      aria-labelledby="contact-title"
      className="relative isolate scroll-mt-20 overflow-hidden pb-24 pt-28 md:pb-36 md:pt-40"
    >
      {/* ---- Backdrop: optional artwork, atmosphere, the converging signal field, vignettes ---- */}
      {artwork ? (
        <div aria-hidden className="absolute inset-0 -z-30">
          <Image
            src={artwork.src}
            alt=""
            fill
            sizes="100vw"
            placeholder={artwork.blurDataURL ? "blur" : "empty"}
            blurDataURL={artwork.blurDataURL}
            className="object-cover opacity-45 dark:opacity-55"
          />
        </div>
      ) : null}
      <div
        aria-hidden
        className="atmosphere absolute inset-0 -z-20 opacity-90 [--x:74%] [--y:30%]"
      />
      <SignalField className="-z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 bg-linear-to-b from-background to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64 bg-linear-to-t from-background via-background/70 to-transparent"
      />
      {/* Ghost index, drifting slower than the page. */}
      <span
        aria-hidden
        data-ghost
        className="display-grotesk text-outline pointer-events-none absolute -right-[0.06em] top-[18%] -z-10 hidden select-none md:block text-[clamp(10rem,30vw,34rem)] leading-none opacity-40"
      >
        10
      </span>

      <div className="container-wide relative">
        {/* Meta rail */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-hairline pb-5">
          <p className="label-mono flex items-center gap-3">
            <span className="text-signal">10</span>
            <span aria-hidden className="h-px w-8 bg-hairline" />
            <span>Contact</span>
            <span aria-hidden className="text-foreground/25">/</span>
            <span>Finale</span>
          </p>
          {artwork ? (
            <p className="label-mono text-[0.6rem]">
              Backdrop · {artwork.kind === "screenshot" ? "Live capture" : "Illustration"}
            </p>
          ) : (
            <p aria-hidden className="label-mono hidden text-[0.6rem] sm:block">
              fig. 10 — every signal resolves to one node
            </p>
          )}
        </div>

        {/* Headline */}
        <h2
          id="contact-title"
          data-headline
          className="display-grotesk mt-10 text-[clamp(2.7rem,10vw,11rem)] text-foreground md:mt-14"
        >
          <Line>Let&apos;s build</Line>{" "}
          <Line className="text-metal">something</Line>{" "}
          <Line>
            <em className="display text-gradient-signal inline-block pr-[0.12em] text-[1.12em] normal-case italic leading-[0.9] tracking-[-0.03em]">
              extraordinary
            </em>
            <span className="text-signal">.</span>
          </Line>
        </h2>

        {/* Actions + form */}
        <div data-actions className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-12 lg:gap-10 xl:gap-14">
          <div className="flex flex-col gap-8 lg:col-span-5">
            <div data-rise className="max-w-xl">
              <p className="text-lg leading-relaxed text-ink-soft md:text-xl">
                A role, a research collaboration, or a system that needs to exist. Pick a line below; every one of
                them reaches me directly.
              </p>
              <dl className="mt-6 grid gap-3 font-mono text-[0.72rem] uppercase tracking-[0.12em]">
                <div>
                  <dt className="sr-only">Status</dt>
                  <dd className="flex items-start gap-3 leading-relaxed text-foreground">
                    <span aria-hidden className="relative mt-[0.3rem] flex size-2 shrink-0">
                      <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-pulse-soft" />
                      <span className="relative m-auto size-1.5 rounded-full bg-success" />
                    </span>
                    {profile.availability}
                  </dd>
                </div>
                <div>
                  <dt className="sr-only">Location</dt>
                  <dd className="flex items-start gap-3 text-muted-foreground">
                    <MapPin aria-hidden className="mt-px size-3.5 shrink-0" />
                    {profile.location}
                  </dd>
                </div>
              </dl>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2" aria-label="Ways to reach me">
              <li data-rise className="sm:col-span-2">
                <EmailTile />
              </li>
              {SOCIALS.map(({ name, href }, i) => (
                <li data-rise key={name}>
                  <SocialTile name={name} href={href} n={String(i + 2).padStart(2, "0")} />
                </li>
              ))}
              <li data-rise>
                <ResumeTile n={String(SOCIALS.length + 2).padStart(2, "0")} />
              </li>
            </ul>
          </div>

          {/* Form on a frosted plate */}
          <div data-rise className="lg:col-span-7">
            <div className="mat-frost mat-edge-glow relative overflow-hidden rounded-[1.75rem] p-5 sm:p-8 md:p-10 xl:p-12">
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-signal/60 to-transparent"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--signal)_14%,transparent),transparent)]"
              />
              {/* Corner registration marks */}
              <span aria-hidden className="pointer-events-none absolute left-4 top-4 size-3 border-l border-t border-foreground/25" />
              <span aria-hidden className="pointer-events-none absolute right-4 top-4 size-3 border-r border-t border-foreground/25" />
              <span aria-hidden className="pointer-events-none absolute bottom-4 left-4 size-3 border-b border-l border-foreground/25" />
              <span aria-hidden className="pointer-events-none absolute bottom-4 right-4 size-3 border-b border-r border-foreground/25" />

              <div className="relative mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6 md:mb-10">
                <div>
                  <p className="label-mono text-[0.62rem]">Transmission</p>
                  <h3 className="display mt-2 text-[clamp(2rem,3.4vw,2.9rem)] leading-none text-foreground">
                    Send a <em className="text-gradient-signal pr-[0.08em]">message</em>
                  </h3>
                </div>
                <span aria-hidden className="label-mono flex items-center gap-2 text-[0.6rem]">
                  <span className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]" />
                  direct line
                </span>
              </div>
              <div className="relative">
                <ContactForm />
              </div>
            </div>
          </div>
        </div>

        {/* Sign-off rail */}
        <div
          aria-hidden
          className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-muted-foreground md:mt-24"
        >
          <span>Signal → System</span>
          <span className="hidden sm:inline">{profile.location}</span>
          <span className="flex items-center gap-2">
            End of transmission <span className="text-signal">∎</span>
          </span>
        </div>
      </div>
    </section>
  );
}

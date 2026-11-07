"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Download, MapPin, Radio } from "lucide-react";
import { profile } from "@/content";
import { Section } from "@/components/layout/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ContactForm } from "@/components/contact/contact-form";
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
          "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors",
          copied
            ? "border-success/40 bg-success/10 text-success"
            : "border-hairline text-ink-soft hover:border-foreground/40 hover:text-foreground",
        )}
      >
        {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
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

function DetailRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <RevealItem className="grid grid-cols-[6.5rem_1fr] items-center gap-4 border-b border-hairline py-3.5 sm:grid-cols-[8rem_1fr]">
      <dt className="label-mono">{term}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </RevealItem>
  );
}

const rowLink =
  "group -my-1.5 flex min-h-10 items-center justify-between gap-3 rounded-md py-1.5 transition-colors hover:text-signal";

export function ContactSection() {
  return (
    <Section
      id="contact"
      index="10"
      eyebrow="Contact"
      title="Have an interesting idea? Let's build something meaningful."
      headerClassName="max-w-4xl"
    >
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        {/* Direct lines */}
        <div className="lg:col-span-5">
          <Reveal>
            <p className="label-mono">Write to me</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
              <a
                href={`mailto:${profile.email}`}
                className="display group relative text-[clamp(1.85rem,3.4vw,2.75rem)] leading-tight text-foreground [overflow-wrap:anywhere]"
              >
                {profile.email}
                <span
                  aria-hidden
                  className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-[0.2] bg-signal transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
                />
              </a>
              <CopyEmailButton email={profile.email} />
            </div>
          </Reveal>

          <RevealGroup as="div" className="mt-12">
            <dl className="border-t border-hairline">
              {SOCIALS.map(({ name, href }) => (
                <DetailRow key={name} term={BRAND_LABELS[name]}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={rowLink}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <BrandIcon name={name} className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{displayUrl(href)}</span>
                    </span>
                    <span className="sr-only">(opens in a new tab)</span>
                    <ArrowUpRight
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal"
                    />
                  </a>
                </DetailRow>
              ))}
              <DetailRow term="Résumé">
                <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <a href="/resume/pdf" download={RESUME_FILENAME} className={cn(rowLink, "justify-start")}>
                    <Download aria-hidden className="size-3.5 text-muted-foreground group-hover:text-signal" />
                    Download PDF
                  </a>
                  <Link href="/resume" className={cn(rowLink, "justify-start text-muted-foreground")}>
                    View online
                  </Link>
                </span>
              </DetailRow>
              <DetailRow term="Location">
                <span className="flex items-center gap-2.5">
                  <MapPin aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  {profile.location}
                </span>
              </DetailRow>
              <DetailRow term="Status">
                <span className="flex items-start gap-2.5">
                  <Radio aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {profile.availability}
                </span>
              </DetailRow>
            </dl>
          </RevealGroup>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-hairline bg-card p-5 sm:p-8 md:p-10">
              <div className="mb-8 flex items-center justify-between gap-4 border-b border-hairline pb-5">
                <h3 className="label-mono text-foreground">Send a message</h3>
                <span aria-hidden className="label-mono text-[0.62rem]">
                  fig. 04 — direct line
                </span>
              </div>
              <ContactForm />
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

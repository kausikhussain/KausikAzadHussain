"use client";

import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import {
  ArrowUpRight,
  Cpu,
  Database,
  KeyRound,
  MessageCircle,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  CircleHelp,
  type LucideIcon,
} from "lucide-react";
import { kaiCopy } from "@/content";
import { useKai } from "@/components/kai/kai-context";
import { Section } from "@/components/layout/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** How a question becomes an answer. Mirrors the /api/kai contract in docs/BUILD-BRIEF.md. */
const PIPELINE: { label: string; sub: string; icon: LucideIcon }[] = [
  { label: "Visitor", sub: "asks a question", icon: User },
  { label: "Secure API", sub: "validated · rate-limited", icon: ShieldCheck },
  { label: "Portfolio knowledge base", sub: "curated portfolio content", icon: Database },
  { label: "Retrieval", sub: "most relevant passages", icon: ScanSearch },
  { label: "LLM", sub: "key stays on the server", icon: Cpu },
  { label: "Grounded answer", sub: "streamed with sources", icon: MessageCircle },
];

const GROUND_RULES: { title: string; detail: string; icon: LucideIcon }[] = [
  {
    title: "Never invents",
    detail: "Answers come only from Kausik's curated portfolio content: no guessed metrics, roles or results.",
    icon: ShieldCheck,
  },
  {
    title: "Says when it doesn't know",
    detail: "If the portfolio doesn't cover a question, KAI says the information isn't available instead of filling the gap.",
    icon: CircleHelp,
  },
  {
    title: "Labels offline answers",
    detail: "When no model is reachable, answers come from local retrieval and are marked “Offline answer · not AI-generated”.",
    icon: Tag,
  },
  {
    title: "Keys stay server-side",
    detail: "Your browser only talks to this site's own API. Model keys never reach the client.",
    icon: KeyRound,
  },
];

/* Pipeline pulse timing (seconds): one pulse travels the whole chain per cycle. */
const STEP = 0.5;
const TRAVEL = 0.8;
const CYCLE = STEP * (PIPELINE.length - 1) + 1.8;

export function KaiSection() {
  const { ask, open } = useKai();

  return (
    <Section
      id="kai"
      index="09"
      eyebrow={`Ask ${kaiCopy.name}`}
      title={`Meet ${kaiCopy.name}, the portfolio that answers back.`}
      intro={
        <>
          {kaiCopy.name} ({kaiCopy.longName}) is a retrieval-grounded assistant built into this site. It answers
          questions about projects, research, skills and experience from the same content you are reading here, and
          points you to the case study it used.
        </>
      }
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Ground rules */}
        <div className="lg:col-span-5">
          <Reveal y={12}>
            <h3 className="label-mono">Ground rules</h3>
          </Reveal>
          <RevealGroup as="ul" className="mt-6 border-t border-hairline">
            {GROUND_RULES.map(({ title, detail, icon: Icon }) => (
              <RevealItem
                as="li"
                key={title}
                className="grid grid-cols-[2.25rem_1fr] gap-x-4 border-b border-hairline py-5"
              >
                <span
                  aria-hidden
                  className="mt-0.5 grid size-9 place-items-center rounded-full border border-hairline text-signal"
                >
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-base font-medium text-foreground">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{detail}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        {/* Console */}
        <div className="lg:col-span-7">
          <Reveal>
            <div className="relative overflow-hidden rounded-2xl border border-hairline bg-card">
              <div className="flex items-center justify-between gap-4 border-b border-hairline px-5 py-3.5 md:px-7">
                <span className="label-mono flex items-center gap-2.5 text-foreground">
                  <Sparkles aria-hidden className="size-3.5 text-signal" />
                  {kaiCopy.name}
                  <span className="text-muted-foreground">· {kaiCopy.longName}</span>
                </span>
                <span aria-hidden className="flex gap-1.5">
                  <span className="size-2 rounded-full bg-foreground/15" />
                  <span className="size-2 rounded-full bg-foreground/15" />
                  <span className="size-2 rounded-full bg-foreground/15" />
                </span>
              </div>

              <div className="p-5 md:p-7">
                <div className="flex gap-3">
                  <span aria-hidden className="mt-1 font-mono text-xs text-signal">
                    {kaiCopy.name}&nbsp;›
                  </span>
                  <p className="text-base leading-relaxed text-foreground/90 md:text-lg">{kaiCopy.greeting}</p>
                </div>

                <h3 className="label-mono mt-8" id="kai-suggestions-title">
                  Try asking
                </h3>
                <ul aria-labelledby="kai-suggestions-title" className="mt-4 flex flex-wrap gap-2">
                  {kaiCopy.suggested.map((question) => (
                    <li key={question}>
                      <button
                        type="button"
                        onClick={() => ask(question)}
                        className="group inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline px-4 py-2 text-left text-sm text-ink-soft transition-colors hover:border-signal/50 hover:bg-signal/5 hover:text-foreground"
                      >
                        {question}
                        <ArrowUpRight
                          aria-hidden
                          className="size-3.5 shrink-0 opacity-50 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100"
                        />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-md text-xs leading-relaxed text-muted-foreground">{kaiCopy.disclaimer}</p>
                  <button
                    type="button"
                    onClick={open}
                    className="group inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90"
                  >
                    <MessageSquareText aria-hidden className="size-4" />
                    Open {kaiCopy.name}
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Pipeline */}
      <Reveal className="mt-14 md:mt-20">
        <figure className="rounded-2xl border border-hairline bg-surface/40 p-5 sm:p-7 md:p-9">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3 md:mb-10">
            <p className="label-mono">fig. 03 — how an answer is made</p>
            <p className="label-mono text-[0.62rem]">request → grounded response</p>
          </div>
          <Pipeline />
          <figcaption className="mt-8 border-t border-hairline pt-5 text-sm leading-relaxed text-muted-foreground md:mt-10">
            No model key configured, or the provider is down? Retrieval still runs locally and the reply is labelled{" "}
            <span className="whitespace-nowrap rounded-md border border-warning/30 bg-warning/10 px-1.5 py-0.5 font-mono text-[0.7rem] text-warning">
              Offline answer · not AI-generated
            </span>
            .
          </figcaption>
        </figure>
      </Reveal>
    </Section>
  );
}

/**
 * Six-step flow. Vertical on small screens, horizontal from `lg`. A single highlight travels
 * the chain while the figure is on screen; it is static with reduced motion and pauses offscreen.
 */
function Pipeline() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px -10% 0px" });
  const reduce = useReducedMotion();
  const animate = inView && !reduce;
  const last = PIPELINE.length - 1;

  const loop = (delay: number) => ({
    duration: TRAVEL,
    delay,
    repeat: Infinity,
    repeatDelay: CYCLE - TRAVEL,
    ease: [0.65, 0, 0.35, 1] as const,
  });

  return (
    <ol ref={ref} aria-label={`How ${kaiCopy.name} answers a question`} className="grid lg:grid-cols-6">
      {PIPELINE.map(({ label, sub, icon: Icon }, i) => {
        const isLast = i === last;
        return (
          <li
            key={label}
            className={cn(
              "relative grid grid-cols-[2.75rem_1fr] gap-x-4 lg:block lg:pr-5",
              !isLast && "pb-7 lg:pb-0",
            )}
          >
            {/* Node */}
            <span
              aria-hidden
              className={cn(
                "relative z-10 grid size-11 place-items-center rounded-full border bg-background",
                isLast ? "border-signal/60 text-signal" : "border-hairline text-ink-soft",
              )}
            >
              <Icon className="size-[1.05rem]" />
              {animate ? (
                <motion.span
                  className="absolute -inset-px rounded-full border border-signal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={loop(i === 0 ? 0 : (i - 1) * STEP + TRAVEL * 0.7)}
                />
              ) : null}
            </span>

            {/* Connector to the next node */}
            {!isLast ? (
              <span
                aria-hidden
                className="absolute bottom-0 left-[1.375rem] top-11 w-px overflow-hidden bg-hairline lg:bottom-auto lg:left-14 lg:right-3 lg:top-[1.375rem] lg:h-px lg:w-auto"
              >
                {animate ? (
                  <>
                    <motion.span
                      className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent via-signal to-transparent lg:hidden"
                      initial={{ y: "-100%" }}
                      animate={{ y: ["-100%", "200%"] }}
                      transition={loop(i * STEP)}
                    />
                    <motion.span
                      className="absolute inset-y-0 left-0 hidden w-1/2 bg-linear-to-r from-transparent via-signal to-transparent lg:block"
                      initial={{ x: "-100%" }}
                      animate={{ x: ["-100%", "200%"] }}
                      transition={loop(i * STEP)}
                    />
                  </>
                ) : null}
              </span>
            ) : null}

            {/* Label */}
            <div className="pt-1.5 lg:pt-5">
              <span aria-hidden className="font-mono text-[0.62rem] tracking-[0.16em] text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className={cn("mt-1 text-sm font-medium leading-snug", isLast ? "text-signal" : "text-foreground")}>
                {label}
              </p>
              <p className="mt-1 font-mono text-[0.68rem] leading-relaxed tracking-[0.04em] text-muted-foreground">
                {sub}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

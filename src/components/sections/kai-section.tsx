"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CircleHelp,
  Cpu,
  Database,
  FileText,
  KeyRound,
  MessageCircle,
  ScanSearch,
  ShieldCheck,
  Tag,
  User,
  type LucideIcon,
} from "lucide-react";
import { getProject, kaiCopy } from "@/content";
import { useKai } from "@/components/kai/kai-context";
import { KaiMark } from "@/components/kai/kai-mark";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** How a question becomes an answer. Mirrors the /api/kai contract in docs/BUILD-BRIEF.md. */
const PIPELINE: { label: string; sub: string; icon: LucideIcon }[] = [
  { label: "Visitor", sub: "asks a question", icon: User },
  { label: "Secure API", sub: "validated · rate-limited", icon: ShieldCheck },
  { label: "Knowledge base", sub: "curated portfolio content", icon: Database },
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

/* -------------------------------------------------------------------------------------------------
 * Preview transcript: a real suggested question replayed against the real case-study text
 * KAI retrieves for it. Clearly labelled as a preview, never as a live model response.
 * -----------------------------------------------------------------------------------------------*/

const PREVIEW_QUESTION =
  kaiCopy.suggested.find((q) => /crowdshield/i.test(q) && /risk/i.test(q)) ?? kaiCopy.suggested[0];
const PREVIEW_PROJECT = getProject("crowdshield");
const PREVIEW_FEATURE = PREVIEW_PROJECT?.features.find((f) => /risk score/i.test(f.title));
const PREVIEW_ANSWER = PREVIEW_FEATURE?.detail ?? PREVIEW_PROJECT?.summary ?? kaiCopy.greeting;
const ANSWER_WORDS = PREVIEW_ANSWER.split(" ");

type Phase = "typing" | "thinking" | "streaming" | "done";
interface Frame {
  phase: Phase;
  chars: number;
  words: number;
}
const FINAL: Frame = { phase: "done", chars: PREVIEW_QUESTION.length, words: ANSWER_WORDS.length };

/** Drives the transcript while it is on screen. Static final frame with reduced motion / offscreen. */
function useTranscript(active: boolean): Frame {
  const [frame, setFrame] = useState<Frame>(FINAL);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, ms);
      });

    const run = async () => {
      while (!cancelled) {
        setFrame({ phase: "typing", chars: 0, words: 0 });
        await wait(500);
        for (let c = 1; c <= PREVIEW_QUESTION.length && !cancelled; c += 2) {
          setFrame({ phase: "typing", chars: c, words: 0 });
          await wait(55);
        }
        if (cancelled) return;
        setFrame({ phase: "thinking", chars: PREVIEW_QUESTION.length, words: 0 });
        await wait(1300);
        for (let w = 1; w <= ANSWER_WORDS.length && !cancelled; w += 2) {
          setFrame({ phase: "streaming", chars: PREVIEW_QUESTION.length, words: w });
          await wait(70);
        }
        if (cancelled) return;
        setFrame(FINAL);
        await wait(7000);
      }
    };
    void run();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setFrame(FINAL);
    };
  }, [active]);

  return frame;
}

function Caret({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "ml-0.5 inline-block h-[1.05em] w-[0.5em] translate-y-[0.18em] rounded-[1px] bg-signal animate-pulse-soft",
        className,
      )}
    />
  );
}

function ConsolePreview() {
  const { ask, open } = useKai();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const frame = useTranscript(inView && !reduce);
  const question = PREVIEW_QUESTION.slice(0, frame.chars);
  const answer = ANSWER_WORDS.slice(0, frame.words).join(" ");
  const showAnswer = frame.phase === "streaming" || frame.phase === "done";

  return (
    <figure
      ref={ref}
      className="relative overflow-hidden rounded-[1.6rem] border border-hairline bg-background/70 shadow-[0_40px_120px_-50px_rgb(0_0_0/0.8)] backdrop-blur-xl"
    >
      {/* Brushed-metal window chrome */}
      <div className="mat-brushed relative flex items-center justify-between gap-4 rounded-none border-0 border-b border-hairline px-4 py-3 sm:px-6">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/10" />
        </span>
        <span className="label-mono hidden truncate text-[0.62rem] sm:block">kai — transcript preview</span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-signal/35 bg-signal/10 px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-signal">
          <span aria-hidden className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse-soft" />
          Preview
        </span>
      </div>

      {/* Transcript body (decorative replay; the text alternative follows) */}
      <div className="relative min-h-[25rem] px-4 py-6 sm:min-h-[24rem] sm:px-7 sm:py-8">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50 [background-image:repeating-linear-gradient(to_bottom,color-mix(in_oklab,var(--foreground)_4%,transparent)_0_1px,transparent_1px_4px)]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--signal)_16%,transparent),transparent)]"
        />

        <div aria-hidden className="relative flex flex-col gap-6 font-mono text-[0.8rem] leading-relaxed sm:text-[0.86rem]">
          <p className="text-[0.66rem] uppercase tracking-[0.16em] text-muted-foreground">
            <span className="text-success">●</span> {kaiCopy.name} ready · grounded in portfolio content
          </p>

          {/* Question */}
          <p className="flex gap-3 text-foreground">
            <span className="shrink-0 text-signal">you ›</span>
            <span className="min-h-[1.6em]">
              {question}
              {frame.phase === "typing" ? <Caret /> : null}
            </span>
          </p>

          {/* Answer */}
          <div className="flex gap-3">
            <span className="flex shrink-0 items-start gap-1.5 pt-[0.15em] text-signal">
              <KaiMark className="size-3.5" />
              kai ›
            </span>
            <div className="min-w-0 flex-1">
              {frame.phase === "thinking" ? (
                <span className="flex items-center gap-2.5 text-muted-foreground">
                  <span className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="size-1.5 rounded-full bg-signal animate-pulse-soft"
                        style={{ animationDelay: `${i * 0.18}s` }}
                      />
                    ))}
                  </span>
                  Searching Kausik&rsquo;s portfolio
                </span>
              ) : null}
              {showAnswer ? (
                <p className="font-sans text-[0.95rem] leading-relaxed text-ink-soft sm:text-[1.02rem]">
                  {answer}
                  {frame.phase === "streaming" ? <Caret /> : null}
                </p>
              ) : null}
              {frame.phase === "done" && PREVIEW_PROJECT ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">Sources</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-background/50 px-3 py-1 text-[0.72rem] text-ink-soft">
                    <FileText className="size-3 text-signal" />
                    {PREVIEW_PROJECT.title}
                  </span>
                  {PREVIEW_FEATURE ? (
                    <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.12em] text-success">
                      {PREVIEW_FEATURE.status}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <p className="sr-only">
          Preview transcript. Question: {PREVIEW_QUESTION}. Answer excerpt, from the {PREVIEW_PROJECT?.title ?? "case study"}{" "}
          case study: {PREVIEW_ANSWER}
        </p>
      </div>

      {/* Composer-like footer: real controls */}
      <div className="relative flex flex-col gap-3 border-t border-hairline bg-surface/40 p-3 sm:flex-row sm:items-center sm:p-4">
        <button
          type="button"
          onClick={open}
          data-cursor="link"
          className="group flex min-h-12 flex-1 items-center justify-between gap-3 rounded-2xl border border-hairline bg-background/60 pl-4 pr-1.5 text-left text-sm text-muted-foreground transition-colors hover:border-signal/45 hover:text-foreground"
        >
          <span className="truncate">Ask about projects, research, skills…</span>
          <span className="flex items-center gap-2">
            <kbd className="hidden h-6 min-w-6 place-items-center rounded-md border border-hairline px-1.5 font-mono text-[0.65rem] sm:grid">
              /
            </kbd>
            <span className="grid size-9 place-items-center rounded-xl bg-foreground text-background">
              <ArrowRight aria-hidden className="size-4" />
            </span>
          </span>
          <span className="sr-only">Open {kaiCopy.name}</span>
        </button>
        <button
          type="button"
          onClick={() => ask(PREVIEW_QUESTION)}
          data-cursor="link"
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-signal/35 bg-signal/10 px-4 text-sm font-medium text-foreground transition-colors hover:border-signal/60 hover:bg-signal/15"
        >
          Ask this live
          <ArrowUpRight aria-hidden className="size-4 text-signal" />
        </button>
      </div>

      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-hairline px-4 py-3 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground sm:px-6">
        <span>Preview · replays case-study text, not a live response</span>
        {PREVIEW_PROJECT ? (
          <Link
            href={`/projects/${PREVIEW_PROJECT.slug}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-ink-soft underline decoration-hairline underline-offset-4 transition-colors hover:text-foreground hover:decoration-signal"
          >
            Read the {PREVIEW_PROJECT.title} case study
          </Link>
        ) : null}
      </figcaption>
    </figure>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Section
 * -----------------------------------------------------------------------------------------------*/

export function KaiSection() {
  const { ask, open } = useKai();

  return (
    <section id="kai" aria-labelledby="kai-title" className="relative isolate scroll-mt-20 overflow-hidden py-28 md:py-40">
      {/* Terminal chamber backdrop */}
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 -z-20 opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_60%_45%,black,transparent_75%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-[38%] top-[30%] -z-20 h-[46rem] w-[60rem] max-w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--signal)_10%,transparent),transparent)]"
      />
      <span
        aria-hidden
        className="display-grotesk text-outline pointer-events-none absolute -right-[0.04em] top-[6%] -z-10 select-none text-[clamp(8rem,24vw,26rem)] leading-none opacity-25"
      >
        KAI
      </span>

      <div className="container-wide">
        {/* Header */}
        <header className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <Reveal y={12}>
              <p className="label-mono flex items-center gap-3">
                <span className="text-signal">09</span>
                <span aria-hidden className="h-px w-8 bg-hairline" />
                <span>Ask {kaiCopy.name}</span>
                <span aria-hidden className="text-foreground/25">/</span>
                <span>Terminal</span>
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 id="kai-title" className="mt-6 text-foreground">
                <span className="display-grotesk block text-[clamp(3.2rem,9vw,9.5rem)]">
                  Meet <span className="text-metal">{kaiCopy.name}</span>,
                </span>{" "}
                <span className="display mt-2 block text-[clamp(2rem,4.6vw,4.4rem)] italic">
                  the portfolio that <span className="text-gradient-signal pr-[0.08em]">answers back</span>.
                </span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="lg:col-span-5 lg:pb-3">
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              {kaiCopy.name} ({kaiCopy.longName}) is a retrieval-grounded assistant built into this site. It answers
              questions about projects, research, skills and experience from the same content you are reading here,
              and points you to the case study it used.
            </p>
            <p className="mt-5 flex flex-wrap items-center gap-2 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-muted-foreground">
              Open anywhere with
              <kbd className="rounded-md border border-hairline bg-surface/60 px-1.5 py-0.5 text-foreground">/</kbd>
              or
              <kbd className="rounded-md border border-hairline bg-surface/60 px-1.5 py-0.5 text-foreground">Ctrl K</kbd>
            </p>
          </Reveal>
        </header>

        {/* Console + prompts */}
        <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-12 lg:gap-12">
          <Reveal className="min-w-0 lg:col-span-7">
            <ConsolePreview />
          </Reveal>

          <div className="lg:col-span-5">
            <Reveal y={12}>
              <h3 className="label-mono flex items-center gap-3" id="kai-suggestions-title">
                <span aria-hidden className="h-px w-6 bg-hairline" />
                Try asking
              </h3>
            </Reveal>
            <RevealGroup as="ul" className="mt-4 border-t border-hairline" stagger={0.05}>
              {kaiCopy.suggested.map((question) => (
                <RevealItem as="li" key={question} className="border-b border-hairline">
                  <button
                    type="button"
                    onClick={() => ask(question)}
                    data-cursor="link"
                    className="group flex min-h-13 w-full items-center gap-3 py-3 text-left text-[0.98rem] text-ink-soft transition-colors hover:text-foreground"
                  >
                    <span aria-hidden className="font-mono text-xs text-signal/70 transition-colors group-hover:text-signal">
                      ›
                    </span>
                    <span className="flex-1 transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
                      {question}
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="size-4 shrink-0 opacity-40 transition-[opacity,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal group-hover:opacity-100"
                    />
                  </button>
                </RevealItem>
              ))}
            </RevealGroup>

            <Reveal className="mt-8">
              <button
                type="button"
                onClick={open}
                className="group inline-flex h-12 items-center gap-3 rounded-full bg-foreground pl-5 pr-1.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                <KaiMark className="size-4" />
                Open {kaiCopy.name}
                <span className="grid size-9 place-items-center rounded-full bg-background/10">
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5" />
                </span>
              </button>
              <p className="mt-4 max-w-md text-xs leading-relaxed text-muted-foreground">{kaiCopy.disclaimer}</p>
            </Reveal>
          </div>
        </div>

        {/* Ground rules */}
        <div className="mt-16 md:mt-24">
          <Reveal y={12}>
            <h3 className="label-mono flex items-center gap-3">
              <span aria-hidden className="h-px w-6 bg-hairline" />
              Ground rules
            </h3>
          </Reveal>
          <RevealGroup as="ul" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {GROUND_RULES.map(({ title, detail, icon: Icon }, i) => (
              <RevealItem
                as="li"
                key={title}
                className="mat-frost relative flex flex-col rounded-[1.25rem] p-5 md:p-6"
              >
                <span className="flex items-center justify-between">
                  <span aria-hidden className="grid size-10 place-items-center rounded-xl border border-signal/25 bg-signal/[0.07] text-signal">
                    <Icon className="size-[1.05rem]" />
                  </span>
                  <span aria-hidden className="font-mono text-[0.62rem] tracking-[0.16em] text-muted-foreground">
                    R{String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <p className="mt-5 text-base font-medium text-foreground">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{detail}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        {/* Pipeline */}
        <Reveal className="mt-10 md:mt-12">
          <figure className="mat-brushed relative overflow-hidden rounded-[1.75rem] p-5 sm:p-8 md:p-10">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-signal/60 to-transparent"
            />
            <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3 md:mb-12">
              <p className="label-mono">fig. 09 — how an answer is made</p>
              <p className="label-mono text-[0.62rem]">request → grounded response</p>
            </div>
            <Pipeline />
            <figcaption className="mt-10 border-t border-hairline pt-5 text-sm leading-relaxed text-muted-foreground md:mt-12">
              No model key configured, or the provider is down? Retrieval still runs locally and the reply is labelled{" "}
              <span className="whitespace-nowrap rounded-md border border-warning/30 bg-warning/10 px-1.5 py-0.5 font-mono text-[0.7rem] text-warning">
                Offline answer · not AI-generated
              </span>
              .
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Pipeline
 * -----------------------------------------------------------------------------------------------*/

/** Seconds for one packet to cross the whole chain; three packets ride it, evenly spaced. */
const TRAVEL = 6;
const PACKETS = 3;

/**
 * Six-step flow. Vertical on small screens, horizontal from `lg`. Glowing packets travel the rail
 * and each node flares as one passes; static with reduced motion and paused offscreen.
 */
function Pipeline() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px -10% 0px" });
  const reduce = useReducedMotion();
  const animate = inView && !reduce;
  const last = PIPELINE.length - 1;
  const spacing = TRAVEL / PACKETS;

  const packet = (axis: "x" | "y", i: number) => (
    <motion.span
      key={`${axis}-${i}`}
      className="absolute inset-0"
      initial={{ [axis]: "0%" }}
      animate={{ [axis]: ["0%", "100%"] }}
      transition={{ duration: TRAVEL, delay: i * spacing, repeat: Infinity, ease: "linear" }}
    >
      <span
        className={cn(
          "absolute size-2 rounded-full bg-signal shadow-[0_0_14px_3px_color-mix(in_oklab,var(--signal)_70%,transparent)]",
          axis === "x" ? "-left-1 top-1/2 -translate-y-1/2" : "-top-1 left-1/2 -translate-x-1/2",
        )}
      />
    </motion.span>
  );

  return (
    <div className="relative">
      {/* Rails: node centre to node centre */}
      <span
        aria-hidden
        className="absolute left-7 top-7 bottom-[4.25rem] w-px bg-linear-to-b from-hairline via-signal/40 to-signal/70 lg:hidden"
      >
        {animate ? Array.from({ length: PACKETS }, (_, i) => packet("y", i)) : null}
      </span>
      <span
        aria-hidden
        className="absolute left-[calc(100%/12)] right-[calc(100%/12)] top-7 hidden h-px bg-linear-to-r from-hairline via-signal/40 to-signal/70 lg:block"
      >
        {animate ? Array.from({ length: PACKETS }, (_, i) => packet("x", i)) : null}
      </span>

      <ol ref={ref} aria-label={`How ${kaiCopy.name} answers a question`} className="relative grid lg:grid-cols-6">
        {PIPELINE.map(({ label, sub, icon: Icon }, i) => {
          const isLast = i === last;
          const hit = (i / last) * TRAVEL;
          return (
            <li key={label} className="grid h-24 grid-cols-[3.5rem_1fr] gap-x-4 lg:flex lg:h-auto lg:flex-col lg:items-center lg:text-center">
              <span
                aria-hidden
                className={cn(
                  "relative z-10 grid size-14 place-items-center rounded-2xl border backdrop-blur-md",
                  isLast
                    ? "border-signal/60 bg-signal/15 text-signal shadow-[0_0_40px_-6px_color-mix(in_oklab,var(--signal)_60%,transparent)]"
                    : "border-hairline bg-background/80 text-ink-soft",
                )}
              >
                <Icon className="size-5" />
                {animate ? (
                  <motion.span
                    className="absolute -inset-px rounded-2xl border border-signal shadow-[0_0_18px_color-mix(in_oklab,var(--signal)_50%,transparent)]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{
                      duration: 0.7,
                      delay: Math.max(0, hit - 0.25),
                      repeat: Infinity,
                      repeatDelay: spacing - 0.7,
                      ease: "easeOut",
                    }}
                  />
                ) : null}
              </span>
              <div className="pt-1 lg:pt-5">
                <span aria-hidden className="font-mono text-[0.62rem] tracking-[0.16em] text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className={cn("mt-1 text-[0.95rem] font-medium leading-snug", isLast ? "text-signal" : "text-foreground")}>
                  {label}
                </p>
                <p className="mt-1 font-mono text-[0.68rem] leading-relaxed tracking-[0.04em] text-muted-foreground">{sub}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

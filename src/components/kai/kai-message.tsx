"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { AlertTriangle, ArrowUpRight, FileText, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { KaiMark } from "./kai-mark";
import { Markdown } from "./markdown";
import { classifyHref } from "./safe-href";
import { modeLabel, projectFromHref } from "./suggestions";
import type { KaiMessage, KaiMode, KaiProviderName, KaiSource } from "./types";

/** How an answer was produced. Fallback answers are always labelled as not AI-generated. */
export function ModeBadge({
  mode,
  provider,
  className,
}: {
  mode: KaiMode;
  provider?: KaiProviderName;
  className?: string;
}) {
  const fallback = mode === "fallback";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.65rem] leading-none tracking-[0.04em]",
        fallback ? "border-warning/35 bg-warning/10 text-warning" : "border-signal/30 bg-signal/10 text-signal",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
      {modeLabel(mode, provider)}
    </span>
  );
}

function SourceLink({ source, onNavigate }: { source: KaiSource; onNavigate?: () => void }) {
  const safe = classifyHref(source.href);
  if (!safe) return null;
  const project = safe.kind === "internal" ? projectFromHref(safe.href) : undefined;
  const className =
    "group/src inline-flex min-h-9 max-w-full items-center gap-2 rounded-xl border border-hairline bg-background/50 py-1 pl-2 pr-3 text-xs text-ink-soft shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] transition-colors hover:border-signal/45 hover:text-foreground";
  // Decorative extras are aria-hidden so the link's accessible name stays exactly the source title.
  const inner = (
    <>
      <span
        aria-hidden
        className="grid size-6 shrink-0 place-items-center rounded-lg border border-hairline bg-surface/70"
      >
        {project ? (
          <span className="size-1.5 rounded-full" style={{ backgroundColor: project.accent }} />
        ) : (
          <FileText className="size-3 text-signal/80" />
        )}
      </span>
      <span className="truncate">{source.title}</span>
      {project ? (
        <span aria-hidden className="hidden font-mono text-[0.55rem] tracking-[0.14em] text-muted-foreground uppercase sm:inline">
          Case study
        </span>
      ) : null}
    </>
  );
  if (safe.kind === "internal") {
    return (
      <Link href={safe.href} className={className} onClick={onNavigate}>
        {inner}
      </Link>
    );
  }
  return (
    <a
      href={safe.href}
      className={className}
      {...(safe.kind === "external" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {inner}
      {safe.kind === "external" ? (
        <>
          <ArrowUpRight aria-hidden className="size-3 shrink-0 opacity-60" />
          <span className="sr-only"> (opens in a new tab)</span>
        </>
      ) : null}
    </a>
  );
}

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-[1.05em] w-[0.45em] translate-y-[0.18em] rounded-[1px] bg-signal animate-pulse-soft"
    />
  );
}

/** Retrieval in progress: a small scanner sweeps a track (still with reduced motion). */
function Thinking() {
  const reduce = useReducedMotion();
  return (
    <p className="flex items-center gap-3 font-mono text-[0.7rem] tracking-[0.06em] text-muted-foreground">
      <span aria-hidden className="relative h-1 w-14 overflow-hidden rounded-full bg-foreground/10">
        <motion.span
          className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-linear-to-r from-transparent via-signal to-transparent"
          initial={{ x: reduce ? "50%" : "-100%" }}
          animate={reduce ? undefined : { x: ["-100%", "200%"] }}
          transition={{ duration: 1.3, ease: "easeInOut", repeat: Infinity }}
        />
      </span>
      Searching Kausik&rsquo;s portfolio
    </p>
  );
}

export interface KaiMessageItemProps {
  message: KaiMessage;
  onRetry: (id: string) => void;
  onNavigate?: () => void;
}

export function KaiMessageItem({ message, onRetry, onNavigate }: KaiMessageItemProps) {
  if (message.role === "user") {
    return (
      <li className="flex justify-end pl-10">
        <div className="mat-brushed max-w-full rounded-2xl rounded-br-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground">
          <span className="sr-only">You said: </span>
          {message.content}
        </div>
      </li>
    );
  }

  const streaming = message.status === "streaming";
  const thinking = streaming && !message.content;
  const error = message.status === "error" ? message.error : undefined;
  const sources = message.status === "done" ? (message.sources ?? []) : [];

  return (
    <li className="group/msg relative border-l border-signal/30 pr-2 pl-4" aria-busy={streaming || undefined}>
      {streaming ? (
        <span
          aria-hidden
          className="absolute top-0 -left-px h-full w-px bg-linear-to-b from-signal via-signal/40 to-transparent motion-safe:animate-pulse-soft"
        />
      ) : null}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-[0.16em] text-foreground uppercase">
          <KaiMark className="size-3.5 text-signal" />
          KAI
        </span>
        {message.mode && !thinking ? <ModeBadge mode={message.mode} provider={message.provider} /> : null}
      </div>

      <div className="text-[0.92rem] leading-relaxed text-ink-soft">
        <span className="sr-only">KAI said: </span>
        {thinking ? (
          <Thinking />
        ) : message.content ? (
          <Markdown content={message.content} trailing={streaming ? <Caret /> : null} onNavigate={onNavigate} />
        ) : null}
      </div>

      {message.stopped && message.status === "done" ? (
        <p className="mt-2 font-mono text-[0.65rem] tracking-[0.08em] text-muted-foreground">Stopped · partial answer</p>
      ) : null}

      {error ? (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 text-sm",
            error.kind === "rate-limit"
              ? "border-warning/35 bg-warning/8 text-foreground"
              : "border-destructive/35 bg-destructive/8 text-foreground",
          )}
        >
          <AlertTriangle
            aria-hidden
            className={cn("size-4 shrink-0", error.kind === "rate-limit" ? "text-warning" : "text-destructive")}
          />
          <span className="min-w-0 flex-1">{error.message}</span>
          <button
            type="button"
            onClick={() => onRetry(message.id)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline px-3 text-xs font-medium text-foreground transition-colors hover:border-signal/50 hover:bg-signal/5"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Retry
          </button>
        </div>
      ) : null}

      {sources.length > 0 ? (
        <div className="mt-3.5">
          <p className="mb-1.5 font-mono text-[0.6rem] tracking-[0.18em] text-muted-foreground uppercase">Sources</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Sources for this answer">
            {sources.map((source) => (
              <li key={source.href} className="max-w-full">
                <SourceLink source={source} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

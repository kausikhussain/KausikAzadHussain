"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { motion, type Transition } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowUp, ArrowUpRight, RotateCcw, Square, X } from "lucide-react";
import Link from "next/link";
import { featuredProjects, kaiCopy } from "@/content";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { useKaiConversation } from "./kai-context";
import { KaiMark } from "./kai-mark";
import { KaiMessageItem, ModeBadge } from "./kai-message";
import { markdownToPlainText } from "./markdown";
import { followUpSuggestions, starterSuggestions } from "./suggestions";
import { KAI_LIMITS } from "./types";

export const KAI_PANEL_ID = "kai-panel";
export const KAI_INPUT_ID = "kai-input";

/** Show the character counter once the draft gets close to the server limit. */
const COUNTER_THRESHOLD = KAI_LIMITS.user - 200;
/** Distance from the bottom (px) within which streaming keeps the list pinned. */
const STICK_THRESHOLD = 72;

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const iconButton =
  "grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-35";

const chipClass =
  "group/chip inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline bg-background/30 px-3.5 py-2 text-left text-[0.82rem] leading-snug text-ink-soft transition-colors hover:border-signal/45 hover:bg-signal/[0.06] hover:text-foreground";

function SuggestionChips({
  title,
  items,
  onPick,
  id,
}: {
  title: string;
  items: string[];
  onPick: (q: string) => void;
  id: string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p id={id} className="mb-2.5 font-mono text-[0.6rem] tracking-[0.18em] text-muted-foreground uppercase">
        {title}
      </p>
      <ul aria-labelledby={id} className="flex flex-wrap gap-2">
        {items.map((q) => (
          <li key={q} className="max-w-full">
            <button type="button" className={chipClass} onClick={() => onPick(q)}>
              <span>{q}</span>
              <ArrowUpRight
                aria-hidden
                className="size-3.5 shrink-0 opacity-45 transition-[opacity,transform] duration-300 group-hover/chip:-translate-y-px group-hover/chip:translate-x-px group-hover/chip:opacity-100"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface KaiPanelProps {
  /** ≥ 640px: floating panel. Below: full-screen sheet. */
  desktop: boolean;
  onClose: () => void;
}

/**
 * The KAI chat dialog. Mounted only while open (inside `AnimatePresence` in `KaiRoot`).
 * Modal semantics: focus moves to the input, Tab is trapped, Escape closes; on mobile
 * the page behind is scroll-locked.
 */
export function KaiPanel({ desktop, onClose }: KaiPanelProps) {
  const { messages, scope, isStreaming, send, stop, clear, retry, setScope } = useKaiConversation();
  const reduce = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const [draft, setDraft] = useState("");

  // Focus the input when the panel opens.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Mobile sheet covers the page: lock the body scroll behind it.
  useEffect(() => {
    if (desktop) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [desktop]);

  // Keep the newest content in view while streaming, unless the visitor scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    // The empty state reads from the top (greeting first); only a conversation pins to the bottom.
    if (el && stickRef.current && messages.length > 0) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Auto-grow the textarea (up to ~6 lines, then it scrolls).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  // When an answer finishes, the Stop button disappears; don't strand keyboard focus on <body>.
  useEffect(() => {
    if (!isStreaming && document.activeElement === document.body) inputRef.current?.focus({ preventScroll: true });
  }, [isStreaming]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
  };

  const ask = (text: string) => {
    if (isStreaming) return;
    const question = text.trim();
    if (!question) return;
    stickRef.current = true;
    send(question);
    setDraft("");
    inputRef.current?.focus({ preventScroll: true });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(draft);
    }
  };

  const onDialogKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !root.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !root.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };

  const onStop = () => {
    stop();
    inputRef.current?.focus({ preventScroll: true });
  };

  const onClear = () => {
    clear();
    setDraft("");
    stickRef.current = true;
    inputRef.current?.focus({ preventScroll: true });
  };

  // Following an internal link on mobile should reveal the page, not leave the sheet on top.
  const onNavigate = desktop ? undefined : onClose;

  const latestAnswer = [...messages].reverse().find((m) => m.role === "assistant" && m.mode);
  const last = messages[messages.length - 1];
  const showFollowUps = !isStreaming && last?.role === "assistant" && last.status === "done";
  const followUps = showFollowUps ? followUpSuggestions(messages, scope) : [];
  const starters = starterSuggestions(scope);

  // Polite announcement once per completed answer (never per token).
  const announcement =
    last?.role === "assistant"
      ? last.status === "done" && last.content
        ? `KAI replied: ${markdownToPlainText(last.content)}`
        : last.status === "error" && last.error
          ? `KAI: ${last.error.message}`
          : ""
      : "";

  const nearLimit = draft.length >= COUNTER_THRESHOLD;

  const transition: Transition = reduce
    ? { duration: 0.15 }
    : desktop
      ? { type: "spring", stiffness: 300, damping: 32, mass: 0.9 }
      : { duration: 0.55, ease: EASE_OUT_EXPO };
  // Desktop: the panel unfolds out of the launcher corner (clip + lift); mobile: a sheet rises.
  const motionProps = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : desktop
      ? {
          initial: { opacity: 0, y: 18, scale: 0.96, clipPath: "inset(78% 0% 0% 62% round 28px)" },
          animate: { opacity: 1, y: 0, scale: 1, clipPath: "inset(0% 0% 0% 0% round 26px)" },
          exit: {
            opacity: 0,
            y: 12,
            scale: 0.97,
            clipPath: "inset(70% 0% 0% 55% round 28px)",
            transition: { duration: 0.28, ease: EASE_OUT_EXPO },
          },
        }
      : {
          initial: { y: "100%" },
          animate: { y: 0 },
          exit: { y: "100%", transition: { duration: 0.35, ease: EASE_OUT_EXPO } },
        };

  return (
    <motion.div
      ref={dialogRef}
      id={KAI_PANEL_ID}
      role="dialog"
      aria-modal="true"
      aria-labelledby="kai-title kai-subtitle"
      onKeyDown={onDialogKeyDown}
      {...motionProps}
      transition={transition}
      style={{ transformOrigin: "bottom right" }}
      className={cn(
        "no-print fixed z-[70] flex flex-col overflow-hidden text-foreground",
        desktop
          ? "bottom-[5.75rem] right-6 h-[min(700px,82vh,calc(100dvh-7.5rem))] w-[440px] rounded-[1.6rem] border border-hairline bg-background/80 shadow-[0_50px_120px_-30px_rgb(0_0_0/0.75),0_0_0_1px_color-mix(in_oklab,var(--foreground)_4%,transparent)] backdrop-blur-2xl backdrop-saturate-150"
          : "inset-0 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl",
      )}
    >
      {/* Frosted body light + grain-free scanlines: the only accent wash in the panel. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_50%_at_100%_100%,color-mix(in_oklab,var(--signal)_9%,transparent),transparent_60%)]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 [background-image:repeating-linear-gradient(to_bottom,color-mix(in_oklab,var(--foreground)_3%,transparent)_0_1px,transparent_1px_4px)]"
      />

      {/* Header: brushed metal */}
      <header className="mat-brushed relative flex items-start gap-3 rounded-none border-0 border-b border-hairline px-4 pt-4 pb-3.5 sm:px-5">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-signal/60 to-transparent"
        />
        <span
          aria-hidden
          className="relative mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl border border-signal/35 bg-background/60 text-signal shadow-[0_0_28px_-6px_color-mix(in_oklab,var(--signal)_70%,transparent)]"
        >
          <KaiMark className="size-[1.2rem]" />
          {isStreaming ? (
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-[var(--charcoal)] bg-signal motion-safe:animate-pulse-soft" />
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 id="kai-title" className="display-grotesk text-[1.45rem] leading-none tracking-[-0.02em] text-metal">
              {kaiCopy.name}
            </h2>
            <p id="kai-subtitle" className="label-mono text-[0.6rem]">
              {kaiCopy.longName}
            </p>
            {isStreaming ? (
              <span aria-hidden className="ml-auto flex h-3 items-end gap-[2px]">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="w-[2px] rounded-full bg-signal motion-safe:animate-pulse-soft"
                    style={{ height: `${40 + ((i * 37) % 60)}%`, animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            ) : null}
          </div>
          <div className="mt-2 min-h-[1.375rem]">
            {latestAnswer?.mode ? (
              <ModeBadge mode={latestAnswer.mode} provider={latestAnswer.provider} />
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] tracking-[0.06em] text-muted-foreground">
                <span aria-hidden className="size-1.5 rounded-full bg-success" />
                Grounded in portfolio content
              </span>
            )}
          </div>
        </div>
        <div className="-mr-1.5 flex shrink-0 items-center">
          <button
            type="button"
            onClick={onClear}
            disabled={messages.length === 0}
            aria-label="Clear conversation"
            title="Clear conversation"
            className={iconButton}
          >
            <RotateCcw aria-hidden className="size-4" />
          </button>
          <button type="button" onClick={onClose} aria-label="Close KAI" title="Close (Esc)" className={iconButton}>
            <X aria-hidden className="size-[1.15rem]" />
          </button>
        </div>
      </header>

      {/* Project scope */}
      {starters.project ? (
        <div className="relative flex items-center gap-2 border-b border-hairline px-4 py-2 sm:px-5">
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: starters.project.accent }}
          />
          <p className="min-w-0 flex-1 truncate text-xs text-ink-soft">
            <span className="font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">Focus · </span>
            {starters.project.title}
          </p>
          <button
            type="button"
            onClick={() => setScope(null)}
            className="-mr-1.5 inline-flex min-h-8 items-center rounded-full px-2.5 font-mono text-[0.62rem] tracking-[0.08em] text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            Ask about everything
          </button>
        </div>
      ) : null}

      {/* Conversation */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        data-lenis-prevent
        className="relative flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5 [scrollbar-width:thin]"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-7">
            <div className="relative border-l border-signal/40 pl-4">
              <p aria-hidden className="mb-2 font-mono text-[0.6rem] tracking-[0.18em] text-signal uppercase">
                kai › ready
              </p>
              <p className="text-[0.98rem] leading-relaxed text-foreground/90">{kaiCopy.greeting}</p>
            </div>
            {starters.project ? (
              <SuggestionChips
                id="kai-project-suggestions"
                title={`About ${starters.project.title}`}
                items={starters.projectPrompts}
                onPick={ask}
              />
            ) : null}
            <SuggestionChips
              id="kai-suggestions"
              title={starters.project ? "Or ask about" : "Try asking"}
              items={starters.general}
              onPick={ask}
            />
            <nav aria-labelledby="kai-case-studies">
              <p id="kai-case-studies" className="mb-2.5 font-mono text-[0.6rem] tracking-[0.18em] text-muted-foreground uppercase">
                Or open a case study
              </p>
              <ul className="grid grid-cols-2 gap-1.5">
                {featuredProjects.map((project) => (
                  <li key={project.slug} className="min-w-0">
                    <Link
                      href={`/projects/${project.slug}`}
                      onClick={onNavigate}
                      className="group/proj flex min-h-10 items-center gap-2 rounded-xl border border-hairline bg-background/30 px-3 py-2 text-[0.8rem] text-ink-soft transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: project.accent }} />
                      <span className="truncate">{project.title}</span>
                      <ArrowUpRight
                        aria-hidden
                        className="ml-auto size-3 shrink-0 opacity-40 transition-opacity group-hover/proj:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : (
          <>
            <ol aria-label="Conversation with KAI" className="flex flex-col gap-6">
              {messages.map((m) => (
                <KaiMessageItem key={m.id} message={m} onRetry={retry} onNavigate={onNavigate} />
              ))}
            </ol>
            {followUps.length > 0 ? (
              <div className="mt-7 border-t border-hairline pt-5">
                <SuggestionChips id="kai-followups" title="Ask next" items={followUps} onPick={ask} />
              </div>
            ) : null}
          </>
        )}
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Composer */}
      <form onSubmit={onSubmit} className="relative border-t border-hairline bg-surface/40 px-3 pt-3 pb-3 sm:px-4">
        <div
          className={cn(
            "flex items-end gap-2 rounded-2xl border border-hairline bg-background/70 p-1.5 pl-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] transition-[border-color,box-shadow]",
            "focus-within:border-signal/55 focus-within:ring-2 focus-within:ring-signal/15 focus-within:shadow-[0_0_30px_-10px_color-mix(in_oklab,var(--signal)_60%,transparent)]",
          )}
        >
          <label htmlFor={KAI_INPUT_ID} className="sr-only">
            Ask KAI a question
          </label>
          <textarea
            ref={inputRef}
            id={KAI_INPUT_ID}
            rows={1}
            value={draft}
            maxLength={KAI_LIMITS.user}
            readOnly={isStreaming}
            aria-disabled={isStreaming || undefined}
            aria-describedby={nearLimit ? "kai-input-hint kai-counter" : "kai-input-hint"}
            placeholder={isStreaming ? "KAI is answering…" : "Ask about projects, research, skills…"}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onInputKeyDown}
            className={cn(
              "max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2 text-[0.95rem] leading-6 text-foreground outline-none placeholder:text-muted-foreground/80 focus-visible:outline-none",
              isStreaming && "opacity-60",
            )}
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop answering"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-hairline text-foreground transition-colors hover:border-signal/50 hover:text-signal"
            >
              <Square aria-hidden className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background transition-[opacity,transform] hover:opacity-90 active:scale-95 disabled:opacity-30"
            >
              <ArrowUp aria-hidden className="size-4" />
            </button>
          )}
        </div>
        <div className="mt-2 flex items-start justify-between gap-3 px-1">
          <p className="font-mono text-[0.6rem] leading-relaxed tracking-[0.02em] text-muted-foreground">
            <span id="kai-input-hint" className={desktop ? undefined : "sr-only"}>
              Enter to send · Shift + Enter for a new line.{" "}
            </span>
            {kaiCopy.disclaimer}
          </p>
          {nearLimit ? (
            <p
              id="kai-counter"
              className={cn(
                "shrink-0 font-mono text-[0.62rem] tabular-nums",
                draft.length >= KAI_LIMITS.user ? "text-warning" : "text-muted-foreground",
              )}
            >
              {draft.length} / {KAI_LIMITS.user}
            </p>
          ) : null}
        </div>
      </form>
    </motion.div>
  );
}

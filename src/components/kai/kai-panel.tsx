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
import { kaiCopy } from "@/content";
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
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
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
      ? { type: "spring", stiffness: 420, damping: 34, mass: 0.9 }
      : { duration: 0.5, ease: EASE_OUT_EXPO };
  const motionProps = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : desktop
      ? {
          initial: { opacity: 0, scale: 0.94, y: 14 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.97, y: 10, transition: { duration: 0.2, ease: EASE_OUT_EXPO } },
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
          ? "glass bottom-[5.75rem] right-6 h-[min(680px,80vh,calc(100dvh-7.5rem))] w-[420px] rounded-2xl bg-background/85 shadow-2xl shadow-black/35"
          : "inset-0 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl",
      )}
    >
      {/* Identity wash + signal hairline: the only accent glow in the panel. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_55%_at_100%_0%,color-mix(in_oklab,var(--signal)_11%,transparent),transparent_62%)]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-signal/70 to-transparent"
      />

      {/* Header */}
      <header className="relative flex items-start gap-3 border-b border-hairline px-4 pt-4 pb-3.5 sm:px-5">
        <span
          aria-hidden
          className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full border border-signal/30 bg-signal/[0.07] text-signal"
        >
          <KaiMark className="size-[1.15rem]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 id="kai-title" className="display text-[1.85rem] leading-none text-foreground">
              {kaiCopy.name}
            </h2>
            <p id="kai-subtitle" className="label-mono text-[0.6rem]">
              {kaiCopy.longName}
            </p>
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
        className="relative flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5 [scrollbar-width:thin]"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-7">
            <p className="text-[0.98rem] leading-relaxed text-foreground/90">{kaiCopy.greeting}</p>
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
      <form onSubmit={onSubmit} className="relative border-t border-hairline px-3 pt-3 pb-3 sm:px-4">
        <div
          className={cn(
            "flex items-end gap-2 rounded-2xl border border-hairline bg-surface/70 p-1.5 pl-4 transition-[border-color,box-shadow]",
            "focus-within:border-signal/55 focus-within:ring-2 focus-within:ring-signal/15",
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

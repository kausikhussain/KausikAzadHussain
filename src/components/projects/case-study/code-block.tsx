"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { CodeSnippet } from "@/content";
import { cn } from "@/lib/utils";
import { tokenize, type TokenType } from "./highlight";

const TOKEN_CLASS: Record<TokenType, string | undefined> = {
  plain: undefined,
  comment: "text-muted-foreground italic",
  string: "text-[var(--accent-ink)]",
  keyword: "text-signal",
  number: "text-planned",
};

/**
 * Styled code excerpt: title, source path (in the original repo), language label as given,
 * copy button with an aria-live confirmation, and a horizontally scrollable body that is
 * keyboard-focusable.
 */
export function CodeBlock({ snippet }: { snippet: CodeSnippet }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokens = tokenize(snippet.code, snippet.language);
  const lines = snippet.code.split("\n").length;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions / insecure context): leave the text selectable.
    }
  };

  return (
    <figure className="overflow-hidden rounded-2xl border border-hairline bg-surface/70">
      <figcaption className="flex items-start justify-between gap-4 border-b border-hairline px-4 py-3 md:px-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{snippet.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.68rem] text-muted-foreground">
            <span className="rounded border border-hairline px-1.5 py-px uppercase tracking-[0.12em] text-ink-soft">
              {snippet.language}
            </span>
            <span className="sr-only">Adapted from </span>
            <span className="break-all">{snippet.source}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-hairline px-3 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          {copied ? <Check aria-hidden className="size-3.5 text-success" /> : <Copy aria-hidden className="size-3.5" />}
          <span>{copied ? "Copied" : "Copy"}</span>
          <span className="sr-only"> code: {snippet.title}</span>
        </button>
        <span aria-live="polite" className="sr-only">
          {copied ? "Code copied to clipboard" : ""}
        </span>
      </figcaption>
      <div className="relative flex">
        {/* Line numbers (decorative) */}
        <pre
          aria-hidden
          className="select-none border-r border-hairline px-3 py-4 text-right font-mono text-[0.78rem] leading-[1.7] text-muted-foreground/50"
        >
          {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
        </pre>
        <pre
          tabIndex={0}
          aria-label={`${snippet.title} (${snippet.language})`}
          className={cn(
            "min-w-0 flex-1 overflow-x-auto px-4 py-4 font-mono text-[0.78rem] leading-[1.7] text-foreground/90 md:px-5",
            "focus-visible:outline-offset-[-2px]",
          )}
        >
          <code>
            {tokens.map((t, i) =>
              TOKEN_CLASS[t.type] ? (
                <span key={i} className={TOKEN_CLASS[t.type]}>
                  {t.text}
                </span>
              ) : (
                t.text
              ),
            )}
          </code>
        </pre>
      </div>
    </figure>
  );
}

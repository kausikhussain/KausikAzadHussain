"use client";

import { ArrowUpRight } from "lucide-react";
import { useKai } from "@/components/kai/kai-context";

/**
 * The project's suggested KAI questions as one-tap chips. Each opens KAI scoped to this
 * case study (`projectSlug`), so retrieval favours this project's content.
 */
export function KaiPrompts({ prompts, projectSlug }: { prompts: string[]; projectSlug: string }) {
  const { ask } = useKai();
  if (prompts.length === 0) return null;
  return (
    <ul aria-label="Suggested questions for KAI" className="flex flex-wrap gap-2">
      {prompts.map((q) => (
        <li key={q}>
          <button
            type="button"
            onClick={() => ask(q, { projectSlug })}
            className="group inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline px-4 py-2 text-left text-sm text-ink-soft transition-colors duration-300 hover:border-[var(--accent-ink)] hover:text-foreground"
          >
            {q}
            <ArrowUpRight
              aria-hidden
              className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

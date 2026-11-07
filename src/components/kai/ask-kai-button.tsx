"use client";

import { getProject } from "@/content";
import { cn } from "@/lib/utils";
import { useKai } from "./kai-context";
import { KaiMark } from "./kai-mark";

export interface AskKaiButtonProps {
  projectSlug: string;
  projectTitle: string;
  className?: string;
}

/**
 * Opens KAI scoped to one project and asks that project's first suggested question
 * (falls back to "Explain <title>"). Sized to sit beside the site's h-11 pill CTAs.
 */
export function AskKaiButton({ projectSlug, projectTitle, className }: AskKaiButtonProps) {
  const { ask } = useKai();
  const question = getProject(projectSlug)?.kaiPrompts[0] ?? `Explain ${projectTitle}`;

  return (
    <button
      type="button"
      onClick={() => ask(question, { projectSlug })}
      className={cn(
        "group/kai inline-flex h-11 items-center gap-2.5 rounded-full border border-hairline px-5 text-sm font-medium text-foreground transition-colors duration-300 hover:border-signal/50 hover:bg-signal/[0.06]",
        className,
      )}
    >
      <KaiMark className="size-4 text-signal transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/kai:rotate-45" />
      Ask KAI about this project
      <span className="sr-only">: {projectTitle}</span>
    </button>
  );
}

import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** One entry of the case-study narrative; shared by the page and the table of contents. */
export interface CaseSectionMeta {
  id: string;
  /** Short label for the table of contents. */
  label: string;
}

/**
 * Case-study section shell: hairline rule with an accent tick, mono index ("06 / Architecture"),
 * display heading, then content. Server component; motion lives in the `Reveal` islands.
 */
export function CaseSection({
  id,
  index,
  eyebrow,
  title,
  lead,
  children,
  className,
}: {
  id: string;
  index: number;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-case-section
      className={cn("relative scroll-mt-36 border-t lg:scroll-mt-28 border-hairline pt-10 pb-16 md:pt-14 md:pb-24", className)}
    >
      {/* Accent tick on the section rule. */}
      <span aria-hidden className="absolute -top-px left-0 h-px w-12 bg-[var(--accent-ink)]" />
      <Reveal y={14}>
        <p className="label-mono flex items-center gap-3">
          <span className="text-[var(--accent-ink)]">{String(index).padStart(2, "0")}</span>
          <span aria-hidden className="h-px w-6 bg-hairline" />
          <span>{eyebrow}</span>
        </p>
        <h2 id={headingId} className="display mt-4 max-w-3xl text-[clamp(2rem,4.4vw,3.4rem)] text-foreground">
          {title}
        </h2>
        {lead ? <div className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{lead}</div> : null}
      </Reveal>
      <div className="mt-10 md:mt-12">{children}</div>
    </section>
  );
}

import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import type { Edition } from "./edition";

/** One entry of the case-study narrative; shared by the page and the table of contents. */
export interface CaseSectionMeta {
  id: string;
  /** Short label for the table of contents. */
  label: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Case-study chapter shell. Same semantics in every edition (a labelled `<section>` with an
 * `h2`, `data-case-section` for the TOC), but each edition has its own header language:
 *
 *  - product:  a giant outlined chapter numeral behind a serif display title.
 *  - systems:  an instrument header: bracketed index, LED, tick scale and grotesk title.
 *  - research: a paper heading: "§ n" with a serif title over a double rule.
 */
export function CaseSection({
  id,
  index,
  eyebrow,
  title,
  lead,
  children,
  className,
  variant = "product",
  bare = false,
}: {
  id: string;
  index: number;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  className?: string;
  variant?: Edition;
  /** Drop the top rule and default padding (for chapters that compose their own frame). */
  bare?: boolean;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-case-section
      data-edition={variant}
      className={cn(
        "relative scroll-mt-36 lg:scroll-mt-32",
        !bare && "pt-12 pb-16 md:pt-16 md:pb-24",
        !bare && variant === "product" && "border-t border-hairline",
        className,
      )}
    >
      {variant === "product" ? <ProductHeader index={index} eyebrow={eyebrow} title={title} lead={lead} headingId={headingId} /> : null}
      {variant === "systems" ? <SystemsHeader index={index} eyebrow={eyebrow} title={title} lead={lead} headingId={headingId} /> : null}
      {variant === "research" ? <ResearchHeader index={index} eyebrow={eyebrow} title={title} lead={lead} headingId={headingId} /> : null}
      <div className="mt-10 md:mt-12">{children}</div>
    </section>
  );
}

interface HeaderProps {
  index: number;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  headingId: string;
}

function ProductHeader({ index, eyebrow, title, lead, headingId }: HeaderProps) {
  return (
    <Reveal y={14} className="relative">
      <span
        aria-hidden
        className="display-grotesk text-outline pointer-events-none absolute -top-8 right-0 select-none text-[clamp(4.5rem,9vw,8rem)] leading-none opacity-30 md:-top-14"
      >
        {pad(index)}
      </span>
      <span aria-hidden className="absolute -top-px left-0 h-px w-14 bg-[var(--accent-ink)]" />
      <p className="label-mono relative flex items-center gap-3">
        <span className="text-[var(--accent-ink)]">{pad(index)}</span>
        <span aria-hidden className="h-px w-6 bg-hairline" />
        <span>{eyebrow}</span>
      </p>
      <h2 id={headingId} className="display relative mt-4 max-w-[min(48rem,78%)] text-[clamp(2.1rem,4.4vw,3.6rem)] text-foreground max-sm:max-w-none">
        {title}
      </h2>
      {lead ? <div className="relative mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{lead}</div> : null}
    </Reveal>
  );
}

function SystemsHeader({ index, eyebrow, title, lead, headingId }: HeaderProps) {
  return (
    <Reveal y={14} className="relative">
      {/* Instrument scale: a hairline with ticks. */}
      <div aria-hidden className="relative mb-7 h-3">
        <span className="absolute inset-x-0 top-0 h-px bg-hairline" />
        <span
          className="absolute inset-x-0 top-0 h-2 opacity-70"
          style={{
            backgroundImage: "repeating-linear-gradient(90deg, var(--hairline) 0 1px, transparent 1px 24px)",
          }}
        />
        <span className="absolute left-0 top-0 h-3 w-px bg-[var(--accent-ink)]" />
        <span className="absolute left-0 top-0 h-px w-24 bg-[var(--accent-ink)] shadow-[0_0_12px_var(--project-accent)]" />
      </div>
      <p className="flex items-center gap-3 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
        <span aria-hidden className="size-1.5 rounded-full bg-[var(--project-accent)] shadow-[0_0_10px_var(--project-accent)]" />
        <span className="text-[var(--accent-ink)]">[{pad(index)}]</span>
        <span>{eyebrow}</span>
      </p>
      <h2
        id={headingId}
        className="display-grotesk mt-4 max-w-4xl text-[clamp(1.7rem,3.4vw,2.9rem)] leading-[0.95] text-foreground"
      >
        {title}
      </h2>
      {lead ? <div className="mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground md:text-lg">{lead}</div> : null}
    </Reveal>
  );
}

function ResearchHeader({ index, eyebrow, title, lead, headingId }: HeaderProps) {
  return (
    <Reveal y={14} className="relative">
      <div aria-hidden className="mb-8 space-y-[3px]">
        <span className="block h-px bg-foreground/25" />
        <span className="block h-px bg-hairline" />
      </div>
      <p className="flex items-baseline gap-4">
        <span className="display text-[1.6rem] italic text-[var(--accent-ink)]">§{index}</span>
        <span className="font-mono text-[0.66rem] uppercase tracking-[0.24em] text-muted-foreground">{eyebrow}</span>
      </p>
      <h2 id={headingId} className="display mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.02] text-foreground">
        {title}
      </h2>
      {lead ? <div className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft md:text-[1.06rem]">{lead}</div> : null}
    </Reveal>
  );
}

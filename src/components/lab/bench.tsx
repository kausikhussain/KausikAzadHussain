import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Facts about the source project, pulled from `@/content` by the Lab section. */
export interface BenchSource {
  slug: string;
  title: string;
  /** A short excerpt from the project's own content that this bench simplifies. */
  excerpt?: { label: string; text: string; mono?: boolean };
}

/**
 * The frame every experiment sits in: a mono header strip (EXP code, method,
 * run state), a title and one-paragraph explanation linking to the source
 * case study, the instrument itself, and an honest footnote.
 *
 * `layout="split"` puts the explanation in a left column on large screens
 * (editorial variant for a wide bench); `stack` keeps it above the instrument.
 */
export function Bench({
  id,
  code,
  kicker,
  title,
  description,
  source,
  footnote,
  status,
  layout = "stack",
  aside,
  className,
  children,
}: {
  id: string;
  code: string;
  kicker: string;
  title: string;
  description: ReactNode;
  source: BenchSource;
  footnote: ReactNode;
  status?: ReactNode;
  layout?: "stack" | "split";
  /** Extra content under the explanation (split layout only shows it in the left column). */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const titleId = `${id}-title`;
  const split = layout === "split";
  return (
    <article
      id={id}
      aria-labelledby={titleId}
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hairline bg-surface/55",
        className,
      )}
    >
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-hairline px-4 py-2.5 sm:px-6">
        <p className="label-mono flex items-center gap-3 text-[0.64rem]">
          <span className="text-signal">{code}</span>
          <span aria-hidden className="h-px w-6 bg-hairline" />
          <span>{kicker}</span>
        </p>
        {status}
      </header>

      <div className={cn("flex min-w-0 flex-1 flex-col", split && "lg:grid lg:grid-cols-12")}>
        <div
          className={cn(
            "min-w-0 px-4 pt-6 sm:px-6 sm:pt-7",
            split && "lg:col-span-4 lg:border-r lg:border-hairline lg:pb-7",
          )}
        >
          <h3 id={titleId} className="display text-[clamp(1.9rem,3.2vw,2.6rem)] leading-[1] text-foreground">
            {title}
          </h3>
          <p className="mt-4 max-w-prose text-[0.95rem] leading-relaxed text-ink-soft">
            {description}{" "}
            <Link
              href={`/projects/${source.slug}`}
              className="group/src inline-flex items-baseline gap-0.5 font-medium text-foreground underline decoration-signal/60 decoration-1 underline-offset-4 transition-colors hover:decoration-signal"
            >
              From {source.title}
              <ArrowUpRight
                aria-hidden
                className="size-3.5 translate-y-0.5 self-center transition-transform duration-300 group-hover/src:-translate-y-0 group-hover/src:translate-x-0.5"
              />
            </Link>
          </p>
          {source.excerpt ? (
            <figure className="mt-5 border-l border-signal/40 pl-3.5">
              <figcaption className="label-mono text-[0.6rem]">{source.excerpt.label}</figcaption>
              <blockquote
                className={cn(
                  "mt-1.5 text-[0.78rem] leading-relaxed text-muted-foreground",
                  source.excerpt.mono && "whitespace-pre-wrap font-mono text-[0.72rem]",
                )}
              >
                {source.excerpt.text}
              </blockquote>
            </figure>
          ) : null}
          {aside}
        </div>

        <div className={cn("flex min-w-0 flex-1 flex-col px-4 pb-6 pt-6 sm:px-6", split && "lg:col-span-8 lg:pt-7")}>
          {children}
        </div>
      </div>

      <footer className="border-t border-hairline px-4 py-3 font-mono text-[0.66rem] leading-relaxed text-muted-foreground sm:px-6">
        {footnote}
      </footer>
    </article>
  );
}

/** Registration-mark corners for an instrument figure (decorative). */
export function FrameCorners({ className }: { className?: string }) {
  const corner = "absolute size-2.5 border-foreground/35";
  return (
    <span aria-hidden className={cn("pointer-events-none absolute -inset-px z-10", className)}>
      <span className={cn(corner, "left-0 top-0 border-l border-t")} />
      <span className={cn(corner, "right-0 top-0 border-r border-t")} />
      <span className={cn(corner, "bottom-0 left-0 border-b border-l")} />
      <span className={cn(corner, "bottom-0 right-0 border-b border-r")} />
    </span>
  );
}

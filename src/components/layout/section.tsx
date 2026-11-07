import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal, RevealText } from "@/components/motion/reveal";

/**
 * Standard section shell: anchor id, monospaced index label ("03 / Projects"),
 * editorial display title and optional intro. Server component; motion parts are client islands.
 */
export function Section({
  id,
  index,
  eyebrow,
  title,
  intro,
  children,
  className,
  headerClassName,
  labelledBy,
}: {
  id: string;
  /** Two-digit section index, e.g. "03". */
  index?: string;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  labelledBy?: string;
}) {
  const headingId = labelledBy ?? `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className={cn("relative scroll-mt-20 py-24 md:py-36", className)}>
      <div className="container-x">
        <header className={cn("mb-12 max-w-3xl md:mb-20", headerClassName)}>
          <Reveal y={12}>
            <p className="label-mono flex items-center gap-3">
              {index ? <span className="text-signal">{index}</span> : null}
              <span aria-hidden className="h-px w-8 bg-hairline" />
              <span>{eyebrow}</span>
            </p>
          </Reveal>
          <RevealText
            as="h2"
            id={headingId}
            text={title}
            className="display mt-5 block text-[clamp(2.4rem,6vw,4.75rem)] text-foreground"
          />
          {intro ? (
            <Reveal delay={0.15}>
              <div className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{intro}</div>
            </Reveal>
          ) : null}
        </header>
        {children}
      </div>
    </section>
  );
}

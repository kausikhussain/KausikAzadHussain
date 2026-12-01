import type { ResearchDetail } from "@/content";
import { cn } from "@/lib/utils";

/**
 * Monospace stack first (multi-line expressions rely on column alignment), then fonts that
 * carry the maths glyphs Geist Mono lacks (‖ ⊙ Σ ε₀ and combining tilde / hat / bar), so the
 * browser falls back per glyph instead of drawing tofu.
 */
const MATH_STACK =
  'var(--font-geist-mono), "JetBrains Mono", "SF Mono", Menlo, "Cascadia Mono", Consolas, "DejaVu Sans Mono", "Noto Sans Mono", "STIX Two Math", "Cambria Math", "Noto Sans Math", "Segoe UI Symbol", ui-monospace, monospace';

/**
 * Plain-text equations as numbered technical figures. Each expression keeps its line breaks and
 * spacing (`white-space: pre`) and scrolls horizontally inside its own frame on small screens.
 *
 * - `panel` (default): one hairline card listing every equation.
 * - `paper`: typeset like a manuscript: each equation in its own figure frame with the equation
 *   number set flush right, the name in small caps and the explanation as a caption.
 */
export function EquationFigure({
  equations,
  figureLabel = "Key equations",
  variant = "panel",
}: {
  equations: ResearchDetail["equations"];
  figureLabel?: string;
  variant?: "panel" | "paper";
}) {
  if (variant === "paper") {
    return (
      <figure>
        <figcaption className="mb-6 flex items-baseline justify-between gap-4 border-b border-foreground/20 pb-2">
          <span className="font-mono text-[0.66rem] uppercase tracking-[0.22em] text-foreground">{figureLabel}</span>
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">Plain-text notation</span>
        </figcaption>
        <ol className="grid gap-6 xl:grid-cols-2">
          {equations.map((eq, i) => (
            <li key={eq.label} className="min-w-0">
              <p className="text-[0.8rem] uppercase tracking-[0.12em] text-foreground [font-variant:small-caps]">{eq.label}</p>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-foreground/25 py-1">
                <pre
                  tabIndex={0}
                  aria-label={`Equation ${i + 1}: ${eq.label}`}
                  className="overflow-x-auto px-1 py-3 text-[0.84rem] leading-[1.75] text-foreground [font-variant-ligatures:none] [tab-size:2]"
                  style={{ fontFamily: MATH_STACK, whiteSpace: "pre" }}
                >
                  {eq.expression}
                </pre>
                <span aria-hidden className="display text-lg text-foreground/70">
                  ({i + 1})
                </span>
              </div>
              <p className="mt-2 text-[0.84rem] leading-relaxed text-ink-soft">{eq.explanation}</p>
            </li>
          ))}
        </ol>
      </figure>
    );
  }

  return (
    <figure className="overflow-hidden rounded-2xl border border-hairline bg-surface/60">
      <figcaption className="flex items-center justify-between border-b border-hairline px-5 py-3">
        <span className="label-mono">{figureLabel}</span>
        <span className="label-mono text-[0.62rem]">Plain-text notation</span>
      </figcaption>
      <ol className="divide-y divide-hairline">
        {equations.map((eq, i) => (
          <li key={eq.label} className={cn("grid gap-3 px-5 py-6 md:grid-cols-[3rem_minmax(0,1fr)] md:gap-6 md:px-6")}>
            <span aria-hidden className="font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]">
              ({i + 1})
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{eq.label}</p>
              <pre
                tabIndex={0}
                aria-label={`Equation ${i + 1}: ${eq.label}`}
                className="mt-3 overflow-x-auto rounded-lg border border-hairline bg-background/60 px-4 py-3.5 text-[0.86rem] leading-[1.75] text-foreground [font-variant-ligatures:none] [tab-size:2]"
                style={{ fontFamily: MATH_STACK, whiteSpace: "pre" }}
              >
                {eq.expression}
              </pre>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{eq.explanation}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}

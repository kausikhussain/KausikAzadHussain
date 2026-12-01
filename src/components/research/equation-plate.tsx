import type { ResearchDetail } from "@/content";
import { cn } from "@/lib/utils";
import { CropMarks } from "./plate";

type Equation = ResearchDetail["equations"][number];

/** Equations to set on the plate, in display order (matched by label). The first is the lead. */
const PICK: RegExp[] = [/theorem/i, /P²|standardi[sz]ation/i, /perturbation/i, /uncertainty/i, /gate/i, /objective/i, /\bEMA\b/];

export interface NumberedEquation extends Equation {
  /** 1-based position in the manuscript-order list from content. */
  n: number;
}

export function pickEquations(all: ResearchDetail["equations"]): NumberedEquation[] {
  const seen = new Set<number>();
  const out: NumberedEquation[] = [];
  for (const re of PICK) {
    const i = all.findIndex((e, idx) => !seen.has(idx) && re.test(e.label));
    if (i >= 0) {
      seen.add(i);
      out.push({ ...all[i], n: i + 1 });
    }
  }
  return out.length ? out : all.map((e, i) => ({ ...e, n: i + 1 }));
}

export const eqNo = (n: number) => `Eq. (${String(n).padStart(2, "0")})`;

function EquationFrame({ eq, lead }: { eq: NumberedEquation; lead?: boolean }) {
  return (
    <figure
      className={cn(
        "relative flex min-w-0 flex-col rounded-xl border border-violet/20 bg-background/55",
        lead && "border-violet/40 bg-[color-mix(in_oklab,var(--violet)_7%,var(--background))] lg:col-span-2",
      )}
    >
      <CropMarks />
      <figcaption className="flex items-baseline justify-between gap-4 border-b border-violet/15 px-4 py-3 sm:px-5">
        <span className="label-mono min-w-0 truncate text-[0.62rem] text-foreground">{eq.label}</span>
        <span className="shrink-0 font-mono text-xs text-violet tabular-nums">{eqNo(eq.n)}</span>
      </figcaption>
      <div
        className="overflow-x-auto px-4 py-6 sm:px-5"
        tabIndex={0}
        role="region"
        aria-label={`${eqNo(eq.n)}: ${eq.label}`}
        data-lenis-prevent
      >
        <code
          className={cn(
            "block w-max min-w-full font-mono whitespace-pre text-foreground",
            lead ? "text-[0.95rem] leading-loose sm:text-lg" : "text-[0.85rem] leading-relaxed sm:text-[0.95rem]",
          )}
        >
          {eq.expression}
        </code>
      </div>
      <p className="mt-auto border-t border-violet/10 px-4 py-3.5 text-sm leading-relaxed text-muted-foreground sm:px-5">
        {eq.explanation}
      </p>
    </figure>
  );
}

/** Mono figure frames with numbered labels; long expressions scroll horizontally on small screens. */
export function EquationPlate({ equations }: { equations: NumberedEquation[] }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
      {equations.map((eq, i) => (
        <EquationFrame key={eq.label} eq={eq} lead={i === 0} />
      ))}
    </div>
  );
}

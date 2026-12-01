import { ArrowDownRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import type { BenchSource } from "@/components/lab/bench";
import { NetworkBench } from "@/components/lab/network-bench";
import { RoutingBench } from "@/components/lab/routing-bench";
import { TeacherBench } from "@/components/lab/teacher-bench";
import { getProject, type Project } from "@/content";
import { cn } from "@/lib/utils";

/**
 * The Lab: three small, working instruments built from the algorithms behind
 * the projects. Server component; each bench is a client island.
 *
 * Every project fact shown here (titles, slugs, formulas, method settings) is
 * read from `@/content` so the Lab never drifts from the case studies.
 */

const ROUTING_SLUG = "crowdshield";
const RESEARCH_SLUG = "di-ugmt";

function sourceOf(project: Project | undefined, fallbackSlug: string): BenchSource {
  return { slug: project?.slug ?? fallbackSlug, title: project?.title ?? fallbackSlug };
}

/** Last line of a multi-line equation (e.g. the w_unc line of the uncertainty weight). */
const lastLine = (s: string) => s.split("\n").filter(Boolean).pop() ?? s;

export function Lab() {
  const crowd = getProject(ROUTING_SLUG);
  const research = getProject(RESEARCH_SLUG);
  const equations = research?.research?.equations ?? [];

  // EXP-01: the real cost function CrowdShield's router uses.
  const routingDecision = crowd?.decisions.find((d) => /edge cost/i.test(d.title));
  const routing: BenchSource = {
    ...sourceOf(crowd, ROUTING_SLUG),
    excerpt: routingDecision ? { label: `In ${crowd?.title}`, text: routingDecision.choice } : undefined,
  };

  // EXP-02: how the manuscript's deployed network runs (a forward pass).
  const deployment = research?.research?.method.find((m) => /deploy/i.test(m.name));
  const network: BenchSource = {
    ...sourceOf(research, RESEARCH_SLUG),
    excerpt: deployment ? { label: `In ${research?.title}`, text: deployment.detail } : undefined,
  };

  // EXP-03: the manuscript's EMA update and uncertainty weight, quoted verbatim.
  const ema = equations.find((e) => /\bEMA\b/.test(e.label));
  const unc = equations.find((e) => /uncertainty/i.test(e.label));
  const alphaMatch = ema?.expression.match(/α\s*=\s*(0\.\d+)/);
  const manuscriptAlpha = alphaMatch ? Number(alphaMatch[1]) : undefined;
  const teacher: BenchSource = {
    ...sourceOf(research, RESEARCH_SLUG),
    excerpt: ema ? { label: `EMA update · ${research?.title} manuscript`, text: ema.expression, mono: true } : undefined,
  };

  // Bench index rail. Codes are split ("EXP-" + "01") so each bench's own code label stays unique.
  const rail = [
    { id: "exp-01", n: "01", title: "Risk-weighted routing", verb: "Paint a crowd", source: routing.title },
    { id: "exp-02", n: "02", title: "Signal propagation", verb: "Push a signal", source: network.title },
    { id: "exp-03", n: "03", title: "Mean Teacher, gated", verb: "Tune a teacher", source: teacher.title },
  ];

  return (
    <section id="lab" aria-labelledby="lab-title" className="relative isolate scroll-mt-20 overflow-hidden py-28 md:py-40">
      {/* Work lamp: a warm cone from a fixture overhead, pooling on the bench. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[64rem]">
        <div className="absolute left-1/2 top-0 h-full w-[min(1400px,150vw)] -translate-x-1/2 bg-[conic-gradient(from_180deg_at_50%_0%,transparent_152deg,color-mix(in_oklab,var(--warm)_13%,transparent)_172deg,color-mix(in_oklab,var(--foreground)_9%,transparent)_180deg,color-mix(in_oklab,var(--warm)_13%,transparent)_188deg,transparent_208deg)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="absolute left-1/2 top-[8rem] h-[34rem] w-[min(1100px,120vw)] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--warm)_10%,transparent),transparent)]" />
        <div className="mat-brushed absolute left-1/2 top-0 h-2 w-56 -translate-x-1/2 rounded-b-md border-t-0" />
        <div className="absolute left-1/2 top-2 h-px w-40 -translate-x-1/2 bg-warm/70 shadow-[0_0_24px_6px_color-mix(in_oklab,var(--warm)_35%,transparent)]" />
      </div>
      <div aria-hidden className="hairline-grid pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-2/3 opacity-25 [mask-image:linear-gradient(to_top,black,transparent)]" />

      <div className="container-wide">
        <header className="mb-10 grid gap-8 md:mb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal y={12}>
              <p className="label-mono flex flex-wrap items-center gap-3">
                <span className="text-warm">04</span>
                <span aria-hidden className="h-px w-8 bg-hairline" />
                <span>Lab</span>
                <span aria-hidden className="text-foreground/25">/</span>
                <span>Workbench</span>
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 id="lab-title" className="mt-6 text-foreground">
                <span className="display-grotesk block text-[clamp(2.6rem,9.4vw,10rem)]">Experiments</span>{" "}
                <span className="display-grotesk block text-[clamp(2.6rem,9.4vw,10rem)]">
                  <span className="text-outline">you can</span>{" "}
                  <em className="display inline-block pr-[0.1em] text-[1.08em] normal-case italic tracking-[-0.03em] text-warm">
                    touch
                  </em>
                  .
                </span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="lg:col-span-4 lg:pb-4">
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              Three small instruments built from the algorithms behind the projects. Paint a crowd and watch the route
              re-plan, push a signal through a network, tune how a teacher model averages its student. Each one runs
              live in your browser and is a deliberately simplified version of the real thing.
            </p>
          </Reveal>
        </header>

        {/* Bench index rail */}
        <Reveal>
          <nav aria-label="Lab instruments" className="mb-8 md:mb-12">
            <ol className="mat-brushed grid overflow-hidden rounded-[1.25rem] sm:grid-cols-3">
              {rail.map((item, i) => (
                <li key={item.id} className={cn("min-w-0", i > 0 && "border-t border-hairline sm:border-l sm:border-t-0")}>
                  <a
                    href={`#${item.id}`}
                    className="group flex min-h-16 items-center gap-4 px-4 py-4 transition-colors hover:bg-foreground/[0.03] sm:px-5 md:py-5"
                  >
                    <span className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground">
                      EXP-<span className="text-warm">{item.n}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.95rem] font-medium text-foreground">{item.title}</span>
                      <span className="block truncate font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted-foreground">
                        {item.verb} · from {item.source}
                      </span>
                    </span>
                    <ArrowDownRight
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-warm"
                    />
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </Reveal>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:gap-8 lg:grid-cols-12 lg:items-start">
        <Reveal className="min-w-0 lg:col-span-7">
          <RoutingBench source={routing} />
        </Reveal>
        <Reveal className="min-w-0 lg:col-span-5 lg:mt-32" delay={0.08}>
          <NetworkBench source={network} />
        </Reveal>
        <Reveal className="min-w-0 lg:col-span-12">
          <TeacherBench
            source={teacher}
            gateFormula={unc ? lastLine(unc.expression) : undefined}
            manuscriptAlpha={manuscriptAlpha}
          />
        </Reveal>
      </div>
      </div>
    </section>
  );
}

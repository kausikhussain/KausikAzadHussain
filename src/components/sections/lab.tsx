import { Section } from "@/components/layout/section";
import { Reveal } from "@/components/motion/reveal";
import type { BenchSource } from "@/components/lab/bench";
import { NetworkBench } from "@/components/lab/network-bench";
import { RoutingBench } from "@/components/lab/routing-bench";
import { TeacherBench } from "@/components/lab/teacher-bench";
import { getProject, type Project } from "@/content";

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

  return (
    <Section
      id="lab"
      index="04"
      eyebrow="Lab"
      title="Experiments you can touch."
      intro={
        <>
          Three small instruments built from the algorithms behind the projects. Paint a crowd and watch the route
          re-plan, push a signal through a network, tune how a teacher model averages its student. Each one runs live
          in your browser and is a deliberately simplified version of the real thing.
        </>
      }
    >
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
    </Section>
  );
}

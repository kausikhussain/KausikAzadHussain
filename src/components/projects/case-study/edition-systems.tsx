import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { profile, statusLabels } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { cn } from "@/lib/utils";
import { CodeExcerpts, FeaturesByStatus, InteractiveDemo, LinksAndKai, NoResults, PlannedChip, pad } from "./blocks";
import { CaseSection } from "./case-section";
import type { EditionProps } from "./case-study";
import { CaseStudyToc } from "./case-study-toc";
import { featureGroups, workflowNodeMap } from "./edition";
import { SystemsWorkflow } from "./systems-workflow";

const V = "systems" as const;

/** A full-bleed tinted band behind a chapter that lives inside the content column. */
const BAND =
  "isolate before:pointer-events-none before:absolute before:inset-y-0 before:-left-[100vw] before:-right-[100vw] before:-z-10 before:border-y before:border-hairline";

/**
 * Systems edition (crowdshield, victus): a dark control room. Instrument headers, brushed
 * panels, a manifest of counts taken from this page, a full-bleed architecture stage and a
 * pinned "how it runs" sequence that lights up the components involved in each step.
 */
export function SystemsEdition({ project, sections, n }: EditionProps) {
  const groups = featureGroups(project);
  const arch = project.architecture;
  const streams = arch.edges.filter((e) => e.kind === "stream").length;
  const nodeMap = workflowNodeMap(project);

  // Counts read straight off this case study's content: a manifest, not performance metrics.
  const manifest: { label: string; value: number }[] = [
    { label: "Components", value: arch.nodes.length },
    { label: "Connections", value: arch.edges.length },
    { label: "Real-time streams", value: streams },
    { label: "Workflow steps", value: project.workflow.length },
    ...groups.map((g) => ({ label: statusLabels[g.status].label, value: g.features.length })),
  ];

  return (
    // overflow-x: clip contains the full-bleed band without creating a scroll container (sticky still works).
    <div className="relative overflow-x-clip">
      {/* Control-room backdrop: fine grid, fading toward the bottom of the page. */}
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 -z-10 opacity-30 [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <div className="container-wide">
        <div className="grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[14rem_minmax(0,1fr)] xl:gap-20">
          <CaseStudyToc sections={sections} title={project.title} />
          <div className="min-w-0">
            {/* Overview: mission brief + manifest panel */}
            <CaseSection id="overview" index={n("overview")} eyebrow="Overview" title="Mission brief" variant={V}>
              <div className="grid gap-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <Reveal>
                  <p className="text-lg leading-relaxed text-foreground/90 md:text-xl md:leading-relaxed">{project.overview}</p>
                </Reveal>
                <Reveal delay={0.1} className="h-fit">
                  <div className="mat-brushed overflow-hidden rounded-2xl">
                    <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
                      <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Case-study manifest</span>
                      <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full bg-[var(--project-accent)]" />
                    </div>
                    <dl className="grid grid-cols-2">
                      {manifest.map((m, i) => (
                        <div
                          key={m.label}
                          className={cn("flex flex-col-reverse justify-end gap-2 border-hairline px-5 py-4", i % 2 === 0 && "border-r", i > 1 && "border-t")}
                        >
                          <dt className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">{m.label}</dt>
                          <dd className="display-grotesk text-[2rem] leading-none text-foreground tabular-nums">{pad(m.value)}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="border-t border-hairline px-5 py-3 text-[0.72rem] leading-relaxed text-muted-foreground">
                      Counts of what this page documents. Not performance figures.
                    </p>
                  </div>
                </Reveal>
              </div>
            </CaseSection>

            {/* Problem: an alert panel */}
            <CaseSection id="problem" index={n("problem")} eyebrow="Problem" title="The failure mode" variant={V}>
              <Reveal>
                <div className="relative overflow-hidden rounded-2xl border border-warm/30 bg-warm/[0.05] p-6 md:p-10">
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(135deg,var(--warm)_0_10px,transparent_10px_20px)] opacity-60"
                  />
                  <p className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-warm">
                    <AlertTriangle aria-hidden className="size-3.5" />
                    Problem statement
                  </p>
                  <p className="display mt-5 text-[clamp(1.5rem,2.6vw,2.3rem)] leading-[1.25] text-foreground">{project.problem}</p>
                </div>
              </Reveal>
            </CaseSection>

            <CaseSection id="why-it-matters" index={n("why-it-matters")} eyebrow="Why it matters" title="Stakes" variant={V}>
              <Reveal>
                <p className="max-w-4xl border-l-2 border-[var(--project-accent)] pl-6 text-lg leading-relaxed text-ink-soft md:text-xl">
                  {project.whyItMatters}
                </p>
              </Reveal>
            </CaseSection>

            <CaseSection id="objectives" index={n("objectives")} eyebrow="Objectives" title="Directives" variant={V}>
              <RevealGroup as="ol" className="grid gap-3 md:grid-cols-2">
                {project.objectives.map((o, i) => (
                  <RevealItem as="li" key={o} className="mat-brushed relative overflow-hidden rounded-xl p-5 md:[&:last-child:nth-child(odd)]:col-span-2">
                    <span className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-[var(--accent-ink)]">OBJ-{pad(i + 1)}</span>
                    <p className="mt-3 leading-relaxed text-foreground/90">{o}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="role" index={n("role")} eyebrow="Role & contribution" title={project.role.title} variant={V}>
              <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <Reveal className="h-fit rounded-xl border border-hairline bg-background/50 p-5">
                  <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">Who built it</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{project.role.team}</p>
                </Reveal>
                <div>
                  <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
                    What {profile.shortName} did personally
                  </p>
                  <RevealGroup as="ol" className="mt-4 overflow-hidden rounded-xl border border-hairline bg-background/40 font-mono">
                    {project.role.contributions.map((c, i) => (
                      <RevealItem as="li" key={c} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2 border-b border-hairline px-4 py-3.5 last:border-b-0">
                        <span className="text-[0.7rem] text-[var(--accent-ink)] tabular-nums">{pad(i + 1)}</span>
                        <p className="font-sans text-sm leading-relaxed text-foreground/90">{c}</p>
                      </RevealItem>
                    ))}
                  </RevealGroup>
                </div>
              </div>
            </CaseSection>

            <CaseSection
              id="demo"
              index={n("demo")}
              eyebrow="Interactive demonstration"
              title="Simulation console"
              lead="An explorable illustration of the system's core loop. It is a teaching model, not a capture and not live data."
              variant={V}
            >
              <InteractiveDemo project={project} variant={V} />
            </CaseSection>

            {/* Full-bleed architecture stage */}
            <CaseSection
              id="architecture"
              index={n("architecture")}
              eyebrow="Architecture"
              title="System topology"
              lead={project.solution}
              variant={V}
              className={cn(BAND, "before:bg-[radial-gradient(60%_80%_at_60%_50%,color-mix(in_oklab,var(--project-accent)_9%,transparent),transparent_70%),linear-gradient(180deg,var(--charcoal),color-mix(in_oklab,var(--charcoal)_40%,var(--background)))]")}
            >
              <Reveal>
                <figure>
                  <ArchitectureDiagram architecture={arch} accent={project.accent} />
                  <figcaption className="mt-4 flex gap-3 text-sm leading-relaxed text-muted-foreground">
                    <span className="font-mono shrink-0 pt-0.5 text-[0.62rem] uppercase tracking-[0.2em]">Fig.</span>
                    {arch.caption}
                  </figcaption>
                </figure>
              </Reveal>
            </CaseSection>

            <CaseSection id="stack" index={n("stack")} eyebrow="Stack" title="Subsystems" variant={V}>
              <RevealGroup className="grid gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-2">
                {project.stack.map((g, i) => (
                  <RevealItem key={g.group} className="bg-background/90 p-5 md:[&:last-child:nth-child(odd)]:col-span-2">
                    <p className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
                      <span className="text-[var(--accent-ink)]">SUB-{pad(i + 1)}</span>
                      {g.group}
                    </p>
                    <ul className="mt-3 space-y-1">
                      {g.items.map((item) => (
                        <li key={item} className="flex items-center gap-2 font-mono text-[0.8rem] text-foreground/90">
                          <span aria-hidden className="text-muted-foreground">›</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="decisions" index={n("decisions")} eyebrow="Key engineering decisions" title="Decision log" variant={V}>
              <RevealGroup as="ol" className="space-y-4">
                {project.decisions.map((d, i) => (
                  <RevealItem as="li" key={d.title} className="overflow-hidden rounded-xl border border-hairline bg-background/50">
                    <div className="flex items-baseline gap-4 border-b border-hairline bg-charcoal/60 px-5 py-3.5">
                      <span className="font-mono text-[0.7rem] text-[var(--accent-ink)] tabular-nums">DEC-{pad(i + 1)}</span>
                      <h3 className="font-medium text-foreground md:text-lg">{d.title}</h3>
                    </div>
                    <dl className="grid md:grid-cols-3">
                      {(
                        [
                          ["Context", d.context, false],
                          ["Choice", d.choice, true],
                          ["Tradeoff", d.tradeoff, false],
                        ] as const
                      ).map(([term, text, accent]) => (
                        <div key={term} className="border-t border-hairline p-5 first:border-t-0 md:border-t-0 md:border-l md:first:border-l-0">
                          <dt className={cn("font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground", accent && "text-[var(--accent-ink)]")}>
                            {term}
                          </dt>
                          <dd className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</dd>
                        </div>
                      ))}
                    </dl>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="implementation" index={n("implementation")} eyebrow="Implementation" title="How it runs, and what is real" variant={V}>
              <div className="space-y-20">
                <SystemsWorkflow project={project} nodeMap={nodeMap} />
                <FeaturesByStatus project={project} variant={V} />
                <CodeExcerpts project={project} />
              </div>
            </CaseSection>

            <CaseSection id="challenges" index={n("challenges")} eyebrow="Challenges → Solutions" title="Incident reports" variant={V}>
              <RevealGroup as="ol" className="space-y-4">
                {project.challenges.map((c, i) => (
                  <RevealItem as="li" key={c.problem} className="grid gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-2">
                    <div className="bg-background/90 p-5">
                      <p className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-warm">
                        <AlertTriangle aria-hidden className="size-3.5" />
                        INC-{pad(i + 1)} · Challenge
                      </p>
                      <p className="mt-3 leading-relaxed text-foreground/90">{c.problem}</p>
                    </div>
                    <div className="bg-background/90 p-5">
                      <p className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-success">
                        <CheckCircle2 aria-hidden className="size-3.5" />
                        Resolution
                      </p>
                      <p className="mt-3 leading-relaxed text-ink-soft">{c.solution}</p>
                    </div>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="results" index={n("results")} eyebrow="Results" title="Verified outputs" variant={V}>
              {project.results.length ? (
                <RevealGroup as="ul" className="overflow-hidden rounded-xl border border-hairline">
                  {project.results.map((r) => (
                    <RevealItem as="li" key={r} className="flex gap-4 border-b border-hairline px-5 py-4 leading-relaxed text-ink-soft last:border-b-0">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-success shadow-[0_0_8px_var(--success)]" />
                      {r}
                    </RevealItem>
                  ))}
                </RevealGroup>
              ) : (
                <NoResults />
              )}
            </CaseSection>

            <CaseSection id="lessons" index={n("lessons")} eyebrow="Lessons" title="Post-mortem notes" variant={V}>
              <RevealGroup as="ol" className="grid gap-4 md:grid-cols-2">
                {project.lessons.map((l, i) => (
                  <RevealItem as="li" key={l} className="mat-brushed rounded-xl p-6 md:[&:last-child:nth-child(odd)]:col-span-2">
                    <span className="display-grotesk text-2xl text-[var(--accent-ink)]">{pad(i + 1)}</span>
                    <p className="mt-3 leading-relaxed text-ink-soft">{l}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="future" index={n("future")} eyebrow="Future improvements" title="Roadmap" variant={V}>
              <PlannedChip />
              <RevealGroup as="ol" className="relative space-y-3 border-l border-dashed border-planned/40 pl-6">
                {project.future.map((f) => (
                  <RevealItem as="li" key={f} className="relative leading-relaxed text-ink-soft">
                    <span aria-hidden className="absolute -left-[1.85rem] top-2 size-2.5 rounded-full border border-dashed border-planned bg-background" />
                    {f}
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection
              id="links"
              index={n("links")}
              eyebrow={project.links.length ? "Links" : "Ask KAI"}
              title={project.links.length ? "Source & questions" : "Questions about this project?"}
              variant={V}
            >
              <LinksAndKai project={project} variant={V} />
            </CaseSection>
          </div>
        </div>
      </div>
    </div>
  );
}

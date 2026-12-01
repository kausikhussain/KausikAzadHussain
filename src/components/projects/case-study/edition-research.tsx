import type { CSSProperties, ReactNode } from "react";
import { profile, type Project } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { cn } from "@/lib/utils";
import { CodeExcerpts, FeaturesByStatus, InteractiveDemo, LinksAndKai, NoResults, PlannedChip, WorkflowSteps } from "./blocks";
import { CaseSection } from "./case-section";
import type { EditionProps } from "./case-study";
import { CaseStudyToc } from "./case-study-toc";
import { EquationFigure } from "./equation-figure";

const V = "research" as const;

/**
 * Ivory "paper" tokens for the manuscript sheet. Components inside read the usual semantic
 * tokens, so redefining them here re-inks everything (badges, figures, code) for paper in
 * either site theme.
 */
const PAPER = {
  "--background": "#f4f0e6",
  "--foreground": "#11141d",
  "--surface": "#ece7da",
  "--surface-2": "#e3ddcf",
  "--card": "#f8f5ee",
  "--ink-soft": "#353b4a",
  "--muted-foreground": "#515868",
  "--hairline": "rgb(17 20 29 / 0.14)",
  "--border": "rgb(17 20 29 / 0.14)",
  "--success": "#0f7a4f",
  "--warning": "#9a5b00",
  "--planned": "#5b47c9",
  "--signal": "#1f4fe0",
  "--signal-2": "#0b7f9e",
  "--destructive": "#a8321f",
  "--accent-ink": "color-mix(in oklab, var(--project-accent) 40%, #11141d)",
  colorScheme: "light",
} as CSSProperties;

/**
 * Research edition (di-ugmt): a scientific plate. A publication-status banner leads; the story
 * is set like a paper (§ headings, figure numbers, booktabs tables, margin notes); the research
 * chapter is an ivory manuscript sheet with a two-column abstract, a method schematic, typeset
 * equations and an errata box for limitations.
 */
export function ResearchEdition({ project, sections, n }: EditionProps) {
  const r = project.research;
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[140vh]"
        style={{
          background:
            "radial-gradient(50% 40% at 80% 0%, color-mix(in oklab, var(--violet) 14%, transparent), transparent 70%)",
        }}
      />

      {/* Publication status: deliberately the first thing after the intro. */}
      {r ? (
        <div className="border-y border-dashed border-planned/40 bg-planned/[0.06]">
          <div className="container-x flex flex-col gap-3 py-5 md:flex-row md:items-center md:gap-6">
            <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-dashed border-planned/60 px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-planned">
              <span aria-hidden className="size-2 rounded-full border border-dashed border-planned" />
              Publication status
            </span>
            <p className="text-sm leading-relaxed text-foreground md:text-base">{r.publicationStatus}</p>
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-muted-foreground md:ml-auto md:shrink-0">
              No result numbers shown
            </p>
          </div>
        </div>
      ) : null}

      <div className="container-x">
        <div className="grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[15rem_minmax(0,1fr)]">
          <CaseStudyToc sections={sections} title={project.title} />
          <div className="min-w-0">
            <CaseSection id="overview" index={n("overview")} eyebrow="Overview" title="Summary of the work" variant={V}>
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_13rem]">
                <Reveal>
                  <p className="text-[1.08rem] leading-[1.75] text-foreground/90 first-letter:float-left first-letter:mr-3 first-letter:font-[family-name:var(--font-display)] first-letter:text-[4.4rem] first-letter:leading-[0.8] first-letter:text-[var(--accent-ink)]">
                    {project.overview}
                  </p>
                </Reveal>
                <MarginNote project={project} />
              </div>
            </CaseSection>

            <CaseSection id="problem" index={n("problem")} eyebrow="Problem" title="Motivation" variant={V}>
              <Reveal>
                <blockquote className="border-l-2 border-[var(--project-accent)] pl-6 md:pl-8">
                  <p className="display text-[clamp(1.4rem,2.3vw,1.95rem)] italic leading-[1.35] text-foreground">{project.problem}</p>
                </blockquote>
              </Reveal>
            </CaseSection>

            <CaseSection id="why-it-matters" index={n("why-it-matters")} eyebrow="Why it matters" title="Significance" variant={V}>
              <Reveal>
                <p className="max-w-3xl text-[1.06rem] leading-[1.75] text-ink-soft">{project.whyItMatters}</p>
              </Reveal>
            </CaseSection>

            <CaseSection id="objectives" index={n("objectives")} eyebrow="Objectives" title="Research questions" variant={V}>
              <BookTable
                head={["", "Objective"]}
                rows={project.objectives.map((o, i) => [<span key="k" className="display italic text-[var(--accent-ink)]">RQ{i + 1}</span>, o])}
              />
            </CaseSection>

            <CaseSection id="role" index={n("role")} eyebrow="Role & contribution" title={project.role.title} variant={V}>
              {r ? (
                <Reveal>
                  <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">Authors</p>
                  <ol className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                    {r.authors.map((a, i) => (
                      <li key={a.name} className={cn("display text-[1.35rem]", i === 0 ? "text-foreground" : "text-ink-soft")}>
                        {a.name}
                        <sup className="ml-0.5 font-mono text-[0.6rem] text-[var(--accent-ink)]">{i + 1}</sup>
                        {a.note ? <span className="ml-2 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">{a.note}</span> : null}
                      </li>
                    ))}
                  </ol>
                </Reveal>
              ) : null}
              <Reveal className="mt-8 border-y border-hairline py-5">
                <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">Who built it</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{project.role.team}</p>
              </Reveal>
              <p className="mt-8 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
                What {profile.shortName} did personally
              </p>
              <RevealGroup as="ol" className="mt-4 space-y-3">
                {project.role.contributions.map((c, i) => (
                  <RevealItem as="li" key={c} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2 leading-relaxed text-ink-soft">
                    <span className="display italic text-[var(--accent-ink)]">({String.fromCharCode(97 + i)})</span>
                    {c}
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection
              id="demo"
              index={n("demo")}
              eyebrow="Interactive demonstration"
              title="Figure 1 · An explorable schematic"
              lead="Step through the illustration to see the method's moving parts. It is a schematic, not measured data."
              variant={V}
            >
              <InteractiveDemo project={project} variant={V} />
            </CaseSection>

            <CaseSection id="architecture" index={n("architecture")} eyebrow="Architecture" title="Figure 2 · System overview" lead={project.solution} variant={V}>
              <Reveal>
                <figure>
                  <ArchitectureDiagram architecture={project.architecture} accent={project.accent} />
                  <figcaption className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    <span className="display mr-2 italic text-foreground">Fig. 2.</span>
                    {project.architecture.caption}
                  </figcaption>
                </figure>
              </Reveal>
            </CaseSection>

            <CaseSection id="stack" index={n("stack")} eyebrow="Stack" title="Materials & tools" variant={V}>
              <BookTable head={["Group", "Tools"]} rows={project.stack.map((g) => [g.group, g.items.join(" · ")])} caption="Table 1." />
            </CaseSection>

            <CaseSection id="decisions" index={n("decisions")} eyebrow="Key engineering decisions" title="Design choices" variant={V}>
              <RevealGroup as="ol" className="space-y-10">
                {project.decisions.map((d, i) => (
                  <RevealItem as="li" key={d.title}>
                    <h3 className="display text-[1.5rem] leading-tight text-foreground">
                      <span className="mr-2 italic text-[var(--accent-ink)]">{i + 1}.</span>
                      {d.title}
                    </h3>
                    <dl className="mt-3 space-y-2 text-[1rem] leading-[1.7] text-ink-soft">
                      <Lead term="Context" text={d.context} />
                      <Lead term="Choice" text={d.choice} accent />
                      <Lead term="Trade-off" text={d.tradeoff} />
                    </dl>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="implementation" index={n("implementation")} eyebrow="Implementation" title="Procedure, and what is real" variant={V}>
              <div className="space-y-16">
                <WorkflowSteps project={project} variant={V} />
                <FeaturesByStatus project={project} variant={V} />
                <CodeExcerpts project={project} />
              </div>
            </CaseSection>

            <CaseSection id="challenges" index={n("challenges")} eyebrow="Challenges → Solutions" title="Threats and responses" variant={V}>
              <BookTable
                head={["Challenge", "Response"]}
                rows={project.challenges.map((c) => [c.problem, c.solution])}
                stack
              />
            </CaseSection>

            {r ? (
              <CaseSection id="research" index={n("research")} eyebrow="Research details" title={r.fullTitle} variant={V}>
                <Manuscript project={project} />
              </CaseSection>
            ) : null}

            <CaseSection id="results" index={n("results")} eyebrow="Results" title="Verified outcomes" variant={V}>
              {project.results.length ? (
                <RevealGroup as="ul" className="space-y-3">
                  {project.results.map((res) => (
                    <RevealItem as="li" key={res} className="flex gap-4 leading-relaxed text-ink-soft">
                      <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-[var(--accent-ink)]" />
                      {res}
                    </RevealItem>
                  ))}
                </RevealGroup>
              ) : (
                <NoResults />
              )}
            </CaseSection>

            <CaseSection id="lessons" index={n("lessons")} eyebrow="Lessons" title="Discussion" variant={V}>
              <RevealGroup as="ol" className="space-y-6">
                {project.lessons.map((l, i) => (
                  <RevealItem as="li" key={l} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3">
                    <span className="display text-2xl italic text-[var(--accent-ink)]">{i + 1}</span>
                    <p className="display text-[1.3rem] leading-[1.4] text-foreground/90">{l}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="future" index={n("future")} eyebrow="Future improvements" title="Future work" variant={V}>
              <PlannedChip />
              <RevealGroup as="ul" className="space-y-3">
                {project.future.map((f) => (
                  <RevealItem as="li" key={f} className="flex gap-4 border-b border-dashed border-hairline pb-3 leading-relaxed text-ink-soft">
                    <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full border border-dashed border-planned" />
                    {f}
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection
              id="links"
              index={n("links")}
              eyebrow={project.links.length ? "Links" : "Ask KAI"}
              title={project.links.length ? "Manuscript & questions" : "Questions about this project?"}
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

function Lead({ term, text, accent = false }: { term: string; text: string; accent?: boolean }) {
  return (
    <div>
      <dt className={cn("inline font-mono text-[0.66rem] uppercase tracking-[0.16em]", accent ? "text-[var(--accent-ink)]" : "text-muted-foreground")}>
        {term}.{" "}
      </dt>
      <dd className="inline">{text}</dd>
    </div>
  );
}

/** Margin note: counts read from this page's own content. */
function MarginNote({ project }: { project: Project }) {
  const r = project.research;
  const facts: [string, string][] = [
    ["Year", project.year],
    ...(r
      ? ([
          ["Authors", String(r.authors.length)],
          ["Method parts", String(r.method.length)],
          ["Equations", String(r.equations.length)],
        ] as [string, string][])
      : []),
  ];
  return (
    <aside aria-label="Margin note" className="h-fit border-l border-hairline pl-5 xl:mt-1">
      <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Note</p>
      <dl className="mt-3 space-y-3">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">{k}</dt>
            <dd className="display text-2xl text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

/** Booktabs-style table: heavy top and bottom rules, light rules between rows. */
function BookTable({
  head,
  rows,
  caption,
  stack = false,
}: {
  head: [string, string];
  rows: ReactNode[][];
  caption?: string;
  /** Two equal text columns (stacked on phones). */
  stack?: boolean;
}) {
  return (
    <Reveal>
      <table className="w-full border-collapse text-left">
        {caption ? (
          <caption className="caption-bottom pt-3 text-left text-sm text-muted-foreground">
            <span className="display mr-1 italic text-foreground">{caption}</span>
          </caption>
        ) : null}
        <thead className={cn(stack && "max-md:hidden")}>
          <tr className="border-t-2 border-b border-t-foreground/40 border-b-foreground/20">
            {head.map((h, i) => (
              <th key={i} scope="col" className="py-2.5 pr-6 font-mono text-[0.62rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">
                {h || <span className="sr-only">Number</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="border-b-2 border-foreground/40">
          {rows.map((row, i) => (
            <tr key={i} className={cn("border-b border-hairline last:border-b-0 align-top", stack && "max-md:grid max-md:gap-2 max-md:py-4")}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={cn(
                    "py-4 pr-6 leading-relaxed",
                    j === 0 && !stack ? "w-24 whitespace-nowrap text-foreground" : "text-ink-soft",
                    stack && "md:w-1/2 max-md:py-0",
                    stack && j === 0 && "text-foreground",
                  )}
                >
                  {stack ? (
                    <span className="mb-1 block font-mono text-[0.58rem] uppercase tracking-[0.2em] text-muted-foreground md:hidden">{head[j]}</span>
                  ) : null}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Reveal>
  );
}

/** The ivory manuscript sheet. */
function Manuscript({ project }: { project: Project }) {
  const r = project.research;
  if (!r) return null;
  return (
    <div style={PAPER} className="relative bg-background text-foreground shadow-[0_50px_120px_-40px_rgb(0_0_0/0.75)] -mx-4 sm:mx-0 sm:rounded-sm">
      {/* Faint paper rule. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-50 [background-image:linear-gradient(to_bottom,transparent_0_31px,rgb(17_20_29/0.04)_31px_32px)] [background-size:100%_32px]"
      />
      <div className="relative px-5 py-10 sm:px-10 md:px-14 md:py-14">
        <header className="border-b-2 border-foreground/40 pb-6 text-center">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Manuscript · {r.publicationStatus}</p>
          <p className="display mx-auto mt-4 max-w-3xl text-[clamp(1.4rem,2.6vw,2.1rem)] leading-tight">{r.fullTitle}</p>
          <ol className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            {r.authors.map((a, i) => (
              <li key={a.name} className={cn(i === 0 && "text-foreground")}>
                {a.name}
                {a.note ? <span className="ml-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-muted-foreground">({a.note})</span> : null}
              </li>
            ))}
          </ol>
        </header>

        <section aria-labelledby="ms-abstract" className="mt-8">
          <h3 id="ms-abstract" className="text-center font-mono text-[0.66rem] uppercase tracking-[0.3em]">
            Abstract
          </h3>
          <p className="mt-4 text-justify text-[0.98rem] leading-[1.7] text-ink-soft [hyphens:auto] md:columns-2 md:gap-10">{r.abstract}</p>
        </section>

        <section aria-labelledby="ms-contrib" className="mt-10">
          <h3 id="ms-contrib" className="display text-xl">
            <span className="mr-2 italic">I.</span>Contributions
          </h3>
          <ol className="mt-3 space-y-2 text-[0.98rem] leading-[1.65] text-ink-soft">
            {r.contributions.map((c, i) => (
              <li key={c} className="grid grid-cols-[2.25rem_minmax(0,1fr)]">
                <span className="font-mono text-[0.72rem] text-[var(--accent-ink)]">C{i + 1}</span>
                <span>{c}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ms-method" className="mt-10">
          <h3 id="ms-method" className="display text-xl">
            <span className="mr-2 italic">II.</span>Method
          </h3>
          {/* Method schematic: the parts in order, as a strip of numbered stages. */}
          <div aria-hidden className="mt-4 overflow-x-auto pb-2">
            <ol className="flex min-w-max items-center">
              {r.method.map((m, i) => (
                <li key={m.name} className="flex items-center">
                  <span className="flex h-12 items-center gap-2 rounded-sm border border-foreground/30 bg-card px-3 text-[0.72rem]">
                    <span className="font-mono text-[var(--accent-ink)]">M{i + 1}</span>
                    <span className="max-w-[9rem] truncate">{m.name}</span>
                  </span>
                  {i < r.method.length - 1 ? <span className="mx-1 h-px w-5 bg-foreground/40" /> : null}
                </li>
              ))}
            </ol>
          </div>
          <dl className="mt-5 grid gap-x-10 gap-y-5 md:grid-cols-2">
            {r.method.map((m, i) => (
              <div key={m.name} className="border-t border-hairline pt-3">
                <dt className="text-[0.95rem] font-medium">
                  <span className="mr-2 font-mono text-[0.7rem] text-[var(--accent-ink)]">M{i + 1}</span>
                  {m.name}
                </dt>
                <dd className="mt-1.5 text-[0.9rem] leading-[1.65] text-ink-soft">{m.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        {r.equations.length ? (
          <section aria-labelledby="ms-eq" className="mt-12">
            <h3 id="ms-eq" className="sr-only">
              Equations
            </h3>
            <EquationFigure equations={r.equations} variant="paper" />
          </section>
        ) : null}

        <section aria-labelledby="ms-eval" className="mt-12">
          <h3 id="ms-eval" className="display text-xl">
            <span className="mr-2 italic">III.</span>Evaluation design
          </h3>
          <p className="mt-3 text-[0.98rem] leading-[1.7] text-ink-soft">{r.evaluation}</p>
        </section>

        <section aria-labelledby="ms-limits" className="mt-12 border-2 border-destructive/50 p-5 md:p-7">
          <h3 id="ms-limits" className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.3em] text-destructive">Errata · Limitations</span>
          </h3>
          <ul className="mt-4 space-y-3">
            {r.limitations.map((l, i) => (
              <li key={l} className="grid grid-cols-[2rem_minmax(0,1fr)] text-[0.95rem] leading-[1.65] text-ink-soft">
                <span className="font-mono text-[0.72rem] text-destructive">L{i + 1}</span>
                {l}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

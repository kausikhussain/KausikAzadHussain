import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Award, ArrowRight, Check } from "lucide-react";
import { categoryLabels, profile, statusLabels, type FeatureStatus, type Project } from "@/content";
import { Reveal, RevealGroup, RevealItem, RevealText } from "@/components/motion/reveal";
import { ProjectVisual } from "@/components/projects/visuals";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { ProjectStatusPill, StatusBadge } from "@/components/projects/status-badge";
import { CaseSection, type CaseSectionMeta } from "./case-section";
import { CaseStudyToc } from "./case-study-toc";
import { CodeBlock } from "./code-block";
import { EquationFigure } from "./equation-figure";
import { KaiPrompts } from "./kai-prompts";
import { LinkButtons, LinkCards } from "./project-links";
import { ProjectPager } from "./project-pager";
import { cn } from "@/lib/utils";

/** Feature groups in reading order: what exists first, what is only planned last. */
const STATUS_ORDER: FeatureStatus[] = ["implemented", "prototype", "simulated", "planned"];

/** Narrative order of the case study. Research appears only when the project has it. */
export function caseSections(project: Project): CaseSectionMeta[] {
  const all: (CaseSectionMeta | null)[] = [
    { id: "overview", label: "Overview" },
    { id: "problem", label: "Problem" },
    { id: "why-it-matters", label: "Why it matters" },
    { id: "objectives", label: "Objectives" },
    { id: "role", label: "Role & contribution" },
    { id: "architecture", label: "Architecture" },
    { id: "stack", label: "Stack" },
    { id: "decisions", label: "Engineering decisions" },
    { id: "implementation", label: "Implementation" },
    { id: "challenges", label: "Challenges" },
    project.research ? { id: "research", label: "Research details" } : null,
    { id: "results", label: "Results" },
    { id: "lessons", label: "Lessons" },
    { id: "future", label: "Future work" },
    { id: "links", label: project.links.length ? "Links & KAI" : "Ask KAI" },
  ];
  return all.filter((s): s is CaseSectionMeta => s !== null);
}

const isUrl = (s: string) => /^https?:\/\//i.test(s);

/** Short, factual team descriptor for the hero meta grid (the full statement is in section 05). */
function teamShort(project: Project): string {
  if (/^solo/i.test(project.role.team.trim())) return "Solo project";
  if (project.research) return `${project.research.authors.length}-author manuscript`;
  return "Team project";
}

export function CaseStudy({ project }: { project: Project }) {
  const sections = caseSections(project);
  const n = (id: string) => sections.findIndex((s) => s.id === id) + 1;
  const style = { "--project-accent": project.accent } as CSSProperties;
  const evidence = project.sources.filter(isUrl);

  return (
    <article
      style={style}
      className="relative [--accent-ink:color-mix(in_oklab,var(--project-accent)_50%,var(--foreground))] dark:[--accent-ink:var(--project-accent)]"
    >
      <Hero project={project} />

      <div className="container-x">
        <div className="grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[15rem_minmax(0,1fr)]">
          {/* Mobile: sticky progress bar + menu (first row). Desktop: sticky TOC in the left column. */}
          <CaseStudyToc sections={sections} title={project.title} />
          <div className="min-w-0">
            {/* 01 Overview */}
            <CaseSection id="overview" index={n("overview")} eyebrow="Overview" title="The project at a glance">
              <Reveal>
                <p className="max-w-3xl text-lg leading-relaxed text-ink-soft md:text-xl">{project.overview}</p>
              </Reveal>
            </CaseSection>

            {/* 02 Problem */}
            <CaseSection id="problem" index={n("problem")} eyebrow="Problem" title="What needed solving">
              <Reveal>
                <p className="display max-w-4xl text-[clamp(1.5rem,2.6vw,2.15rem)] leading-[1.25] text-foreground">
                  {project.problem}
                </p>
              </Reveal>
            </CaseSection>

            {/* 03 Why it matters */}
            <CaseSection id="why-it-matters" index={n("why-it-matters")} eyebrow="Why it matters" title="Why it is worth building">
              <Reveal>
                <p className="max-w-3xl border-l border-[var(--accent-ink)] pl-6 text-lg leading-relaxed text-ink-soft">
                  {project.whyItMatters}
                </p>
              </Reveal>
            </CaseSection>

            {/* 04 Objectives */}
            <CaseSection id="objectives" index={n("objectives")} eyebrow="Objectives" title="What it set out to do">
              <RevealGroup as="ol" className="grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline md:grid-cols-2">
                {project.objectives.map((o, i) => (
                  <RevealItem
                    as="li"
                    key={o}
                    // An odd trailing item spans both columns so the hairline grid has no empty cell.
                    className="flex gap-5 bg-background p-6 md:p-7 md:[&:last-child:nth-child(odd)]:col-span-2"
                  >
                    <span className="font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p className="leading-relaxed text-ink-soft">{o}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 05 Role */}
            <CaseSection id="role" index={n("role")} eyebrow="Role & contribution" title={project.role.title}>
              <div className="grid gap-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <Reveal className="h-fit rounded-2xl border border-hairline bg-surface/50 p-6">
                  <p className="label-mono">Who built it</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{project.role.team}</p>
                </Reveal>
                <div>
                  <p className="label-mono">What {profile.shortName} did personally</p>
                  <RevealGroup as="ul" className="mt-4 space-y-3">
                    {project.role.contributions.map((c) => (
                      <RevealItem as="li" key={c} className="flex gap-4 rounded-xl border border-hairline bg-card/50 p-4 md:p-5">
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-[var(--accent-ink)] text-[var(--accent-ink)]">
                          <Check aria-hidden className="size-3.5" />
                        </span>
                        <p className="leading-relaxed text-foreground/90">{c}</p>
                      </RevealItem>
                    ))}
                  </RevealGroup>
                </div>
              </div>
            </CaseSection>

            {/* 06 Architecture */}
            <CaseSection
              id="architecture"
              index={n("architecture")}
              eyebrow="Architecture"
              title="How the system fits together"
              lead={project.solution}
            >
              <Reveal>
                <figure>
                  <ArchitectureDiagram architecture={project.architecture} accent={project.accent} />
                  <figcaption className="mt-4 flex gap-3 text-sm leading-relaxed text-muted-foreground">
                    <span className="label-mono shrink-0 pt-0.5 text-[0.62rem]">Fig.</span>
                    {project.architecture.caption}
                  </figcaption>
                </figure>
              </Reveal>
            </CaseSection>

            {/* 07 Stack */}
            <CaseSection id="stack" index={n("stack")} eyebrow="Stack" title="Tools, grouped by job">
              <RevealGroup className="grid gap-4 md:grid-cols-2">
                {project.stack.map((g) => (
                  <RevealItem key={g.group} className="rounded-2xl border border-hairline p-5 md:p-6">
                    <p className="label-mono">{g.group}</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {g.items.map((item) => (
                        <li
                          key={item}
                          className="rounded-full border border-hairline bg-surface/50 px-3 py-1 text-sm text-foreground/90"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 08 Decisions */}
            <CaseSection id="decisions" index={n("decisions")} eyebrow="Key engineering decisions" title="Choices and their costs">
              <RevealGroup as="ol" className="space-y-5">
                {project.decisions.map((d, i) => (
                  <RevealItem as="li" key={d.title} className="overflow-hidden rounded-2xl border border-hairline bg-card/40">
                    <div className="flex items-baseline gap-4 border-b border-hairline px-5 py-4 md:px-7">
                      <span className="font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]">
                        D{String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="text-lg font-medium text-foreground md:text-xl">{d.title}</h3>
                    </div>
                    <dl className="grid md:grid-cols-3">
                      <DecisionPart term="Context" text={d.context} />
                      <DecisionPart term="Choice" text={d.choice} accent />
                      <DecisionPart term="Tradeoff" text={d.tradeoff} />
                    </dl>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 09 Implementation */}
            <CaseSection id="implementation" index={n("implementation")} eyebrow="Implementation" title="How it runs, and what is real">
              <Implementation project={project} />
            </CaseSection>

            {/* 10 Challenges */}
            <CaseSection id="challenges" index={n("challenges")} eyebrow="Challenges → Solutions" title="Problems met along the way">
              <RevealGroup as="ol" className="divide-y divide-hairline border-y border-hairline">
                {project.challenges.map((c, i) => (
                  <RevealItem
                    as="li"
                    key={c.problem}
                    className="grid gap-4 py-7 md:grid-cols-[2.5rem_minmax(0,1fr)_2rem_minmax(0,1fr)] md:gap-6"
                  >
                    <span className="font-mono text-[0.7rem] tabular-nums text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="label-mono text-[0.62rem]">Challenge</p>
                      <p className="mt-2 leading-relaxed text-foreground/90">{c.problem}</p>
                    </div>
                    <ArrowRight aria-hidden className="hidden size-4 translate-y-7 text-[var(--accent-ink)] md:block" />
                    <div>
                      <p className="label-mono text-[0.62rem] text-[var(--accent-ink)]">Solution</p>
                      <p className="mt-2 leading-relaxed text-ink-soft">{c.solution}</p>
                    </div>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 11 Research */}
            {project.research ? (
              <CaseSection id="research" index={n("research")} eyebrow="Research details" title={project.research.fullTitle}>
                <Research project={project} />
              </CaseSection>
            ) : null}

            {/* 12 Results */}
            <CaseSection id="results" index={n("results")} eyebrow="Results" title="Verified outcomes">
              {project.results.length ? (
                <RevealGroup as="ul" className="space-y-3">
                  {project.results.map((r) => (
                    <RevealItem as="li" key={r} className="flex gap-4 leading-relaxed text-ink-soft">
                      <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[var(--accent-ink)]" />
                      {r}
                    </RevealItem>
                  ))}
                </RevealGroup>
              ) : (
                <p className="text-muted-foreground">No quantitative results are claimed for this project.</p>
              )}
            </CaseSection>

            {/* 13 Lessons */}
            <CaseSection id="lessons" index={n("lessons")} eyebrow="Lessons" title="What it taught">
              <RevealGroup as="ol" className="grid gap-4 md:grid-cols-2">
                {project.lessons.map((l, i) => (
                  <RevealItem as="li" key={l} className="rounded-2xl border border-hairline p-6">
                    <span className="display text-3xl text-[var(--accent-ink)]">{String(i + 1).padStart(2, "0")}</span>
                    <p className="mt-3 leading-relaxed text-ink-soft">{l}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 14 Future */}
            <CaseSection id="future" index={n("future")} eyebrow="Future improvements" title="Where it goes next">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-dashed border-planned/50 px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-planned">
                <span aria-hidden className="size-2 rounded-full border border-dashed border-planned" />
                Planned / not built
              </p>
              <RevealGroup as="ul" className="space-y-3">
                {project.future.map((f) => (
                  <RevealItem as="li" key={f} className="flex gap-4 rounded-xl border border-dashed border-hairline p-4 leading-relaxed text-ink-soft">
                    <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full border border-dashed border-planned" />
                    {f}
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            {/* 15 Links + KAI */}
            <CaseSection
              id="links"
              index={n("links")}
              eyebrow={project.links.length ? "Links" : "Ask KAI"}
              title={project.links.length ? "See it for yourself" : "Questions about this project?"}
            >
              <div className="space-y-12">
                {project.links.length ? (
                  <LinkCards links={project.links} />
                ) : (
                  <p className="max-w-2xl rounded-2xl border border-dashed border-hairline p-5 text-sm leading-relaxed text-muted-foreground">
                    No public link: the source and deployment for this project are not publicly shared.
                  </p>
                )}
                <div className="relative overflow-hidden rounded-2xl border border-hairline bg-surface/50 p-6 md:p-10">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        "radial-gradient(60% 90% at 100% 0%, color-mix(in oklab, var(--project-accent) 14%, transparent), transparent 70%)",
                    }}
                  />
                  <div className="relative">
                    <p className="label-mono">Ask KAI</p>
                    <p className="display mt-3 max-w-2xl text-[clamp(1.7rem,3.2vw,2.5rem)] text-foreground">
                      Ask about {project.title}, answered from this case study.
                    </p>
                    <div className="mt-6">
                      <KaiPrompts prompts={project.kaiPrompts} projectSlug={project.slug} />
                    </div>
                    <div className="mt-6">
                      <AskKaiButton projectSlug={project.slug} projectTitle={project.title} />
                    </div>
                  </div>
                </div>
                {evidence.length ? (
                  <details className="group rounded-xl border border-hairline px-5 py-4 text-sm">
                    <summary className="label-mono cursor-pointer list-none marker:hidden [&::-webkit-details-marker]:hidden">
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden className="transition-transform group-open:rotate-90">›</span>
                        Evidence ({evidence.length} sources)
                      </span>
                    </summary>
                    <ul className="mt-4 space-y-1.5">
                      {evidence.map((s) => (
                        <li key={s} className="min-w-0">
                          <a
                            href={s}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all font-mono text-[0.72rem] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                          >
                            {s.replace(/^https?:\/\//, "")}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            </CaseSection>
          </div>
        </div>
      </div>

      <ProjectPager project={project} />
    </article>
  );
}

function Hero({ project }: { project: Project }) {
  const meta: { term: string; value: ReactNode }[] = [
    { term: "Year", value: project.year },
    { term: "Role", value: project.role.title },
    { term: "Team", value: teamShort(project) },
    { term: "Status", value: <ProjectStatusPill project={project} /> },
  ];

  return (
    <header className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]"
        style={{
          backgroundImage:
            "radial-gradient(50% 60% at 85% 10%, color-mix(in oklab, var(--project-accent) 12%, transparent), transparent 70%)",
        }}
      />
      <div className="container-x relative">
        <Reveal y={10}>
          <nav aria-label="Breadcrumb">
            <ol className="label-mono flex flex-wrap items-center gap-2">
              <li>
                <Link href="/projects" className="transition-colors hover:text-foreground">
                  Projects
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-foreground/80">
                {project.title}
              </li>
            </ol>
          </nav>
        </Reveal>

        <p className="label-mono mt-10 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span aria-hidden className="h-px w-8 bg-[var(--accent-ink)]" />
          {project.categories.map((c) => categoryLabels[c]).join(" / ")}
        </p>
        <RevealText
          as="h1"
          text={project.title}
          animateOnMount
          className="display mt-5 block max-w-6xl text-[clamp(3rem,9vw,8.5rem)] text-foreground"
        />
        <Reveal delay={0.25}>
          <p className="mt-6 max-w-3xl text-xl leading-snug text-ink-soft md:text-2xl">{project.tagline}</p>
        </Reveal>

        <Reveal delay={0.35}>
          <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline md:grid-cols-4">
            {meta.map((m) => (
              <div key={m.term} className="flex flex-col gap-2 bg-background p-4 md:p-5">
                <dt className="label-mono text-[0.62rem]">{m.term}</dt>
                <dd className="text-sm leading-snug text-foreground">{m.value}</dd>
              </div>
            ))}
          </dl>
          {project.recognition ? (
            <p className="mt-4 inline-flex items-start gap-2.5 rounded-xl border border-hairline px-4 py-3 text-sm text-foreground">
              <Award aria-hidden className="mt-0.5 size-4 shrink-0 text-[var(--accent-ink)]" />
              <span>
                <span className="sr-only">Recognition: </span>
                {project.recognition}
              </span>
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <LinkButtons links={project.links} />
            <AskKaiButton projectSlug={project.slug} projectTitle={project.title} />
          </div>
        </Reveal>

        <Reveal delay={0.2} className="mt-14 md:mt-20">
          <figure>
            <div
              className="relative overflow-hidden rounded-3xl border border-hairline bg-surface/50"
              style={{
                backgroundImage:
                  "radial-gradient(90% 70% at 50% 0%, color-mix(in oklab, var(--project-accent) 12%, transparent), transparent 70%)",
              }}
            >
              <ProjectVisual visual={project.visual} accent={project.accent} className="w-full" />
            </div>
            <figcaption className="mt-4 flex max-w-3xl gap-3 text-sm leading-relaxed text-muted-foreground">
              <span className="label-mono shrink-0 pt-0.5 text-[0.62rem]">Fig. 01</span>
              {project.visualCaption}
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </header>
  );
}

function DecisionPart({ term, text, accent = false }: { term: string; text: string; accent?: boolean }) {
  return (
    <div className="border-t border-hairline p-5 first:border-t-0 md:border-t-0 md:border-l md:p-6 md:first:border-l-0">
      <dt className={cn("label-mono text-[0.62rem]", accent && "text-[var(--accent-ink)]")}>{term}</dt>
      <dd className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</dd>
    </div>
  );
}

function Implementation({ project }: { project: Project }) {
  const groups = STATUS_ORDER.map((status) => ({
    status,
    features: project.features.filter((f) => f.status === status),
  })).filter((g) => g.features.length > 0);

  return (
    <div className="space-y-16">
      {/* Workflow stepper */}
      <div>
        <h3 className="label-mono">Workflow</h3>
        <RevealGroup as="ol" className="relative mt-6 space-y-0">
          {project.workflow.map((step, i) => (
            <RevealItem as="li" key={step.title} className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 pb-8 last:pb-0">
              {i < project.workflow.length - 1 ? (
                <span aria-hidden className="absolute left-[1.25rem] top-10 bottom-0 w-px -translate-x-1/2 bg-hairline" />
              ) : null}
              <span className="relative grid size-10 place-items-center rounded-full border border-hairline bg-background font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="pt-2">
                <h4 className="font-medium text-foreground">{step.title}</h4>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{step.detail}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>

      {/* Features grouped by honest status */}
      <div>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h3 className="label-mono">Features by status</h3>
          <ul aria-label="Feature count by status" className="flex flex-wrap gap-x-4 gap-y-1">
            {groups.map((g) => (
              <li key={g.status} className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-muted-foreground">
                <span className="text-foreground tabular-nums">{g.features.length}</span>{" "}
                {statusLabels[g.status].label}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 space-y-8">
          {groups.map((g) => (
            <section key={g.status} aria-label={`${statusLabels[g.status].label} features`}>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={g.status} />
                <p className="text-xs text-muted-foreground">{statusLabels[g.status].description}</p>
              </div>
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {g.features.map((f) => (
                  <li
                    key={f.title}
                    data-status={f.status}
                    className={cn(
                      "rounded-xl border p-5",
                      f.status === "planned" ? "border-dashed border-hairline" : "border-hairline bg-card/40",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-medium leading-snug text-foreground">{f.title}</h4>
                      <StatusBadge status={f.status} className="mt-px" />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {/* Code excerpts */}
      {project.snippets?.length ? (
        <div>
          <h3 className="label-mono">Code excerpts</h3>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Short excerpts adapted from the repository, simplified for reading. The path shows where each comes from.
          </p>
          <div className="mt-6 space-y-6">
            {project.snippets.map((s) => (
              <Reveal key={s.title}>
                <CodeBlock snippet={s} />
              </Reveal>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Research({ project }: { project: Project }) {
  const r = project.research;
  if (!r) return null;
  return (
    <div className="space-y-14">
      {/* Publication status: deliberately prominent. */}
      <Reveal>
        <div className="flex flex-col gap-3 rounded-2xl border border-planned/40 bg-planned/[0.06] p-5 md:flex-row md:items-center md:gap-5 md:p-6">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-dashed border-planned/60 px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-planned">
            <span aria-hidden className="size-2 rounded-full border border-dashed border-planned" />
            Publication status
          </span>
          <p className="text-sm leading-relaxed text-foreground md:text-base">{r.publicationStatus}</p>
        </div>
      </Reveal>

      <div>
        <h3 className="label-mono">Authors</h3>
        <ol className="mt-4 flex flex-wrap gap-2">
          {r.authors.map((a, i) => {
            const isFirst = i === 0;
            return (
              <li
                key={a.name}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm",
                  isFirst ? "border-[var(--accent-ink)] text-foreground" : "border-hairline text-ink-soft",
                )}
              >
                {a.name}
                {a.note ? <span className="ml-2 font-mono text-[0.64rem] uppercase tracking-[0.1em] text-muted-foreground">{a.note}</span> : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div>
        <h3 className="label-mono">Abstract</h3>
        <Reveal>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{r.abstract}</p>
        </Reveal>
      </div>

      <div>
        <h3 className="label-mono">Contributions</h3>
        <ol className="mt-4 space-y-3">
          {r.contributions.map((c, i) => (
            <li key={c} className="flex gap-4 leading-relaxed text-ink-soft">
              <span className="font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]">C{i + 1}</span>
              <span>{c}</span>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="label-mono">Method</h3>
        <dl className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline md:grid-cols-2">
          {r.method.map((m) => (
            <div key={m.name} className="bg-background p-5 md:p-6">
              <dt className="font-medium text-foreground">{m.name}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink-soft">{m.detail}</dd>
            </div>
          ))}
        </dl>
      </div>

      {r.equations.length ? (
        <div>
          <h3 className="sr-only">Equations</h3>
          <EquationFigure equations={r.equations} />
        </div>
      ) : null}

      <div>
        <h3 className="label-mono">Evaluation design</h3>
        <p className="mt-4 max-w-3xl leading-relaxed text-ink-soft">{r.evaluation}</p>
      </div>

      <div>
        <h3 className="label-mono">Limitations</h3>
        <ul className="mt-4 space-y-3">
          {r.limitations.map((l) => (
            <li key={l} className="flex gap-4 leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-2.5 h-px w-3 shrink-0 bg-muted-foreground" />
              {l}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

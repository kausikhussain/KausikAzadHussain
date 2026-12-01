import { ArrowRight, Check } from "lucide-react";
import { profile } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { ProjectVisual } from "@/components/projects/visuals";
import { cn } from "@/lib/utils";
import { CodeExcerpts, FeaturesByStatus, InteractiveDemo, LinksAndKai, NoResults, PlannedChip, pad } from "./blocks";
import { CaseSection } from "./case-section";
import type { EditionProps } from "./case-study";
import { CaseStudyToc } from "./case-study-toc";
import { mediaFor } from "./edition";
import { LaptopFrame, MediaTag, PhoneFrame } from "./media-frames";
import { ProductMediaRail } from "./product-media-rail";

const V = "product" as const;
const STORY_IDS = ["overview", "problem", "why-it-matters", "objectives", "role"];

/**
 * Product edition (web / full-stack apps): reads like the product's own site.
 * Split-screen story with a sticky device column, then full-bleed demo and architecture
 * stages, a spec sheet, decision cards, a horizontal workflow journey and a capture gallery.
 */
export function ProductEdition({ project, sections, n }: EditionProps) {
  const media = mediaFor(project.slug);
  const desktop = media.screenshots.filter((s) => s.device !== "mobile");
  const mobile = media.screenshots.filter((s) => s.device === "mobile");
  const gallery = [...desktop.slice(1), ...mobile];

  return (
    <div className="relative">
      <CaseStudyToc sections={sections} title={project.title} variant="bar" />

      {/* Part A: split screen. Story left, sticky device column right. */}
      <div className="container-wide">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
          <div className="min-w-0">
            <CaseSection id="overview" index={n("overview")} eyebrow="Overview" title="The product at a glance" variant={V} className="border-t-0">
              <Reveal>
                <p className="text-lg leading-relaxed text-foreground/90 md:text-xl md:leading-relaxed">{project.overview}</p>
              </Reveal>
              {/* Phones / tablets: the media column collapses into one inline frame. */}
              <div className="mt-10 lg:hidden">
                {desktop[0] ? (
                  <div className="relative">
                    <LaptopFrame asset={desktop[0]} className={cn(mobile[0] && "mr-[14%]")} />
                    {mobile[0] ? <PhoneFrame asset={mobile[0]} className="absolute -bottom-2 right-0 w-[28%]" /> : null}
                  </div>
                ) : (
                  <figure>
                    <div className="mat-frost overflow-hidden rounded-[1.5rem] p-2">
                      <div className="aspect-[4/3] overflow-hidden rounded-[1.1rem] bg-background/70">
                        <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} tag={false} className="h-full w-full" />
                      </div>
                    </div>
                    <figcaption className="mt-3">
                      <MediaTag illustration />
                    </figcaption>
                  </figure>
                )}
              </div>
            </CaseSection>

            <CaseSection id="problem" index={n("problem")} eyebrow="Problem" title="What needed solving" variant={V}>
              <Reveal className="relative">
                <span aria-hidden className="display absolute -left-1 -top-10 text-[7rem] leading-none text-[var(--project-accent)] opacity-40">
                  “
                </span>
                <p className="display relative text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.25] text-foreground">{project.problem}</p>
              </Reveal>
            </CaseSection>

            <CaseSection id="why-it-matters" index={n("why-it-matters")} eyebrow="Why it matters" title="Why it is worth building" variant={V}>
              <Reveal>
                <div className="mat-frost relative overflow-hidden rounded-2xl p-6 md:p-8">
                  <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[var(--project-accent)] shadow-[0_0_24px_var(--project-accent)]" />
                  <p className="text-lg leading-relaxed text-ink-soft">{project.whyItMatters}</p>
                </div>
              </Reveal>
            </CaseSection>

            <CaseSection id="objectives" index={n("objectives")} eyebrow="Objectives" title="What it set out to do" variant={V}>
              <RevealGroup as="ol" className="divide-y divide-hairline border-y border-hairline">
                {project.objectives.map((o, i) => (
                  <RevealItem as="li" key={o} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-4 py-5">
                    <span className="display-grotesk text-[1.6rem] text-[var(--accent-ink)]">{pad(i + 1)}</span>
                    <p className="leading-relaxed text-ink-soft">{o}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>

            <CaseSection id="role" index={n("role")} eyebrow="Role & contribution" title={project.role.title} variant={V}>
              <Reveal className="mat-frost rounded-2xl p-5 md:p-6">
                <p className="label-mono">Who built it</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{project.role.team}</p>
              </Reveal>
              <p className="label-mono mt-8">What {profile.shortName} did personally</p>
              <RevealGroup as="ul" className="mt-4 space-y-3">
                {project.role.contributions.map((c) => (
                  <RevealItem as="li" key={c} className="flex gap-4 border-b border-hairline pb-3 last:border-b-0">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--project-accent)] text-background">
                      <Check aria-hidden className="size-3.5" />
                    </span>
                    <p className="leading-relaxed text-foreground/90">{c}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </CaseSection>
          </div>

          <aside aria-label="Product media" className="hidden lg:block">
            <div className="sticky top-32 h-[calc(100svh-9rem)]">
              <ProductMediaRail project={project} desktop={desktop} mobile={mobile} sectionIds={STORY_IDS} />
            </div>
          </aside>
        </div>
      </div>

      {/* Full-bleed stage: interactive demo. */}
      <div className="relative mt-8 overflow-hidden border-y border-hairline">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 70% at 50% 100%, color-mix(in oklab, var(--project-accent) 14%, transparent), transparent 70%), linear-gradient(180deg, color-mix(in oklab, var(--surface) 60%, transparent), transparent)",
          }}
        />
        <div className="container-wide relative">
          <CaseSection
            id="demo"
            index={n("demo")}
            eyebrow="Interactive demonstration"
            title={<>Explore how it <em>works</em></>}
            lead="An explorable illustration of the core flow. Use its controls; nothing here is a capture of the real interface."
            variant={V}
            className="border-t-0"
          >
            <div className="mx-auto max-w-6xl">
              <InteractiveDemo project={project} variant={V} />
            </div>
          </CaseSection>
        </div>
      </div>

      {/* Full-bleed stage: architecture. */}
      <div className="container-wide">
        <CaseSection
          id="architecture"
          index={n("architecture")}
          eyebrow="Architecture"
          title="How the system fits together"
          lead={project.solution}
          variant={V}
          className="border-t-0"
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
      </div>

      <div className="container-x">
        {/* Spec sheet */}
        <CaseSection id="stack" index={n("stack")} eyebrow="Stack" title="The spec sheet" variant={V}>
          <dl className="overflow-hidden rounded-2xl border border-hairline">
            {project.stack.map((g, i) => (
              <div
                key={g.group}
                className={cn(
                  "grid gap-3 px-5 py-5 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8 md:px-7",
                  i > 0 && "border-t border-hairline",
                  i % 2 === 1 && "bg-surface/40",
                )}
              >
                <dt className="label-mono pt-1.5">{g.group}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((item) => (
                      <li key={item} className="rounded-full border border-hairline bg-background/50 px-3 py-1 text-sm text-foreground/90">
                        {item}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </CaseSection>

        {/* Decision cards */}
        <CaseSection id="decisions" index={n("decisions")} eyebrow="Key engineering decisions" title="Choices and their costs" variant={V}>
          <RevealGroup as="ol" className="grid gap-5 lg:grid-cols-2">
            {project.decisions.map((d, i) => (
              <RevealItem
                as="li"
                key={d.title}
                className="mat-frost flex flex-col overflow-hidden rounded-2xl lg:[&:last-child:nth-child(odd)]:col-span-2"
              >
                <div className="flex items-baseline gap-4 border-b border-hairline px-6 py-5">
                  <span className="display-grotesk text-xl text-[var(--accent-ink)]">D{pad(i + 1)}</span>
                  <h3 className="text-lg font-medium leading-snug text-foreground">{d.title}</h3>
                </div>
                <dl className="flex-1 space-y-4 px-6 py-5">
                  <div>
                    <dt className="label-mono text-[0.6rem]">Context</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d.context}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--project-accent)]/30 bg-[var(--project-accent)]/[0.05] p-4">
                    <dt className="label-mono text-[0.6rem] text-[var(--accent-ink)]">Choice</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-foreground/90">{d.choice}</dd>
                  </div>
                  <div>
                    <dt className="label-mono text-[0.6rem]">Tradeoff</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d.tradeoff}</dd>
                  </div>
                </dl>
              </RevealItem>
            ))}
          </RevealGroup>
        </CaseSection>

        {/* Implementation: journey + features + code + captures */}
        <CaseSection id="implementation" index={n("implementation")} eyebrow="Implementation" title="How it runs, and what is real" variant={V}>
          <div className="space-y-16">
            <div>
              <h3 className="label-mono">User journey</h3>
              <RevealGroup as="ol" className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {project.workflow.map((step, i) => (
                  <RevealItem as="li" key={step.title} className="relative rounded-2xl border border-hairline bg-card/40 p-6">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-foreground font-mono text-[0.68rem] tabular-nums text-background">
                        {pad(i + 1)}
                      </span>
                      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-[var(--project-accent)] to-transparent opacity-60" />
                    </div>
                    <h4 className="mt-5 font-medium text-foreground">{step.title}</h4>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.detail}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
            </div>
            <FeaturesByStatus project={project} variant={V} />
            <CodeExcerpts project={project} />
            {gallery.length ? (
              <div>
                <h3 className="label-mono">More live captures</h3>
                <ul className="mt-6 grid items-end gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {gallery.map((asset) => (
                    <li key={asset.src} className={cn(asset.device === "mobile" && "mx-auto w-[60%]")}>
                      {asset.device === "mobile" ? <PhoneFrame asset={asset} tag /> : <LaptopFrame asset={asset} />}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </CaseSection>

        <CaseSection id="challenges" index={n("challenges")} eyebrow="Challenges → Solutions" title="Problems met along the way" variant={V}>
          <RevealGroup as="ol" className="space-y-4">
            {project.challenges.map((c, i) => (
              <RevealItem
                as="li"
                key={c.problem}
                className="grid overflow-hidden rounded-2xl border border-hairline md:grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)]"
              >
                <div className="p-6">
                  <p className="label-mono text-[0.6rem]">Challenge {pad(i + 1)}</p>
                  <p className="mt-2 leading-relaxed text-foreground/90">{c.problem}</p>
                </div>
                <div aria-hidden className="hidden place-items-center border-x border-hairline md:grid">
                  <ArrowRight className="size-4 text-[var(--accent-ink)]" />
                </div>
                <div className="border-t border-hairline bg-[var(--project-accent)]/[0.04] p-6 md:border-t-0">
                  <p className="label-mono text-[0.6rem] text-[var(--accent-ink)]">Solution</p>
                  <p className="mt-2 leading-relaxed text-ink-soft">{c.solution}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </CaseSection>

        <CaseSection id="results" index={n("results")} eyebrow="Results" title="Verified outcomes" variant={V}>
          {project.results.length ? (
            <RevealGroup as="ul" className="grid gap-3 md:grid-cols-2">
              {project.results.map((r) => (
                <RevealItem as="li" key={r} className="flex gap-4 rounded-2xl border border-hairline p-5 leading-relaxed text-ink-soft">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />
                  {r}
                </RevealItem>
              ))}
            </RevealGroup>
          ) : (
            <NoResults />
          )}
        </CaseSection>

        <CaseSection id="lessons" index={n("lessons")} eyebrow="Lessons" title="What it taught" variant={V}>
          <RevealGroup as="ol" className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            {project.lessons.map((l, i) => (
              <RevealItem as="li" key={l} className="border-t border-hairline pt-5">
                <span className="display text-4xl italic text-[var(--accent-ink)]">{pad(i + 1)}</span>
                <p className="display mt-3 text-[1.35rem] leading-[1.35] text-foreground/90">{l}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </CaseSection>

        <CaseSection id="future" index={n("future")} eyebrow="Future improvements" title="Where it goes next" variant={V}>
          <PlannedChip />
          <RevealGroup as="ul" className="grid gap-3 md:grid-cols-2">
            {project.future.map((f) => (
              <RevealItem as="li" key={f} className="flex gap-4 rounded-xl border border-dashed border-hairline p-5 leading-relaxed text-ink-soft">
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
          title={project.links.length ? "See it for yourself" : "Questions about this project?"}
          variant={V}
        >
          <LinksAndKai project={project} variant={V} />
        </CaseSection>
      </div>
    </div>
  );
}

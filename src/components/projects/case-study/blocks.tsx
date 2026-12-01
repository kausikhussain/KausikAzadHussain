import { statusLabels, type Project } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ProjectVisual } from "@/components/projects/visuals";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { StatusBadge } from "@/components/projects/status-badge";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";
import { evidenceSources, featureGroups, type Edition } from "./edition";
import { KaiPrompts } from "./kai-prompts";
import { MediaTag } from "./media-frames";
import { LinkCards } from "./project-links";

export const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Features grouped by honest status (implemented → prototype → simulated → planned), with a
 * count summary. Every feature carries its own `StatusBadge`; planned ones are dashed.
 */
export function FeaturesByStatus({ project, variant }: { project: Project; variant: Edition }) {
  const groups = featureGroups(project);
  const total = project.features.length;
  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h3 className={cn(variant === "systems" ? "font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground" : "label-mono")}>
          Features by status
        </h3>
        <ul aria-label="Feature count by status" className="flex flex-wrap gap-x-4 gap-y-1">
          {groups.map((g) => (
            <li key={g.status} className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-muted-foreground">
              <span className="text-foreground tabular-nums">{g.features.length}</span> {statusLabels[g.status].label}
            </li>
          ))}
        </ul>
      </div>
      {/* Proportion bar: how much of the project is built vs simulated vs planned. */}
      <div aria-hidden className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-hairline">
        {groups.map((g) => (
          <span
            key={g.status}
            className={cn(
              "h-full",
              g.status === "implemented" && "bg-success",
              g.status === "prototype" && "bg-signal-2",
              g.status === "simulated" && "bg-warning",
              g.status === "planned" && "bg-planned/50",
            )}
            style={{ width: `${(g.features.length / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-8 space-y-10">
        {groups.map((g) => (
          <section key={g.status} aria-label={`${statusLabels[g.status].label} features`}>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={g.status} />
              <p className="text-xs text-muted-foreground">{statusLabels[g.status].description}</p>
            </div>
            {variant === "systems" ? (
              <ul className="mt-4 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-background/40">
                {g.features.map((f) => (
                  <li
                    key={f.title}
                    data-status={f.status}
                    className={cn(
                      "grid gap-2 px-5 py-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto] md:items-start md:gap-6",
                      f.status === "planned" && "bg-[repeating-linear-gradient(135deg,transparent_0_10px,color-mix(in_oklab,var(--planned)_5%,transparent)_10px_11px)]",
                    )}
                  >
                    <h4 className="font-medium leading-snug text-foreground">{f.title}</h4>
                    <p className="text-sm leading-relaxed text-ink-soft">{f.detail}</p>
                    <StatusBadge status={f.status} className="w-fit" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className={cn("mt-4 grid gap-3", variant === "research" ? "md:grid-cols-1" : "md:grid-cols-2")}>
                {g.features.map((f) => (
                  <li
                    key={f.title}
                    data-status={f.status}
                    className={cn(
                      "rounded-xl border p-5",
                      f.status === "planned" ? "border-dashed border-hairline" : "border-hairline bg-card/50",
                      variant === "product" && f.status !== "planned" && "mat-frost",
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
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export function CodeExcerpts({ project }: { project: Project }) {
  if (!project.snippets?.length) return null;
  return (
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
  );
}

/** Numbered workflow (product and research editions; systems uses the scrollytelling stage). */
export function WorkflowSteps({ project, variant }: { project: Project; variant: Edition }) {
  return (
    <div>
      <h3 className="label-mono">Workflow</h3>
      <RevealGroup as="ol" className="relative mt-6">
        {project.workflow.map((step, i) => (
          <RevealItem as="li" key={step.title} className="relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4 pb-8 last:pb-0">
            {i < project.workflow.length - 1 ? (
              <span aria-hidden className="absolute left-[1.375rem] top-11 bottom-0 w-px -translate-x-1/2 bg-gradient-to-b from-[var(--accent-ink)] to-hairline opacity-60" />
            ) : null}
            <span
              className={cn(
                "relative grid size-11 place-items-center font-mono text-[0.7rem] tabular-nums text-[var(--accent-ink)]",
                variant === "research" ? "rounded-sm border border-foreground/20 bg-background" : "mat-brushed rounded-full",
              )}
            >
              {pad(i + 1)}
            </span>
            <div className="pt-2.5">
              <h4 className="font-medium text-foreground">{step.title}</h4>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{step.detail}</p>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>
    </div>
  );
}

/**
 * Interactive demonstration: the project's live, explorable illustration (buttons, tooltips),
 * framed per edition and always captioned as illustrative.
 */
export function InteractiveDemo({ project, variant }: { project: Project; variant: Edition }) {
  return (
    <Reveal>
      <figure>
        <div
          className={cn(
            "relative overflow-hidden",
            variant === "product" && "mat-frost rounded-[1.75rem] p-2 md:p-3",
            variant === "systems" && "mat-brushed rounded-2xl p-1.5",
            variant === "research" && "rounded-sm border border-foreground/20 bg-background/60 p-1",
          )}
        >
          <div
            className={cn(
              "relative overflow-hidden",
              variant === "product" && "rounded-[1.25rem] bg-background/70",
              variant === "systems" && "rounded-xl bg-background/80",
            )}
            style={{
              backgroundImage:
                "radial-gradient(90% 70% at 50% 0%, color-mix(in oklab, var(--project-accent) 12%, transparent), transparent 70%)",
            }}
          >
            {variant === "systems" ? (
              <div aria-hidden className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
                <span className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-[var(--project-accent)] shadow-[0_0_8px_var(--project-accent)]" />
                  Simulation console
                </span>
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Illustrative</span>
              </div>
            ) : null}
            <ProjectVisual visual={project.visual} accent={project.accent} className="w-full" />
          </div>
        </div>
        <figcaption className="mt-4 flex max-w-3xl flex-col gap-3 text-sm leading-relaxed text-muted-foreground sm:flex-row sm:items-start">
          <MediaTag illustration className="w-fit shrink-0" />
          <span>{project.visualCaption}</span>
        </figcaption>
      </figure>
    </Reveal>
  );
}

/** Closing chapter: public links (or an explicit "No public link"), KAI and the evidence list. */
export function LinksAndKai({ project, variant }: { project: Project; variant: Edition }) {
  const evidence = evidenceSources(project);
  return (
    <div className="space-y-10">
      {project.links.length ? (
        <LinkCards links={project.links} />
      ) : (
        <p className="max-w-2xl rounded-2xl border border-dashed border-hairline p-5 text-sm leading-relaxed text-muted-foreground">
          No public link: the source and deployment for this project are not publicly shared.
        </p>
      )}
      <div
        className={cn(
          "relative overflow-hidden p-6 md:p-10",
          variant === "systems" ? "mat-brushed rounded-2xl" : variant === "research" ? "rounded-sm border border-foreground/15 bg-surface/40" : "mat-frost rounded-[1.75rem]",
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(60% 90% at 100% 0%, color-mix(in oklab, var(--project-accent) 16%, transparent), transparent 70%)",
          }}
        />
        <div
          aria-hidden
          className="display-grotesk text-outline pointer-events-none absolute -bottom-6 -right-2 select-none text-[clamp(5rem,12vw,10rem)] leading-none opacity-40"
        >
          KAI
        </div>
        <div className="relative">
          <p className="label-mono">Ask KAI</p>
          <p className="display mt-3 max-w-2xl text-[clamp(1.7rem,3.2vw,2.6rem)] text-foreground">
            Ask about {project.title}, <em>answered from this case study</em>.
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
            <span className="inline-flex min-h-6 items-center gap-2">
              <span aria-hidden className="transition-transform group-open:rotate-90">
                ›
              </span>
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
  );
}

/** "Planned / not built" chip used above future work in every edition. */
export function PlannedChip() {
  return (
    <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-dashed border-planned/50 px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-planned">
      <span aria-hidden className="size-2 rounded-full border border-dashed border-planned" />
      Planned / not built
    </p>
  );
}

export function NoResults() {
  return <p className="text-muted-foreground">No quantitative results are claimed for this project.</p>;
}

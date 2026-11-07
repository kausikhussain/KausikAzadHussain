import type { Metadata } from "next";
import { profile, projects, statusLabels, type FeatureStatus } from "@/content";
import { Reveal, RevealGroup, RevealItem, RevealText } from "@/components/motion/reveal";
import { ProjectFilter } from "@/components/projects/project-filter";
import { StatusBadge } from "@/components/projects/status-badge";

export const metadata: Metadata = {
  title: "Projects",
  description: `Every project by ${profile.name}: AI systems, real-time apps, research and web work, each with an honest status for every feature.`,
  alternates: { canonical: "/projects" },
  openGraph: {
    title: `Projects · ${profile.name}`,
    description: `Case studies by ${profile.name}, filterable by category.`,
    url: "/projects",
  },
};

const STATUSES = Object.keys(statusLabels) as FeatureStatus[];

/** Static index of all case studies. Filtering happens client-side, so the page stays fully static. */
export default function ProjectsPage() {
  const count = String(projects.length).padStart(2, "0");
  return (
    <div className="container-x pt-32 pb-24 md:pt-40 md:pb-36">
      <header className="grid gap-10 border-b border-hairline pb-12 md:pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end lg:gap-16">
        <div>
          <Reveal y={10}>
            <p className="label-mono flex items-center gap-3">
              <span className="text-signal">Index</span>
              <span aria-hidden className="h-px w-8 bg-hairline" />
              <span>All projects</span>
            </p>
          </Reveal>
          <div className="mt-6 flex items-start gap-4">
            <RevealText
              as="h1"
              text="Work"
              animateOnMount
              className="display block text-[clamp(4.5rem,16vw,12rem)] text-foreground"
            />
            <p className="mt-[1.4em] font-mono text-sm tracking-[0.1em] text-muted-foreground md:mt-[2.2em] md:text-base">
              <span aria-hidden>({count})</span>
              <span className="sr-only">{projects.length} projects</span>
            </p>
          </div>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft md:text-xl">
              AI systems, real-time apps, research and client work. Each case study separates what is built from what is
              simulated or still planned, and says who built what.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.3}>
          <section aria-labelledby="status-legend-title" className="rounded-2xl border border-hairline bg-surface/50 p-5 md:p-6">
            <h2 id="status-legend-title" className="label-mono">
              How features are labelled
            </h2>
            <RevealGroup as="ul" className="mt-4 space-y-3">
              {STATUSES.map((s) => (
                <RevealItem as="li" key={s} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-3">
                  {/* Badge is visual only here; the label is repeated as text so it is announced once. */}
                  <span aria-hidden>
                    <StatusBadge status={s} className="w-fit" />
                  </span>
                  <span className="text-sm leading-snug text-muted-foreground">
                    <span className="sr-only">{statusLabels[s].label}: </span>
                    {statusLabels[s].description}
                  </span>
                </RevealItem>
              ))}
            </RevealGroup>
          </section>
        </Reveal>
      </header>

      <div className="pt-12 md:pt-16">
        <h2 className="sr-only">Projects</h2>
        <ProjectFilter projects={projects} />
      </div>
    </div>
  );
}

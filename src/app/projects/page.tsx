import type { Metadata } from "next";
import { profile, projects, statusLabels, type FeatureStatus } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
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

/** Static archive of all case studies. Filtering happens client-side, so the page stays fully static. */
export default function ProjectsPage() {
  const count = String(projects.length).padStart(2, "0");
  const years = projects.map((p) => Number(p.year.slice(0, 4)));
  return (
    <div className="relative overflow-hidden pb-24 md:pb-36">
      {/* Atmosphere: cobalt / violet light pooled behind the heading. */}
      <div aria-hidden className="atmosphere pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh] [--x:78%] [--y:18%]" />
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[90vh] opacity-40 [mask-image:radial-gradient(80%_70%_at_60%_20%,black,transparent)]"
      />

      <header className="container-wide relative pt-28 md:pt-36">
        <Reveal y={10}>
          <p className="label-mono flex flex-wrap items-center gap-3">
            <span className="text-signal">Index</span>
            <span aria-hidden className="h-px w-8 bg-hairline" />
            <span>
              {count} case studies · {Math.min(...years)}–{String(Math.max(...years)).slice(-2)}
            </span>
          </p>
        </Reveal>

        <h1 className="relative mt-6" aria-label="Projects archive">
          <span aria-hidden className="display-grotesk text-metal block text-[clamp(4.2rem,17vw,17rem)]">
            Work
          </span>
          <span
            aria-hidden
            className="display-grotesk text-outline -mt-[0.12em] block text-right text-[clamp(3.2rem,12.5vw,12.5rem)] md:pr-[4vw]"
          >
            Archive
          </span>
          <sup aria-hidden className="absolute right-0 top-3 font-mono text-sm tracking-[0.1em] text-muted-foreground md:top-8 md:text-base">
            ({count})
          </sup>
        </h1>

        <div className="mt-10 grid gap-10 border-t border-hairline pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-20">
          <Reveal delay={0.15}>
            <p className="display max-w-3xl text-[clamp(1.6rem,2.8vw,2.5rem)] leading-[1.15] text-foreground">
              AI systems, real-time apps, research and client work. Each case study separates what is <em>built</em> from
              what is simulated or still planned, and says who built what.
            </p>
          </Reveal>

          <Reveal delay={0.25}>
            <section aria-labelledby="status-legend-title" className="mat-frost rounded-2xl p-5 md:p-6">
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
        </div>
      </header>

      <div className="container-wide pt-14 md:pt-20">
        <h2 className="sr-only">Projects</h2>
        <ProjectFilter projects={projects} />
      </div>
    </div>
  );
}

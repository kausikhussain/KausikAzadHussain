import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { projects, type Project } from "@/content";
import { cn } from "@/lib/utils";

/** Previous / next case study (wrapping around), with large display titles. */
export function ProjectPager({ project }: { project: Project }) {
  const i = projects.findIndex((p) => p.slug === project.slug);
  if (i === -1 || projects.length < 2) return null;
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  return (
    <nav aria-label="More case studies" className="border-t border-hairline">
      <div className="container-x grid md:grid-cols-2">
        <PagerLink project={prev} direction="prev" />
        <PagerLink project={next} direction="next" />
      </div>
    </nav>
  );
}

function PagerLink({ project, direction }: { project: Project; direction: "prev" | "next" }) {
  const isNext = direction === "next";
  return (
    <Link
      href={`/projects/${project.slug}`}
      rel={isNext ? "next" : "prev"}
      style={{ "--pager-accent": project.accent } as CSSProperties}
      className={cn(
        "group relative flex flex-col gap-4 overflow-hidden py-12 md:py-20",
        isNext ? "border-t border-hairline md:border-t-0 md:border-l md:pl-12 md:text-right md:items-end" : "md:pr-12",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0 h-px w-0 bg-[var(--pager-accent)] transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:w-1/2 group-focus-visible:w-1/2",
          isNext ? "right-0" : "left-0",
        )}
      />
      <span className="label-mono flex items-center gap-2">
        {isNext ? null : <ArrowLeft aria-hidden className="size-3.5 transition-transform duration-500 group-hover:-translate-x-1" />}
        {isNext ? "Next project" : "Previous project"}
        {isNext ? <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 group-hover:translate-x-1" /> : null}
      </span>
      <span
        className={cn(
          "display text-[clamp(2.2rem,5vw,4rem)] text-foreground transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isNext ? "group-hover:-translate-x-1.5" : "group-hover:translate-x-1.5",
        )}
      >
        {project.title}
      </span>
      <span className="max-w-md text-sm leading-relaxed text-muted-foreground">{project.tagline}</span>
    </Link>
  );
}

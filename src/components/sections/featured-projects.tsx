"use client";

import { useRef } from "react";
import { featuredProjects, projects, type Project } from "@/content";
import { cn } from "@/lib/utils";
import { MoreWorkPanel, OpeningPanel, ShowcaseProgress } from "@/components/showcase/bookends";
import { GenericComposition, SHOWCASE_COMPOSITIONS } from "@/components/showcase/compositions";
import { useHorizontalShowcase, useShowcaseScroll } from "@/components/showcase/use-showcase";

const SECTION_INDEX = "03";
const HEADING_ID = "projects-title";

/**
 * Section 03 — Featured projects: a cinematic product showcase.
 *
 * Desktop / tablet landscape (motion allowed): a pinned horizontal story. An opening
 * "SELECTED WORK" panel, one deliberately different full-viewport composition per featured
 * project, then a "More work" rail. GSAP ScrollTrigger pins the stage and scrubs the track;
 * layers marked `data-depth` drift for parallax; a HUD shows progress 01–05.
 *
 * Phones, portrait tablets, short windows and reduced motion: the same compositions stacked
 * vertically, never pinned, never wider than the viewport. The server always renders the
 * stacked tree; the client upgrades after hydration (see `useHorizontalShowcase`).
 *
 * DOM order = visual order, so keyboard users tab through every link left to right; focus
 * inside a panel scrolls the pinned track to it.
 */
export function FeaturedProjects() {
  const featured: Project[] = featuredProjects;
  const featuredSlugs = new Set(featured.map((p) => p.slug));
  const rest: Project[] = projects.filter((p: Project) => !featuredSlugs.has(p.slug));

  const horizontal = useHorizontalShowcase();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const goTo = useShowcaseScroll({ rootRef, stageRef, trackRef, horizontal });

  return (
    <section
      ref={rootRef}
      id="projects"
      aria-labelledby={HEADING_ID}
      data-mode={horizontal ? "horizontal" : "stacked"}
      className="relative scroll-mt-20 bg-background/80"
    >
      <div ref={stageRef} className={cn("relative", horizontal && "h-svh overflow-clip")}>
        <div
          ref={trackRef}
          className={cn("relative", horizontal ? "flex h-full w-max flex-nowrap will-change-transform" : "flex flex-col")}
        >
          <OpeningPanel featured={featured} horizontal={horizontal} headingId={HEADING_ID} sectionIndex={SECTION_INDEX} />
          {featured.map((project, i) => {
            const Composition = SHOWCASE_COMPOSITIONS[project.slug] ?? GenericComposition;
            return <Composition key={project.slug} project={project} index={i} horizontal={horizontal} />;
          })}
          {rest.length > 0 ? <MoreWorkPanel rest={rest} startIndex={featured.length} horizontal={horizontal} /> : null}
        </div>
        {horizontal ? <ShowcaseProgress featured={featured} sectionIndex={SECTION_INDEX} onSelect={goTo} /> : null}
      </div>
    </section>
  );
}

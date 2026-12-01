import type { CSSProperties } from "react";
import type { Project } from "@/content";
import { cn } from "@/lib/utils";
import type { CaseSectionMeta } from "./case-section";
import { CaseIntro } from "./case-intro";
import { projectEdition } from "./edition";
import { ProductEdition } from "./edition-product";
import { ResearchEdition } from "./edition-research";
import { SystemsEdition } from "./edition-systems";
import { ProjectPager } from "./project-pager";

/**
 * Narrative order of the case study, shared by every edition and the table of contents.
 * Research appears only when the project has it.
 */
export function caseSections(project: Project): CaseSectionMeta[] {
  const all: (CaseSectionMeta | null)[] = [
    { id: "overview", label: "Overview" },
    { id: "problem", label: "Problem" },
    { id: "why-it-matters", label: "Why it matters" },
    { id: "objectives", label: "Objectives" },
    { id: "role", label: "Role & contribution" },
    { id: "demo", label: "Interactive demo" },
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

/** Props every edition receives. `n(id)` is the chapter number shown in headers and the TOC. */
export interface EditionProps {
  project: Project;
  sections: CaseSectionMeta[];
  n: (id: string) => number;
}

/**
 * A case study: full-screen intro, then one of three editions (product / systems / research),
 * each with its own composition but the same narrative and honesty features, then the pager.
 */
export function CaseStudy({ project }: { project: Project }) {
  const edition = projectEdition(project);
  const sections = caseSections(project);
  const n = (id: string) => sections.findIndex((s) => s.id === id) + 1;
  const style = { "--project-accent": project.accent } as CSSProperties;
  const props: EditionProps = { project, sections, n };

  return (
    <article
      style={style}
      data-edition={edition}
      className={cn(
        "relative [--accent-ink:color-mix(in_oklab,var(--project-accent)_50%,var(--foreground))] dark:[--accent-ink:var(--project-accent)]",
      )}
    >
      <CaseIntro project={project} edition={edition} />
      {edition === "product" ? <ProductEdition {...props} /> : null}
      {edition === "systems" ? <SystemsEdition {...props} /> : null}
      {edition === "research" ? <ResearchEdition {...props} /> : null}
      <ProjectPager project={project} />
    </article>
  );
}

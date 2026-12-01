import { getProject, skillClusters, skillDomains, type SkillCluster, type SkillDomain } from "@/content";

/**
 * Pure derivations for the Expertise "technology universe".
 * Everything is computed from `skillDomains` + `skillClusters`; nothing here adds a claim.
 */

export type Depth = SkillCluster["skills"][number]["depth"];

export const DEPTH_ORDER: Depth[] = ["core", "working", "familiar"];

/** Honest depth markers (mirrors the definitions documented in src/content/skills.ts). Never percentages. */
export const DEPTH_INFO: Record<Depth, { label: string; description: string; rank: number }> = {
  core: { label: "Core", description: "Used substantially across several shipped projects", rank: 3 },
  working: { label: "Working", description: "Used in at least one real project; comfortable building with it", rank: 2 },
  familiar: { label: "Familiar", description: "Studied or used lightly; would ramp up quickly", rank: 1 },
};

export interface ProjectRef {
  slug: string;
  title: string;
}

export interface Technology {
  name: string;
  depth: Depth;
  /** Case studies where this technology is evidenced (only slugs that resolve). */
  projects: ProjectRef[];
}

export interface DomainSystem {
  id: string;
  label: string;
  tagline: string;
  index: number;
  /** CSS colour (design token) used for this system's planet and moons. */
  color: string;
  technologies: Technology[];
  byDepth: Record<Depth, Technology[]>;
  /** Curated case studies that evidence the domain (from `skillDomains[].projects`). */
  projects: ProjectRef[];
}

export interface DomainLink {
  a: number;
  b: number;
  /** Technologies that appear in both domains. */
  sharedTech: string[];
  /** Case studies listed by both domains. */
  sharedProjects: ProjectRef[];
}

/** One token per domain; theme-aware via CSS variables. */
const DOMAIN_COLORS: Record<string, string> = {
  "ai-ml": "var(--signal)",
  creative: "var(--warm)",
  fullstack: "var(--cobalt)",
  distributed: "var(--silver)",
  research: "var(--violet)",
};
const FALLBACK_COLORS = ["var(--signal)", "var(--warm)", "var(--cobalt)", "var(--silver)", "var(--violet)"];

function resolveProjects(slugs: readonly string[] | undefined): ProjectRef[] {
  const out: ProjectRef[] = [];
  for (const slug of slugs ?? []) {
    const project = getProject(slug);
    if (project && !out.some((p) => p.slug === slug)) out.push({ slug, title: project.title });
  }
  return out;
}

/** Union of the domain's cluster skills, de-duplicated by name (deepest depth wins, projects merged). */
function technologiesFor(domain: SkillDomain, clusters: SkillCluster[]): Technology[] {
  const map = new Map<string, { depth: Depth; slugs: Set<string> }>();
  for (const clusterId of domain.clusters) {
    const cluster = clusters.find((c) => c.id === clusterId);
    if (!cluster) continue;
    for (const skill of cluster.skills) {
      const existing = map.get(skill.name);
      if (!existing) {
        map.set(skill.name, { depth: skill.depth, slugs: new Set(skill.projects ?? []) });
      } else {
        if (DEPTH_INFO[skill.depth].rank > DEPTH_INFO[existing.depth].rank) existing.depth = skill.depth;
        for (const slug of skill.projects ?? []) existing.slugs.add(slug);
      }
    }
  }
  return [...map.entries()]
    .map(([name, { depth, slugs }]) => ({ name, depth, projects: resolveProjects([...slugs]) }))
    .sort((x, y) => DEPTH_INFO[y.depth].rank - DEPTH_INFO[x.depth].rank);
}

export function buildUniverse(domains: SkillDomain[] = skillDomains, clusters: SkillCluster[] = skillClusters) {
  const systems: DomainSystem[] = domains.map((domain, index) => {
    const technologies = technologiesFor(domain, clusters);
    const byDepth = { core: [], working: [], familiar: [] } as Record<Depth, Technology[]>;
    for (const tech of technologies) byDepth[tech.depth].push(tech);
    return {
      id: domain.id,
      label: domain.label,
      tagline: domain.tagline,
      index,
      color: DOMAIN_COLORS[domain.id] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length],
      technologies,
      byDepth,
      projects: resolveProjects(domain.projects),
    };
  });

  const links: DomainLink[] = [];
  for (let a = 0; a < systems.length; a++) {
    for (let b = a + 1; b < systems.length; b++) {
      const namesB = new Set(systems[b].technologies.map((t) => t.name));
      const sharedTech = systems[a].technologies.filter((t) => namesB.has(t.name)).map((t) => t.name);
      const slugsB = new Set(systems[b].projects.map((p) => p.slug));
      const sharedProjects = systems[a].projects.filter((p) => slugsB.has(p.slug));
      if (sharedTech.length || sharedProjects.length) links.push({ a, b, sharedTech, sharedProjects });
    }
  }

  /** Technology name → indices of the domains that contain it. */
  const techDomains = new Map<string, number[]>();
  for (const system of systems) {
    for (const tech of system.technologies) {
      techDomains.set(tech.name, [...(techDomains.get(tech.name) ?? []), system.index]);
    }
  }

  const technologyCount = techDomains.size;
  const caseStudyCount = new Set(
    systems.flatMap((s) => [...s.projects, ...s.technologies.flatMap((t) => t.projects)].map((p) => p.slug)),
  ).size;

  return { systems, links, techDomains, technologyCount, caseStudyCount };
}

export type Universe = ReturnType<typeof buildUniverse>;

/** Links touching a domain, with the "other" end resolved. */
export function connectionsOf(universe: Universe, index: number) {
  return universe.links
    .filter((l) => l.a === index || l.b === index)
    .map((l) => ({ ...l, other: l.a === index ? l.b : l.a }));
}

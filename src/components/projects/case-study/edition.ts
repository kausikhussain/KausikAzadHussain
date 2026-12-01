import { projectMedia, type FeatureStatus, type MediaAsset, type Project, type ProjectMedia } from "@/content";

/**
 * Case-study "editions": three distinct art directions, derived from content in code (no
 * content field). Each edition still tells the full narrative, in its own composition.
 *
 *  - research: a scientific plate (projects with a manuscript).
 *  - systems:  a dark control room (systems projects that are not primarily web apps).
 *  - product:  a product site with real screenshots in device frames (everything else).
 */
export type Edition = "product" | "systems" | "research";

export function projectEdition(project: Project): Edition {
  if (project.research || project.categories.includes("research")) return "research";
  if (project.categories.includes("systems") && !project.categories.includes("web")) return "systems";
  return "product";
}

export const EDITION_LABEL: Record<Edition, string> = {
  product: "Product edition",
  systems: "Systems edition",
  research: "Research edition",
};

/** Feature groups in reading order: what exists first, what is only planned last. */
export const STATUS_ORDER: FeatureStatus[] = ["implemented", "prototype", "simulated", "planned"];

export function featureGroups(project: Project) {
  return STATUS_ORDER.map((status) => ({
    status,
    features: project.features.filter((f) => f.status === status),
  })).filter((g) => g.features.length > 0);
}

const isUrl = (s: string) => /^https?:\/\//i.test(s);
export const evidenceSources = (project: Project) => project.sources.filter(isUrl);

/** Short, factual team descriptor for the intro metadata rail (the full statement is in "Role"). */
export function teamShort(project: Project): string {
  if (/^solo/i.test(project.role.team.trim())) return "Solo project";
  if (project.research) return `${project.research.authors.length}-author manuscript`;
  return "Team project";
}

/** Zam Zam captures are on a privacy hold: never show its screenshots, even if they exist. */
const SCREENSHOT_HOLD = new Set(["zam-zam-traders"]);

const EMPTY: ProjectMedia = { screenshots: [], artwork: [] };

/**
 * Media for a project, with the privacy hold applied. Always returns arrays, so callers can
 * degrade to `ProjectVisual` when nothing has been produced yet.
 */
export function mediaFor(slug: string): ProjectMedia {
  const m = projectMedia[slug] ?? EMPTY;
  if (!SCREENSHOT_HOLD.has(slug)) return { cover: m.cover, screenshots: m.screenshots ?? [], artwork: m.artwork ?? [] };
  return {
    cover: m.cover?.kind === "screenshot" ? undefined : m.cover,
    screenshots: [],
    artwork: m.artwork ?? [],
  };
}

/** "Live capture · host · 4 Nov 2026" or "Illustration": the honesty label for any asset. */
export function mediaLabel(asset: MediaAsset): string {
  if (asset.kind === "artwork") return "Illustration";
  const parts = ["Live capture"];
  if (asset.capturedFrom) {
    try {
      parts.push(new URL(asset.capturedFrom).host.replace(/^www\./, ""));
    } catch {
      parts.push(asset.capturedFrom);
    }
  }
  if (asset.capturedAt) {
    const d = new Date(asset.capturedAt);
    if (!Number.isNaN(d.getTime())) {
      parts.push(d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }));
    }
  }
  return parts.join(" · ");
}

/* -------------------------------------------------------------------------- */
/*  Workflow → architecture nodes (for the Systems scrollytelling)            */
/* -------------------------------------------------------------------------- */

const STOP = new Set(
  "the and for with from into that this then each every its are was were has have been one two all any per via not but out its own than when what which who how why can may more most only also over under onto use uses used step".split(
    " ",
  ),
);

function stem(t: string): string {
  if (t.length > 4 && t.endsWith("ies")) return `${t.slice(0, -3)}y`;
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

function tokens(text: string): string[] {
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map(stem);
}

/**
 * For each workflow step, the architecture nodes it most plausibly involves: nodes whose
 * label / subtitle / id share the most words with the step. Steps with no match fall back to
 * a left-to-right sweep across the diagram, so every step lights something up.
 */
export function workflowNodeMap(project: Project): string[][] {
  const nodes = project.architecture.nodes;
  const steps = project.workflow;
  const byX = [...nodes].sort((a, b) => a.x - b.x || a.y - b.y);
  const nodeTokens = nodes.map((n) => new Set(tokens(`${n.label} ${n.sub ?? ""} ${n.id}`)));

  return steps.map((step, i) => {
    const titleTokens = new Set(tokens(step.title));
    const stepTokens = new Set([...titleTokens, ...tokens(step.detail)]);
    const scored = nodes
      .map((n, j) => {
        let score = 0;
        for (const t of nodeTokens[j]) {
          if (titleTokens.has(t)) score += 2;
          else if (stepTokens.has(t)) score += 1;
        }
        return { id: n.id, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);
    if (scored.length) {
      const best = scored[0].score;
      return scored.filter((s) => s.score >= Math.max(1, best * 0.5)).slice(0, 4).map((s) => s.id);
    }
    const per = byX.length / Math.max(1, steps.length);
    const from = Math.floor(i * per);
    const to = Math.max(from + 1, Math.floor((i + 1) * per));
    return byX.slice(from, to).map((n) => n.id);
  });
}

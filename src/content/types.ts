/**
 * Content contract for the whole site.
 *
 * Every fact rendered on the site — and every fact KAI is allowed to state —
 * comes from objects typed here and exported from `src/content`.
 * Components, 3D scenes, animation code and the AI backend only *read* this data.
 *
 * Honesty rules encoded in the types:
 *  - Every project feature carries a `status` so the UI and KAI can never
 *    present a planned or simulated feature as implemented.
 *  - `role` separates the owner's own contribution from team work.
 *  - `sources` records the evidence URL(s) each case study was verified against.
 */

export type FeatureStatus =
  | "implemented" // working code exists in the linked repo
  | "simulated" // works, but on synthetic / scripted / mocked data
  | "prototype" // partially built, demo-grade
  | "planned"; // roadmap only — not built

export type ProjectCategory =
  | "ai"
  | "systems"
  | "web"
  | "mobile"
  | "research"
  | "realtime"
  | "freelance";

export type LinkKind = "github" | "live" | "paper" | "demo" | "other";

export interface ExternalLink {
  label: string;
  href: string;
  kind: LinkKind;
}

export interface Feature {
  title: string;
  detail: string;
  status: FeatureStatus;
}

/** Nodes are laid out on a 0–100 × 0–100 canvas; the diagram scales it responsively. */
export interface ArchNode {
  id: string;
  label: string;
  sub?: string;
  /** Matches an `ArchGroup.id` for colouring / clustering. */
  group: string;
  x: number;
  y: number;
}

export interface ArchEdge {
  from: string;
  to: string;
  label?: string;
  /** data = request/response, stream = realtime push, control = orchestration */
  kind?: "data" | "stream" | "control";
}

export interface ArchGroup {
  id: string;
  label: string;
}

export interface Architecture {
  caption: string;
  groups: ArchGroup[];
  nodes: ArchNode[];
  edges: ArchEdge[];
}

export interface WorkflowStep {
  title: string;
  detail: string;
}

export interface EngineeringDecision {
  title: string;
  context: string;
  choice: string;
  tradeoff: string;
}

export interface Challenge {
  problem: string;
  solution: string;
}

export interface CodeSnippet {
  title: string;
  language: string;
  /** Path in the source repo this was adapted from. */
  source: string;
  code: string;
}

export type ProjectVisual =
  | "crowd-map"
  | "distributed-nodes"
  | "telemed-flow"
  | "research-figure"
  | "realtime-sync"
  | "ride-dispatch"
  | "lms-roles"
  | "storefront"
  | "site-sections"
  | "rag-pipeline"
  | "consent-ledger";

export interface ResearchDetail {
  fullTitle: string;
  /** Exact publication status, e.g. "Unpublished, lead-authored IEEE-format manuscript". */
  publicationStatus: string;
  authors: { name: string; note?: string }[];
  abstract: string;
  contributions: string[];
  method: { name: string; detail: string }[];
  /** Plain-text maths, rendered in a monospace figure. No LaTeX runtime. */
  equations: { label: string; expression: string; explanation: string }[];
  evaluation: string;
  limitations: string[];
}

export interface Project {
  slug: string;
  title: string;
  /** One line, under ~90 chars. */
  tagline: string;
  /** 2–3 sentences for cards and KAI. */
  summary: string;
  categories: ProjectCategory[];
  featured: boolean;
  /** Ordering on the site; lower first. */
  order: number;
  /** e.g. "2025", "2026". */
  year: string;
  /** Human status label + tone for the badge. */
  status: { label: string; tone: "live" | "prototype" | "research" | "archived" | "active" };
  /** Owner-reported recognition, e.g. "Smart India Hackathon 2025 — National Finalist". */
  recognition?: string;
  /** Accent hex used for this project's visuals. */
  accent: string;
  visual: ProjectVisual;
  /** Caption shown under the visual; must say if it is illustrative. */
  visualCaption: string;

  overview: string;
  problem: string;
  whyItMatters: string;
  objectives: string[];
  solution: string;
  role: {
    title: string;
    /** "Solo project" or a factual team description. */
    team: string;
    contributions: string[];
  };
  stack: { group: string; items: string[] }[];
  features: Feature[];
  architecture: Architecture;
  workflow: WorkflowStep[];
  decisions: EngineeringDecision[];
  challenges: Challenge[];
  snippets?: CodeSnippet[];
  /** Only verifiable outcomes. Empty array is fine. */
  results: string[];
  lessons: string[];
  future: string[];
  links: ExternalLink[];
  research?: ResearchDetail;
  /** Suggested questions shown by "Ask KAI about this project". */
  kaiPrompts: string[];
  /** Evidence URLs this case study was verified against (not rendered prominently). */
  sources: string[];
}

export interface SkillCluster {
  id: string;
  label: string;
  /** One sentence on how the cluster shows up in real work. */
  blurb: string;
  skills: {
    name: string;
    /** Honest depth marker instead of percentages. */
    depth: "core" | "working" | "familiar";
    /** Project slugs where this skill is evidenced. */
    projects?: string[];
  }[];
}

/** A technical domain in the Expertise "technology universe". */
export interface SkillDomain {
  id: string;
  label: string;
  /** One line on what the domain means in Kausik's work. */
  tagline: string;
  /** SkillCluster ids whose skills belong to this domain. */
  clusters: string[];
  /** Case-study slugs that best evidence this domain. */
  projects: string[];
}

export interface Achievement {
  id: string;
  title: string;
  event: string;
  year: string;
  /** Exact standing — never upgrade "participant". */
  standing: "national-finalist" | "finalist" | "participant" | "milestone";
  detail: string;
  projectSlug?: string;
  link?: ExternalLink;
}

export interface EducationEntry {
  institution: string;
  location?: string;
  credential: string;
  period: string;
  score?: string;
}

export interface LeadershipRole {
  org: string;
  role: string;
  period: string;
  current?: boolean;
}

export interface Profile {
  name: string;
  /** Name as used in academic authorship, if different. */
  legalName?: string;
  shortName: string;
  title: string;
  roles: string[];
  /** Oversized hero manifesto, one entry per line. */
  manifesto: string[];
  /** Supporting statement under the manifesto. */
  headline: string;
  intro: string;
  location: string;
  availability: string;
  email: string;
  links: {
    github: string;
    linkedin: string;
    leetcode: string;
    portfolio: string;
  };
  about: {
    lead: string;
    paragraphs: string[];
    principles: { title: string; detail: string }[];
    interests: string[];
    currentlyExploring: string[];
  };
  education: EducationEntry[];
  leadership: LeadershipRole[];
  achievements: Achievement[];
  stats: { label: string; value: string; source: string }[];
}

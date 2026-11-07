/**
 * KAI knowledge base.
 *
 * Every chunk is derived from `@/content` at runtime: no fact is typed by hand here, so the
 * assistant can never drift from what the site itself shows. Only search vocabulary (tags),
 * headings and site routes are written in this file.
 *
 * Deliberately excluded:
 *  - `project.sources`: internal provenance URLs, not public portfolio content.
 *  - Code snippets: only their titles and repository paths are indexed.
 *  - Anything not in `@/content` (the phone number is not in content at all, and the contact
 *    chunk states that it is not shared).
 */
import {
  getProject,
  profile,
  projects,
  siteConfig,
  skillClusters,
  statusLabels,
  categoryLabels,
  type Achievement,
  type FeatureStatus,
  type Project,
} from "@/content";
import type { KnowledgeChunk } from "./types";

/** Exact standing labels. Never upgrade a participant. */
export const STANDING_LABELS: Record<Achievement["standing"], string> = {
  "national-finalist": "National Finalist",
  finalist: "Finalist",
  participant: "Participant",
  milestone: "Milestone",
};

export const FEATURE_STATUS_ORDER: FeatureStatus[] = ["implemented", "simulated", "prototype", "planned"];

/** "uber-clone" → "uberclone": a single token both the index and the query expander can use. */
export function compactSlug(slug: string): string {
  return slug.replace(/[^a-z0-9]/gi, "").toLowerCase();
}

export function projectHref(slug: string): string {
  return `/projects/${slug}`;
}

/** "Solo project…" in `role.team` marks solo work; anything else is a team or client build. */
export function isSoloProject(project: Project): boolean {
  return /^solo\b/i.test(project.role.team.trim());
}

const bullet = (items: readonly string[]) => items.map((item) => `- ${item}`).join("\n");

function projectTags(project: Project, extra: string[] = []): string[] {
  return [
    project.slug,
    compactSlug(project.slug),
    "project",
    ...project.categories.map((c) => categoryLabels[c].toLowerCase()),
    ...extra,
  ];
}

function projectChunks(project: Project): KnowledgeChunk[] {
  const href = projectHref(project.slug);
  const base = { href, sourceTitle: project.title, projectSlug: project.slug } as const;
  const name = project.title;
  const chunks: KnowledgeChunk[] = [];
  const solo = isSoloProject(project);

  const statusCounts = FEATURE_STATUS_ORDER.map((status) => {
    const n = project.features.filter((f) => f.status === status).length;
    return n ? `${n} ${statusLabels[status].label.toLowerCase()}` : null;
  }).filter(Boolean);

  chunks.push({
    ...base,
    id: `project:${project.slug}:overview`,
    title: `${name} — Overview`,
    kind: project.research ? "research" : "project",
    tags: projectTags(project, ["overview", "summary"]),
    text: [
      `${name}: ${project.tagline}.`,
      project.summary,
      project.overview,
      `Year: ${project.year}. Status: ${project.status.label}.`,
      project.recognition ? `Recognition (owner-reported): ${project.recognition}.` : null,
      `Categories: ${project.categories.map((c) => categoryLabels[c]).join(", ")}.`,
      `Kausik's role: ${project.role.title}. ${solo ? "Solo project." : project.role.team}`,
      `Feature status at a glance: ${statusCounts.join(", ")}.`,
      `Case study: ${href}.`,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:problem`,
    title: `${name} — Problem, objectives & approach`,
    kind: "project",
    tags: projectTags(project, ["problem", "objectives", "solution", "approach", "why"]),
    text: [
      `Problem: ${project.problem}`,
      `Why it matters: ${project.whyItMatters}`,
      `Objectives:\n${bullet(project.objectives)}`,
      `How it works: ${project.solution}`,
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:role`,
    title: `${name} — Kausik's role & team`,
    kind: "project",
    tags: projectTags(project, ["role", "team", "contribution", "built", solo ? "solo" : "team"]),
    text: [
      `Role: ${project.role.title}.`,
      `Team: ${project.role.team}`,
      `What Kausik personally contributed:\n${bullet(project.role.contributions)}`,
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:features`,
    title: `${name} — Features & status`,
    kind: "project",
    tags: projectTags(project, ["features", "status", "implemented", "simulated", "prototype", "planned"]),
    text: [
      `Every ${name} feature with its honest status (implemented = working code; simulated = runs on synthetic or mocked data; prototype = partial, demo-grade; planned = not built yet):`,
      ...project.features.map((f) => `- [${f.status}] ${f.title}: ${f.detail}`),
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:architecture`,
    title: `${name} — Architecture & workflow`,
    kind: "project",
    tags: projectTags(project, ["architecture", "workflow", "design", "flow", "system"]),
    text: [
      `Architecture: ${project.architecture.caption}`,
      `Components:\n${bullet(
        project.architecture.nodes.map((n) => {
          const group = project.architecture.groups.find((g) => g.id === n.group)?.label;
          return `${n.label}${n.sub ? ` (${n.sub})` : ""}${group ? ` [${group}]` : ""}`;
        }),
      )}`,
      `Connections:\n${bullet(
        project.architecture.edges.map((e) => {
          const from = project.architecture.nodes.find((n) => n.id === e.from)?.label ?? e.from;
          const to = project.architecture.nodes.find((n) => n.id === e.to)?.label ?? e.to;
          return `${from} → ${to}${e.label ? `: ${e.label}` : ""}${e.kind ? ` (${e.kind})` : ""}`;
        }),
      )}`,
      `Workflow:\n${project.workflow.map((s, i) => `${i + 1}. ${s.title}: ${s.detail}`).join("\n")}`,
      project.snippets?.length
        ? `Code excerpts shown on the case study:\n${bullet(project.snippets.map((s) => `${s.title} (${s.language}, from ${s.source})`))}`
        : null,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:stack`,
    title: `${name} — Tech stack`,
    kind: "project",
    tags: projectTags(project, ["stack", "tech", "technology", "tools", "languages", "frameworks"]),
    text: [
      `${name} tech stack:`,
      ...project.stack.map((g) => `- ${g.group}: ${g.items.join(", ")}`),
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:decisions`,
    title: `${name} — Engineering decisions`,
    kind: "project",
    tags: projectTags(project, ["decisions", "tradeoffs", "engineering", "choice"]),
    text: [
      `Key engineering decisions in ${name}:`,
      ...project.decisions.map(
        (d) => `- ${d.title}. Context: ${d.context} Choice: ${d.choice} Trade-off: ${d.tradeoff}`,
      ),
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:lessons`,
    title: `${name} — Challenges, lessons & future work`,
    kind: "project",
    tags: projectTags(project, ["challenges", "lessons", "learned", "future", "next", "improvements"]),
    text: [
      `Challenges and how they were solved:\n${bullet(project.challenges.map((c) => `${c.problem} → ${c.solution}`))}`,
      `Lessons:\n${bullet(project.lessons)}`,
      `Future improvements (planned, not built yet):\n${bullet(project.future)}`,
    ].join("\n"),
  });

  chunks.push({
    ...base,
    id: `project:${project.slug}:results`,
    title: `${name} — Results & links`,
    kind: "project",
    tags: projectTags(project, ["results", "outcome", "links", "github", "repo", "source", "live", "demo", "deployed"]),
    text: [
      project.results.length
        ? `Verified results:\n${bullet(project.results)}`
        : "No quantitative results are claimed for this project.",
      project.links.length
        ? `Public links:\n${bullet(project.links.map((l) => `${l.label}: ${l.href}`))}`
        : `${name} has no public repository or live link listed in the portfolio.`,
      `Case study: ${href}`,
    ].join("\n"),
  });

  const r = project.research;
  if (r) {
    chunks.push({
      ...base,
      id: `project:${project.slug}:research`,
      title: `${name} — Manuscript, authors & contributions`,
      kind: "research",
      tags: projectTags(project, ["research", "paper", "manuscript", "publication", "authors", "abstract"]),
      text: [
        `Full title: ${r.fullTitle}`,
        `Publication status: ${r.publicationStatus}`,
        `Authors: ${r.authors.map((a) => (a.note ? `${a.name} (${a.note})` : a.name)).join(", ")}`,
        `Abstract: ${r.abstract}`,
        `Contributions:\n${bullet(r.contributions)}`,
      ].join("\n"),
    });
    chunks.push({
      ...base,
      id: `project:${project.slug}:method`,
      title: `${name} — Method & equations`,
      kind: "research",
      tags: projectTags(project, ["research", "method", "equations", "theorem", "math"]),
      text: [
        `Method:\n${bullet(r.method.map((m) => `${m.name}: ${m.detail}`))}`,
        `Key equations (plain text):\n${bullet(
          r.equations.map((e) => `${e.label}: ${e.expression.replace(/\n/g, "; ")} (${e.explanation})`),
        )}`,
      ].join("\n"),
    });
    chunks.push({
      ...base,
      id: `project:${project.slug}:evaluation`,
      title: `${name} — Evaluation design & limitations`,
      kind: "research",
      tags: projectTags(project, ["research", "evaluation", "dataset", "limitations", "experiments"]),
      text: [`Evaluation design: ${r.evaluation}`, `Limitations:\n${bullet(r.limitations)}`].join("\n"),
    });
  }

  return chunks;
}

function profileChunks(): KnowledgeChunk[] {
  const chunks: KnowledgeChunk[] = [];
  const edu = profile.education[0];

  chunks.push({
    id: "profile:overview",
    title: `About ${profile.name}`,
    href: "/#about",
    sourceTitle: "About",
    kind: "profile",
    tags: ["about", "profile", "bio", "who", "introduction", "background", "kausik"],
    text: [
      `${profile.name} (${profile.legalName ? `legal/academic name ${profile.legalName}; ` : ""}goes by ${profile.shortName}).`,
      `Title: ${profile.title}.`,
      `Roles: ${profile.roles.join(", ")}.`,
      `Headline: ${profile.headline}`,
      profile.intro,
      edu ? `Studying ${edu.credential} at ${edu.institution}${edu.location ? `, ${edu.location}` : ""} (${edu.period}${edu.score ? `, ${edu.score}` : ""}).` : null,
      `Based in ${profile.location}.`,
      `Availability: ${profile.availability}.`,
      profile.about.lead,
      ...profile.about.paragraphs,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  chunks.push({
    id: "profile:principles",
    title: `${profile.shortName}'s principles, interests & current focus`,
    href: "/#about",
    sourceTitle: "About",
    kind: "profile",
    tags: ["about", "principles", "interests", "exploring", "learning", "focus", "values"],
    text: [
      `Engineering principles:\n${bullet(profile.about.principles.map((p) => `${p.title}: ${p.detail}`))}`,
      `Interests: ${profile.about.interests.join(", ")}.`,
      `Currently exploring:\n${bullet(profile.about.currentlyExploring)}`,
      `Highlights:\n${bullet(profile.stats.map((s) => `${s.label}: ${s.value} (${s.source})`))}`,
    ].join("\n"),
  });

  chunks.push({
    id: "profile:education",
    title: "Education",
    href: "/#journey",
    sourceTitle: "Journey",
    kind: "education",
    tags: ["education", "college", "university", "degree", "btech", "cgpa", "school", "study", "academics"],
    text: [
      `${profile.shortName}'s education:`,
      ...profile.education.map(
        (e) =>
          `- ${e.credential}, ${e.institution}${e.location ? ` (${e.location})` : ""}, ${e.period}${e.score ? `: ${e.score}` : ""}`,
      ),
    ].join("\n"),
  });

  const current = profile.leadership.find((l) => l.current);
  chunks.push({
    id: "profile:leadership",
    title: "Leadership",
    href: "/#journey",
    sourceTitle: "Journey",
    kind: "leadership",
    tags: ["leadership", "club", "quiz", "secretary", "position", "responsibility", "extracurricular"],
    text: [
      `${profile.shortName}'s leadership roles (most recent first):`,
      ...profile.leadership.map((l) => `- ${l.role}, ${l.org}, ${l.period}${l.current ? " (current role)" : ""}`),
      current ? `He currently serves as ${current.role} of ${current.org}.` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  chunks.push({
    id: "profile:achievements",
    title: "Achievements & hackathons",
    href: "/#achievements",
    sourceTitle: "Achievements",
    kind: "achievement",
    tags: ["achievements", "hackathon", "hackathons", "recognition", "awards", "finalist", "participant", "competition"],
    text: [
      "Achievements with their exact standing (a participant is never a finalist or a winner):",
      ...profile.achievements.map((a) => {
        const project = a.projectSlug ? getProject(a.projectSlug) : undefined;
        return `- ${a.event} (${a.year}): ${STANDING_LABELS[a.standing]}. ${a.detail}${project ? ` Related project: ${project.title} (${projectHref(project.slug)}).` : ""}`;
      }),
    ].join("\n"),
  });

  for (const a of profile.achievements) {
    const project = a.projectSlug ? getProject(a.projectSlug) : undefined;
    chunks.push({
      id: `achievement:${a.id}`,
      title: `${a.event} — ${STANDING_LABELS[a.standing]}`,
      href: project ? projectHref(project.slug) : "/#achievements",
      sourceTitle: project ? project.title : "Achievements",
      projectSlug: project?.slug,
      kind: "achievement",
      tags: ["achievement", "recognition", a.standing === "milestone" ? "milestone" : "hackathon", a.standing],
      text: [
        `${a.event}, ${a.year}. Standing: ${STANDING_LABELS[a.standing]} (${a.title}).`,
        a.detail,
        project ? `Related project: ${project.title}, case study at ${projectHref(project.slug)}.` : null,
        a.link ? `${a.link.label}: ${a.link.href}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }

  chunks.push({
    id: "contact",
    title: `Contact ${profile.shortName}`,
    href: "/#contact",
    sourceTitle: "Contact",
    kind: "contact",
    tags: ["contact", "email", "mail", "reach", "hire", "connect", "linkedin", "github", "leetcode", "social", "location"],
    text: [
      `Email: ${profile.email}`,
      `LinkedIn: ${profile.links.linkedin}`,
      `GitHub: ${profile.links.github}`,
      `LeetCode: ${profile.links.leetcode}`,
      `Location: ${profile.location}`,
      `Availability: ${profile.availability}.`,
      "Contact form: /#contact on this site.",
      "Web résumé: /resume (PDF download at /resume/pdf).",
      `Portfolio: ${siteConfig.url}`,
      "His phone number and home address are private and are not shared by the portfolio or by KAI. Email or the contact form is the way to reach him.",
    ].join("\n"),
  });

  return chunks;
}

function skillChunks(): KnowledgeChunk[] {
  const evidence = (slugs?: string[]) =>
    slugs?.length
      ? ` (evidenced in ${slugs.map((s) => getProject(s)?.title ?? s).join(", ")})`
      : "";

  const overview: KnowledgeChunk = {
    id: "skills:overview",
    title: "Skills overview",
    href: "/#expertise",
    sourceTitle: "Expertise",
    kind: "skills",
    tags: ["skills", "expertise", "strongest", "core", "tech", "stack", "technologies"],
    text: [
      "Skill depth is an honest marker, not a percentage: core = used substantially in several shipped projects; working = used in at least one real project; familiar = studied or used lightly.",
      ...skillClusters.map((c) => {
        const core = c.skills.filter((s) => s.depth === "core").map((s) => s.name);
        const working = c.skills.filter((s) => s.depth === "working").map((s) => s.name);
        return `- ${c.label}: ${c.blurb} Core: ${core.join(", ") || "none"}. Working: ${working.join(", ") || "none"}.`;
      }),
    ].join("\n"),
  };

  return [
    overview,
    ...skillClusters.map<KnowledgeChunk>((c) => ({
      id: `skills:${c.id}`,
      title: `Skills — ${c.label}`,
      href: "/#expertise",
      sourceTitle: "Expertise",
      kind: "skills",
      tags: ["skills", "expertise", c.id, c.label.toLowerCase()],
      text: [
        `${c.label}: ${c.blurb}`,
        ...c.skills.map((s) => `- ${s.name}: ${s.depth}${evidence(s.projects)}`),
      ].join("\n"),
    })),
  ];
}

function projectIndexChunk(): KnowledgeChunk {
  return {
    id: "projects:index",
    title: "All projects",
    href: "/projects",
    sourceTitle: "Projects",
    kind: "project",
    tags: ["projects", "work", "portfolio", "built", "list", "all"],
    text: [
      `${profile.shortName}'s projects (${projects.length}), most prominent first:`,
      ...projects.map(
        (p) =>
          `- ${p.title} (${p.year}, ${p.status.label}${p.featured ? ", featured" : ""}): ${p.tagline}. ${isSoloProject(p) ? "Solo project." : "Team or client project."} Case study: ${projectHref(p.slug)}`,
      ),
    ].join("\n"),
  };
}

let memo: KnowledgeChunk[] | null = null;

/** Builds (once per server instance) the full knowledge base from `@/content`. */
export function buildKnowledgeBase(): KnowledgeChunk[] {
  if (!memo) {
    memo = [
      ...profileChunks(),
      ...skillChunks(),
      projectIndexChunk(),
      ...projects.flatMap(projectChunks),
    ];
  }
  return memo;
}

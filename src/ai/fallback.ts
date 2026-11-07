/**
 * Deterministic "offline" answers, used when no LLM key is configured or the provider fails.
 *
 * Every sentence is assembled from `@/content` (via the retrieval analysis and knowledge base):
 * no model, no invented wording about facts. Answers always carry case-study links and keep
 * feature statuses and hackathon standings exact. The UI labels these answers
 * "Offline answer · not AI-generated".
 */
import {
  getProject,
  profile,
  projects,
  skillClusters,
  statusLabels,
  type FeatureStatus,
  type Project,
} from "@/content";
import { FEATURE_STATUS_ORDER, STANDING_LABELS, isSoloProject, projectHref } from "./knowledge";
import { normalise, tokenize, type QueryAnalysis, type ScoredChunk } from "./retrieval";
import type { KaiSource } from "./types";

export interface FallbackAnswer {
  text: string;
  sources: KaiSource[];
}

/* ------------------------------------------------------------------------------------------ */
/* Small text helpers                                                                          */
/* ------------------------------------------------------------------------------------------ */

/** First `n` sentences of a passage (keeps decimals like "0.30" intact). */
export function firstSentences(text: string, n = 1): string {
  // A boundary is end punctuation, whitespace, then something that starts a sentence.
  const sentences = text
    .trim()
    .replace(/([.!?])\s+(?=[A-Z0-9"“'(\[+])/g, "$1\u0000")
    .split("\u0000");
  return sentences.slice(0, n).join(" ").trim();
}

const link = (label: string, href: string) => `[${label}](${href})`;
const caseStudy = (p: Project) => link(`${p.title} case study`, projectHref(p.slug));
const projectSource = (p: Project): KaiSource => ({ title: p.title, href: projectHref(p.slug) });

/** https URLs render as links; anything else stays plain text. */
const externalLink = (label: string, href: string) => (/^https:\/\//.test(href) ? link(label, href) : `${label}: ${href}`);

function statusCounts(p: Project): string {
  return FEATURE_STATUS_ORDER.map((status) => {
    const n = p.features.filter((f) => f.status === status).length;
    return n ? `${n} ${statusLabels[status].label.toLowerCase()}` : null;
  })
    .filter(Boolean)
    .join(", ");
}

function teamLine(p: Project): string {
  return isSoloProject(p) ? "Solo project." : firstSentences(p.role.team, 1);
}

/** One-word collaboration label derived from the project's role and categories. */
function teamKind(p: Project): string {
  if (isSoloProject(p)) return "Solo project.";
  if (p.categories.includes("freelance")) return "Freelance build.";
  if (p.research) return "Co-authored research.";
  return "Team project.";
}

/** Taglines are written with or without a final period; normalise to none. */
const tagline = (p: Project) => p.tagline.replace(/[.\s]+$/, "");

function dedupeSources(sources: KaiSource[], max = 4): KaiSource[] {
  const seen = new Set<string>();
  const out: KaiSource[] = [];
  for (const s of sources) {
    if (seen.has(s.href)) continue;
    seen.add(s.href);
    out.push(s);
    if (out.length === max) break;
  }
  return out;
}

/* ------------------------------------------------------------------------------------------ */
/* Project answers                                                                             */
/* ------------------------------------------------------------------------------------------ */

function projectOverview(p: Project): string {
  const lines = [
    `**${p.title}**: ${tagline(p)}.`,
    "",
    p.summary,
    "",
    `- **Status:** ${p.status.label}`,
    `- **Kausik's role:** ${p.role.title}. ${teamLine(p)}`,
    p.recognition ? `- **Recognition:** ${p.recognition}` : null,
    `- **Features:** ${statusCounts(p)}`,
    "",
    `Read more in the ${caseStudy(p)}.`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

function projectRole(p: Project): string {
  return [
    `**Kausik's role on ${p.title}:** ${p.role.title}.`,
    "",
    isSoloProject(p) ? "This is a solo project." : firstSentences(p.role.team, 2),
    "",
    isSoloProject(p) ? "What he built:" : "What he contributed personally:",
    ...p.role.contributions.slice(0, 6).map((c) => `- ${c}`),
    "",
    `Details in the ${caseStudy(p)}.`,
  ].join("\n");
}

const STATUS_HEADINGS: Record<FeatureStatus, string> = {
  implemented: "Implemented (working code)",
  simulated: "Simulated (runs on synthetic or mocked data)",
  prototype: "Prototype (partial, demo-grade)",
  planned: "Planned (not built yet)",
};

function projectStatus(p: Project): string {
  const groups = FEATURE_STATUS_ORDER.flatMap((status) => {
    const features = p.features.filter((f) => f.status === status);
    if (!features.length) return [];
    return ["", `**${STATUS_HEADINGS[status]}**`, ...features.map((f) => `- ${f.title} (${status})`)];
  });
  return [`Every ${p.title} feature, labelled honestly by status:`, ...groups, "", `Full details in the ${caseStudy(p)}.`].join("\n");
}

function projectStack(p: Project): string {
  return [`**${p.title} tech stack:**`, ...p.stack.map((g) => `- **${g.group}:** ${g.items.join(", ")}`), "", `More in the ${caseStudy(p)}.`].join("\n");
}

function projectArchitecture(p: Project): string {
  return [
    `**How ${p.title} works:** ${firstSentences(p.solution, 3)}`,
    "",
    ...p.workflow.map((s, i) => `${i + 1}. **${s.title}:** ${firstSentences(s.detail, 1)}`),
    "",
    `${p.architecture.caption} The diagram is in the ${caseStudy(p)}.`,
  ].join("\n");
}

function projectDecisions(p: Project): string {
  return [
    `Key engineering decisions in **${p.title}**:`,
    ...p.decisions.map((d) => `- **${d.title}.** ${firstSentences(d.choice, 1)} Trade-off: ${firstSentences(d.tradeoff, 1)}`),
    "",
    `More in the ${caseStudy(p)}.`,
  ].join("\n");
}

function projectChallenges(p: Project): string {
  return [
    `Challenges in **${p.title}** and how they were handled:`,
    ...p.challenges.map((c) => `- ${firstSentences(c.problem, 1)} → ${firstSentences(c.solution, 1)}`),
    "",
    "**Future work (planned, not built yet):**",
    ...p.future.slice(0, 3).map((f) => `- ${f}`),
    "",
    `More in the ${caseStudy(p)}.`,
  ].join("\n");
}

function projectResults(p: Project): string {
  return [
    `**${p.title} results** (verified outcomes only):`,
    ...(p.results.length ? p.results.map((r) => `- ${r}`) : ["- No quantitative results are claimed for this project."]),
    "",
    `See the ${caseStudy(p)}.`,
  ].join("\n");
}

function projectLinks(p: Project): string {
  if (!p.links.length) {
    return `${p.title} has no public repository or live link listed in the portfolio. The ${caseStudy(p)} describes how it works.`;
  }
  return [`**${p.title} links:**`, ...p.links.map((l) => `- ${externalLink(l.label, l.href)}`), "", `Case study: ${caseStudy(p)}.`].join("\n");
}

function researchAnswer(p: Project): string {
  const r = p.research;
  if (!r) return projectOverview(p);
  const first = r.authors[0];
  return [
    `**${r.fullTitle}**`,
    "",
    `**Status:** ${r.publicationStatus}`,
    "",
    `${firstSentences(p.problem, 2)}`,
    "",
    "Core ideas:",
    ...r.contributions.slice(0, 3).map((c) => `- ${c}`),
    "",
    first
      ? `Kausik (${first.name}) is the ${first.note?.toLowerCase() ?? "lead author"} of this ${r.authors.length}-author manuscript. No result numbers are shown because the public repository has no training or evaluation code yet.`
      : "",
    "",
    `Read the ${caseStudy(p)}.`,
  ].join("\n");
}

/** Feature / decision lines that best match the question's own words, if any match well. */
function focusedAnswer(p: Project, analysis: QueryAnalysis): string | null {
  const projectTokens = new Set(tokenize(`${p.slug} ${p.title}`));
  const query = analysis.currentTokens.filter((t) => !projectTokens.has(t));
  if (!query.length) return null;

  const score = (title: string, detail: string) => {
    const titleTokens = new Set(tokenize(title));
    const detailTokens = new Set(tokenize(detail));
    return query.reduce((s, t) => s + (titleTokens.has(t) ? 2 : detailTokens.has(t) ? 1 : 0), 0);
  };
  const ranked = p.features
    .map((f) => ({ f, s: score(f.title, f.detail) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s);
  if (!ranked.length || ranked[0].s < 2) return null;
  const best = ranked[0].s;
  // Keep the strongest matches, then list working code before simulated / prototype / planned.
  const picked = ranked
    .filter((r) => r.s >= Math.max(2, best * 0.6))
    .slice(0, 3)
    .sort((a, b) => FEATURE_STATUS_ORDER.indexOf(a.f.status) - FEATURE_STATUS_ORDER.indexOf(b.f.status));

  return [
    `From the **${p.title}** case study:`,
    "",
    ...picked.map(({ f }) => `- **${f.title}** (${f.status}): ${firstSentences(f.detail, 2)}`),
    "",
    `Statuses: implemented means working code; simulated means it runs on synthetic data; planned means not built yet. More in the ${caseStudy(p)}.`,
  ].join("\n");
}

function projectAnswer(p: Project, analysis: QueryAnalysis): string {
  const i = analysis.intents;
  if (i.has("research") && p.research) return researchAnswer(p);
  if (i.has("role")) return projectRole(p);
  if (i.has("status")) return projectStatus(p);
  if (i.has("stack")) return projectStack(p);
  if (i.has("decisions")) return projectDecisions(p);
  if (i.has("challenges")) return projectChallenges(p);
  if (i.has("results")) return projectResults(p);
  if (i.has("links")) return projectLinks(p);
  const focused = focusedAnswer(p, analysis);
  if (focused) return focused;
  if (i.has("architecture")) return projectArchitecture(p);
  return projectOverview(p);
}

function compareAnswer(list: Project[]): string {
  const blocks = list.map((p) => {
    const stack = p.stack.flatMap((g) => g.items).slice(0, 5).join(", ");
    return [
      `**${p.title}** (${p.year}): ${tagline(p)}.`,
      `- **Status:** ${p.status.label}`,
      `- **Kausik's role:** ${p.role.title}. ${teamKind(p)}`,
      `- **Features:** ${statusCounts(p)}`,
      `- **Key stack:** ${stack}`,
      p.recognition ? `- **Recognition:** ${p.recognition}` : null,
      `- ${caseStudy(p)}`,
    ]
      .filter(Boolean)
      .join("\n");
  });
  return [`Comparing ${list.map((p) => `**${p.title}**`).join(" and ")}:`, "", blocks.join("\n\n")].join("\n");
}

/* ------------------------------------------------------------------------------------------ */
/* Profile-level answers                                                                       */
/* ------------------------------------------------------------------------------------------ */

function contactAnswer(): string {
  return [
    `You can reach ${profile.shortName} here:`,
    `- **Email:** ${link(profile.email, `mailto:${profile.email}`)}`,
    `- **LinkedIn:** ${link(profile.links.linkedin.replace(/^https:\/\//, ""), profile.links.linkedin)}`,
    `- **GitHub:** ${link(profile.links.github.replace(/^https:\/\//, ""), profile.links.github)}`,
    `- **LeetCode:** ${link(profile.links.leetcode.replace(/^https:\/\//, ""), profile.links.leetcode)}`,
    `- **Contact form:** ${link("on this site", "/#contact")}`,
    "",
    `He's based in ${profile.location} and is ${profile.availability.charAt(0).toLowerCase()}${profile.availability.slice(1)}. His phone number isn't shared publicly; email or the form is the best route.`,
  ].join("\n");
}

function achievementsAnswer(analysis: QueryAnalysis): { text: string; sources: KaiSource[] } {
  const hackathonOnly = /hackathon|competition/.test(normalise(analysis.query.current));
  const scope = analysis.explicitProjects;
  let list = profile.achievements.filter((a) => !hackathonOnly || a.standing !== "milestone");
  if (scope.length) {
    const scoped = list.filter((a) => a.projectSlug && scope.includes(a.projectSlug));
    if (scoped.length) list = scoped;
  }
  const lines = list.map((a) => {
    const label = STANDING_LABELS[a.standing];
    const project = a.projectSlug ? getProject(a.projectSlug) : undefined;
    const title = a.title !== label ? ` (${a.title})` : "";
    return `- **${a.event}** (${a.year}): ${label}${title}. ${a.detail}${project ? ` ${link(project.title, projectHref(project.slug))}` : ""}`;
  });
  const text = [
    hackathonOnly ? `${profile.shortName}'s hackathon record, with exact standings:` : `${profile.shortName}'s achievements, with exact standings:`,
    "",
    ...lines,
    ...(analysis.intents.has("win") ? ["", "The portfolio does not list any hackathon win; the standings above are exact."] : []),
  ].join("\n");
  const sources: KaiSource[] = [
    { title: "Achievements", href: "/#achievements" },
    ...list.flatMap((a) => {
      const p = a.projectSlug ? getProject(a.projectSlug) : undefined;
      return p ? [projectSource(p)] : [];
    }),
  ];
  return { text, sources };
}

function educationAnswer(): string {
  return [
    `${profile.shortName}'s education:`,
    ...profile.education.map(
      (e) => `- **${e.credential}**, ${e.institution}${e.location ? ` (${e.location})` : ""}, ${e.period}${e.score ? `: ${e.score}` : ""}`,
    ),
    "",
    `See the ${link("Journey", "/#journey")} section.`,
  ].join("\n");
}

function leadershipAnswer(): string {
  const current = profile.leadership.find((l) => l.current);
  return [
    current ? `${profile.shortName} is currently **${current.role}** of ${current.org}. His progression:` : `${profile.shortName}'s leadership roles:`,
    ...[...profile.leadership].reverse().map((l) => `- **${l.role}**, ${l.org} (${l.period})${l.current ? ", current" : ""}`),
    "",
    `See the ${link("Journey", "/#journey")} section.`,
  ].join("\n");
}

function skillsAnswer(analysis: QueryAnalysis): string {
  if (analysis.skills.length) {
    const lines = analysis.skills.map(({ cluster, name }) => {
      const c = skillClusters.find((x) => x.id === cluster);
      const s = c?.skills.find((x) => x.name === name);
      if (!c || !s) return null;
      const evidence = s.projects?.length
        ? ` Evidenced in ${s.projects.map((slug) => { const p = getProject(slug); return p ? link(p.title, projectHref(slug)) : slug; }).join(", ")}.`
        : "";
      return `- **${s.name}** (${c.label}): ${s.depth}.${evidence}`;
    });
    return [
      "From his skills list (depth is an honest marker: core, working or familiar):",
      ...lines.filter(Boolean),
      "",
      `See ${link("Expertise", "/#expertise")} for the full list.`,
    ].join("\n");
  }
  return [
    `${profile.shortName}'s skills, with honest depth markers instead of percentages (core = used substantially in several projects; working = used in at least one real project):`,
    "",
    ...skillClusters.map((c) => {
      const core = c.skills.filter((s) => s.depth === "core").map((s) => s.name);
      const working = c.skills.filter((s) => s.depth === "working").map((s) => s.name);
      const parts = [core.length ? `core: ${core.join(", ")}` : null, working.length ? `working: ${working.join(", ")}` : null].filter(Boolean);
      return `- **${c.label}**: ${parts.join("; ") || "familiar-level skills"}`;
    }),
    "",
    `See ${link("Expertise", "/#expertise")} for which projects evidence each skill.`,
  ].join("\n");
}

function linksAnswer(): string {
  return [
    `**GitHub:** ${link(profile.links.github.replace(/^https:\/\//, ""), profile.links.github)}`,
    "",
    "Project links:",
    ...projects.map((p) => {
      const repo = p.links.find((l) => l.kind === "github");
      const live = p.links.find((l) => l.kind === "live");
      const parts = [repo ? link("source", repo.href) : null, live ? link("live", live.href) : null].filter(Boolean);
      return `- ${link(p.title, projectHref(p.slug))}: ${parts.length ? parts.join(" · ") : "no public links"}`;
    }),
  ].join("\n");
}

function profileAnswer(): string {
  const edu = profile.education[0];
  return [
    `**${profile.name}** (${profile.roles.join(" · ")}). ${profile.intro}`,
    "",
    edu ? `- **Education:** ${edu.credential}, ${edu.institution} (${edu.period})${edu.score ? `, ${edu.score}` : ""}` : null,
    `- **Based in:** ${profile.location}`,
    `- **Availability:** ${profile.availability}`,
    "",
    `Featured work: ${projects.filter((p) => p.featured).map((p) => link(p.title, projectHref(p.slug))).join(", ")}. More in ${link("About", "/#about")}.`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

function projectsAnswer(): string {
  return [
    `${profile.shortName}'s projects:`,
    ...projects.map((p) => `- ${link(p.title, projectHref(p.slug))} (${p.year}, ${p.status.label}): ${tagline(p)}. ${teamKind(p)}`),
    "",
    `Browse them all at ${link("Projects", "/projects")}.`,
  ].join("\n");
}

export function unknownAnswer(): string {
  return [
    `I don't have that in Kausik's portfolio, so I won't guess. You can ask him directly through the ${link("contact form", "/#contact")} or at ${link(profile.email, `mailto:${profile.email}`)}.`,
    "",
    "I can tell you about his projects, research, skills, hackathons, education or leadership.",
  ].join("\n");
}

function greetingAnswer(): string {
  return `Hi! I'm KAI. Ask me about Kausik's projects (like ${link("CrowdShield", projectHref("crowdshield"))}), his research, skills, hackathons or how to contact him.`;
}

/** Last resort before "unknown": quote the best-matching passage if it really covers the question. */
function passageAnswer(analysis: QueryAnalysis, chunks: ScoredChunk[]): FallbackAnswer | null {
  const top = chunks.filter((c) => c.lexical > 0).slice(0, 2);
  if (!top.length || !analysis.currentTokens.length) return null;
  const tokens = new Set(tokenize(top.map((c) => `${c.chunk.title} ${c.chunk.text}`).join(" ")));
  const covered = analysis.currentTokens.filter((t) => tokens.has(t)).length / analysis.currentTokens.length;
  // Most of the question's own words must appear, or this is not really covered.
  if (covered < 0.5) return null;
  const text = [
    "Here's the closest match in Kausik's portfolio:",
    "",
    ...top.map((c) => `- **${link(c.chunk.title, c.chunk.href)}**: ${firstSentences(c.chunk.text.replace(/\n/g, " "), 2)}`),
  ].join("\n");
  return { text, sources: top.map((c) => ({ title: c.chunk.sourceTitle, href: c.chunk.href })) };
}

/* ------------------------------------------------------------------------------------------ */
/* Router                                                                                      */
/* ------------------------------------------------------------------------------------------ */

const GLOBAL_FIRST = ["contact", "achievements", "education", "leadership", "skills", "profile", "projects"] as const;

export function buildFallbackAnswer(
  analysis: QueryAnalysis,
  chunks: ScoredChunk[],
  { injectionSuspected = false }: { injectionSuspected?: boolean } = {},
): FallbackAnswer {
  const i = analysis.intents;
  const explicit = analysis.explicitProjects;
  const hasGlobal = GLOBAL_FIRST.some((g) => i.has(g));

  // Which project is the question about? Explicit mention > follow-up subject > page scope.
  const subject =
    explicit[0] ??
    (!hasGlobal ? analysis.projects[0] : undefined) ??
    (!hasGlobal && analysis.projectSlug ? analysis.projectSlug : undefined);

  if (i.has("greeting") && !subject && i.size === 1) {
    return { text: greetingAnswer(), sources: [] };
  }

  if (analysis.comparison) {
    const list = analysis.projects.slice(0, 3).map((s) => getProject(s)).filter((p): p is Project => Boolean(p));
    if (list.length >= 2) return { text: compareAnswer(list), sources: list.map(projectSource) };
  }

  if (i.has("achievements")) {
    const { text, sources } = achievementsAnswer(analysis);
    return { text, sources: dedupeSources(sources) };
  }
  if (i.has("contact") && !(subject && i.has("links"))) {
    return { text: contactAnswer(), sources: [{ title: "Contact", href: "/#contact" }] };
  }

  if (subject && (!hasGlobal || explicit.length)) {
    const p = getProject(subject);
    if (p) return { text: projectAnswer(p, analysis), sources: [projectSource(p)] };
  }

  if (i.has("research")) {
    const p = projects.find((x) => x.research);
    if (p) return { text: researchAnswer(p), sources: [projectSource(p)] };
  }
  if (i.has("education")) return { text: educationAnswer(), sources: [{ title: "Journey", href: "/#journey" }] };
  if (i.has("leadership")) return { text: leadershipAnswer(), sources: [{ title: "Journey", href: "/#journey" }] };
  if (i.has("links")) return { text: linksAnswer(), sources: [{ title: "Projects", href: "/projects" }, { title: "Contact", href: "/#contact" }] };
  if (i.has("skills") || i.has("stack") || analysis.skills.length) {
    const skillProjects = analysis.skills.flatMap(({ cluster, name }) =>
      skillClusters.find((c) => c.id === cluster)?.skills.find((s) => s.name === name)?.projects ?? [],
    );
    const sources = [
      { title: "Expertise", href: "/#expertise" },
      ...skillProjects.map((s) => getProject(s)).filter((p): p is Project => Boolean(p)).map(projectSource),
    ];
    return { text: skillsAnswer(analysis), sources: dedupeSources(sources) };
  }
  if (i.has("profile")) {
    return {
      text: profileAnswer(),
      sources: dedupeSources([{ title: "About", href: "/#about" }, ...projects.filter((p) => p.featured).map(projectSource)]),
    };
  }
  if (i.has("projects") || i.has("role")) return { text: projectsAnswer(), sources: [{ title: "Projects", href: "/projects" }] };

  if (injectionSuspected) {
    return {
      text: `I can only answer questions about Kausik's portfolio: his projects, research, skills, hackathons and how to contact him. What would you like to know?`,
      sources: [],
    };
  }

  const passage = passageAnswer(analysis, chunks);
  if (passage) return { text: passage.text, sources: dedupeSources(passage.sources) };

  return { text: unknownAnswer(), sources: [{ title: "Contact", href: "/#contact" }] };
}

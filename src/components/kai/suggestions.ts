import { getProject, kaiCopy, type Project } from "@/content";
import type { KaiMessage, KaiMode, KaiProviderName } from "./types";

const PROJECT_HREF = /^\/projects\/([a-z0-9-]+)\/?(?:[#?].*)?$/i;

/** Project referenced by a source / link href such as "/projects/victus#architecture". */
export function projectFromHref(href: string): Project | undefined {
  const slug = PROJECT_HREF.exec(href)?.[1];
  return slug ? getProject(slug.toLowerCase()) : undefined;
}

const normalise = (q: string) => q.trim().toLowerCase().replace(/[?.!\s]+$/g, "");

/**
 * 2–3 follow-up questions after an answer: prompts from the projects the answer cited
 * (and the scoped project), then the general suggestions — never one already asked.
 */
export function followUpSuggestions(messages: KaiMessage[], scope: string | null, limit = 3): string[] {
  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => normalise(m.content)));
  const lastAnswer = [...messages].reverse().find((m) => m.role === "assistant");

  const pool: string[] = [];
  const cited = (lastAnswer?.sources ?? [])
    .map((s) => projectFromHref(s.href))
    .filter((p): p is Project => Boolean(p));
  const scoped = scope ? getProject(scope) : undefined;
  for (const project of [...cited, ...(scoped ? [scoped] : [])]) pool.push(...project.kaiPrompts);
  pool.push(...kaiCopy.suggested);

  const out: string[] = [];
  const seen = new Set<string>();
  for (const q of pool) {
    const key = normalise(q);
    if (asked.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(q);
    if (out.length >= limit) break;
  }
  return out;
}

/** Empty-state suggestions: the scoped project's prompts first, then the general ones. */
export function starterSuggestions(scope: string | null): { project?: Project; projectPrompts: string[]; general: string[] } {
  const project = scope ? getProject(scope) : undefined;
  const projectPrompts = project ? project.kaiPrompts.slice(0, 4) : [];
  const taken = new Set(projectPrompts.map(normalise));
  const general = kaiCopy.suggested.filter((q) => !taken.has(normalise(q))).slice(0, project ? 3 : 7);
  return { project, projectPrompts, general };
}

/** Human label for how an answer was produced. The fallback wording is required by the brief. */
export function modeLabel(mode: KaiMode, provider?: KaiProviderName): string {
  if (mode === "fallback") return "Offline answer · not AI-generated";
  if (provider === "gemini") return "Grounded · Gemini";
  if (provider === "openai") return "Grounded · OpenAI";
  return "Grounded · AI";
}

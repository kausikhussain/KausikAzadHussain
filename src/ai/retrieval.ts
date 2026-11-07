/**
 * Hybrid retrieval over the KAI knowledge base.
 *
 * Why in-memory instead of Chroma / FAISS / a hosted vector DB:
 * the knowledge base is small (~110 chunks, all derived from `@/content` at build time), so an
 * in-process BM25 index plus optional dense vectors is faster, cheaper and more reliable than a
 * network hop to a vector store, and needs zero infrastructure on Vercel. Everything sits behind
 * `retrieve()`, so a vector DB can be swapped in later without touching the engine.
 *
 *  1. Lexical: BM25 with a light tokenizer (lowercase, punctuation strip, stopwords, suffix
 *     stemming) and query expansion from a synonym / alias table.
 *  2. Dense (optional): when a provider with embeddings is configured, chunks are embedded once
 *     per server instance (memoised, batched) and fused with BM25 via reciprocal rank fusion.
 *     Any embedding failure silently degrades to lexical only; retrieval never throws.
 *  3. Structure-aware boosts: mentioned projects, the page's project scope, and question intent
 *     (contact, hackathons, education…) re-weight scores; comparisons guarantee both sides.
 */
import { getProject, projectSlugs, skillClusters } from "@/content";
import { buildKnowledgeBase, compactSlug } from "./knowledge";
import type { LLMProvider } from "./providers/types";
import type { ChatMessage, ChunkKind, KnowledgeChunk } from "./types";

/* ------------------------------------------------------------------------------------------ */
/* Tokenizer                                                                                   */
/* ------------------------------------------------------------------------------------------ */

const STOPWORDS = new Set(
  (
    "a an the and or but if then than so of in on at to for from by with without into onto over under " +
    "is are was were be been being am do does did done doing have has had having can could would should " +
    "will shall may might must i me my we our you your yours he him his she her they them their it its " +
    "this that these those there here what which who whom whose when where why how all any some each " +
    "about tell explain describe please show give list know let lets get got use used using just also " +
    "very really much more most such only own same other s t ok okay kai kausik sk hussain kausiks " +
    "anything something thing things one ones like want would"
  ).split(/\s+/),
);

/** Tiny suffix stemmer. Not linguistically perfect; it only has to be consistent on both sides. */
export function stem(word: string): string {
  let w = word;
  if (w.length <= 3 || /^\d/.test(w)) return w;
  if (w.endsWith("ies") && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (w.endsWith("sses")) w = w.slice(0, -2);
  else if (/(x|ch|sh|ss|z)es$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  if (w.endsWith("ing") && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length > 4) w = w.slice(0, -2);
  if (w.endsWith("ation") && w.length > 7) w = w.slice(0, -5);
  else if (w.endsWith("tion") && w.length > 6) w = w.slice(0, -3);
  if (w.endsWith("ly") && w.length > 5) w = w.slice(0, -2);
  if (w.endsWith("e") && w.length > 4) w = w.slice(0, -1);
  return w;
}

/** Lowercase, strip accents and punctuation, collapse whitespace. Used for phrase matching. */
export function normalise(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Tokens for BM25. Hyphenated / dotted words also emit their joined form
 * ("di-ugmt" → di, ugmt, diugmt; "socket.io" → socket, io, socketio).
 */
export function tokenize(text: string): string[] {
  const lowered = text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const out: string[] = [];
  for (const match of lowered.matchAll(/[a-z0-9]+(?:[-.'’][a-z0-9]+)*/g)) {
    const word = match[0];
    const parts = word.split(/[-.'’]/).filter(Boolean);
    const candidates = parts.length > 1 ? [...parts, parts.join("")] : parts;
    for (const raw of candidates) {
      if (raw.length < 2 && !/\d/.test(raw)) continue;
      if (STOPWORDS.has(raw)) continue;
      out.push(stem(raw));
    }
  }
  return out;
}

/* ------------------------------------------------------------------------------------------ */
/* Query understanding                                                                         */
/* ------------------------------------------------------------------------------------------ */

/**
 * Search vocabulary for each project: informal names and phrasings visitors use.
 * These are search aliases, not facts; nothing here is shown to users.
 */
const PROJECT_ALIASES: Record<string, string[]> = {
  crowdshield: [
    "crowd shield", "crowdsheild", "crowd safety", "crowd crush", "stampede", "kumbh", "technova", "risk engine",
    "risk weighted", "safe exit", "safest route", "evacuation", "early warning",
  ],
  jansehat: ["jan sehat", "jansehat", "telemedicine", "telehealth", "smart india", "sih", "rural health"],
  victus: ["distributed training", "gradient averaging", "zk proof", "zero knowledge", "zkp"],
  "di-ugmt": [
    "diugmt", "di ugmt", "ugmt", "mean teacher", "indoor localization", "indoor localisation", "indoor positioning",
    "wifi localization", "wi fi", "wifi", "rssi", "ujiindoorloc", "semi supervised",
  ],
  tripsync: ["trip sync", "trip planner", "travel checklist", "packing list", "group trip"],
  "uber-clone": ["uber", "rideflow", "ride flow", "ride hailing", "ride sharing", "cab booking", "taxi"],
  "e-learning-platform": ["e learning", "elearning", "pravaah", "lms", "learning management", "iit bhubaneswar", "iit bbs"],
  "zam-zam-traders": ["zam zam", "zamzam", "storefront", "cement", "construction materials", "razorpay", "e commerce", "ecommerce"],
  "school-website": ["school website", "school site", "believers church", "residential school"],
};

function aliasesFor(slug: string): string[] {
  const project = getProject(slug);
  const forms = new Set<string>([normalise(slug), compactSlug(slug), ...(PROJECT_ALIASES[slug] ?? []).map(normalise)]);
  if (project) {
    // Title before any " (" or " — ", e.g. "Uber Clone (RideFlow)" → "uber clone".
    forms.add(normalise(project.title.split(/\s+[(—-]\s*/)[0] ?? project.title));
  }
  return [...forms].filter((f) => f.length >= 3);
}

let aliasTable: { slug: string; alias: string }[] | null = null;
function getAliasTable() {
  aliasTable ??= projectSlugs.flatMap((slug) => aliasesFor(slug).map((alias) => ({ slug, alias })));
  return aliasTable;
}

/** Projects mentioned in the text, in order of first mention. */
export function detectProjects(text: string): string[] {
  const padded = ` ${normalise(text)} `;
  const hits = new Map<string, number>();
  for (const { slug, alias } of getAliasTable()) {
    const at = padded.indexOf(` ${alias} `);
    if (at !== -1 && (!hits.has(slug) || at < (hits.get(slug) as number))) hits.set(slug, at);
  }
  return [...hits.entries()].sort((a, b) => a[1] - b[1]).map(([slug]) => slug);
}

export type Intent =
  | "greeting"
  | "compare"
  | "contact"
  | "achievements"
  | "skills"
  | "stack"
  | "education"
  | "leadership"
  | "research"
  | "profile"
  | "projects"
  | "role"
  | "status"
  | "architecture"
  | "decisions"
  | "challenges"
  | "results"
  | "links"
  | "win";

/** Patterns run against `normalise(text)` (lowercase, single spaces, no punctuation). */
const INTENT_PATTERNS: [Intent, RegExp][] = [
  ["compare", /\b(compare|comparison|compared|comparing|versus|vs|difference|differences|differ|different|similar|similarity|similarities|better)\b/],
  ["contact", /\b(contact|email|e mail|mail|reach|hire|hiring|connect|get in touch|linkedin|availability|available|opportunit\w*|phone|call)\b/],
  ["achievements", /\b(hackathons?|competitions?|awards?|won|win|wins|winner|prizes?|recognition|recogni[sz]ed|achievements?|accomplishments?|finalists?|finals?|leetcode)\b/],
  ["win", /\b(won|win|wins|winner|winning|first prize|champion)\b/],
  ["stack", /\b(stack|tech|built with|frameworks?|librar(y|ies)|technolog(y|ies)|languages?|tools?)\b/],
  ["skills", /\b(skills?|skillset|technolog(y|ies)|languages?|strongest|strengths?|expertise|proficien\w*|good at|tools|frameworks?)\b/],
  ["education", /\b(education|educational|college|university|degree|b ?tech|cgpa|gpa|grades?|studies|study|studying|class (x|xii|10|12)|cbse|graduat\w*|silicon institute|qualifications?)\b/],
  ["leadership", /\b(leadership|club|quiz|secretary|coordinator|positions?|extracurricular\w*|responsibilit\w*)\b/],
  ["research", /\b(research|paper|papers|manuscript|publications?|published|publish|journal|ieee|thesis|theorem|authors?)\b/],
  ["profile", /\b(who is|who s|whos|about (him|kausik)|introduce|introduction|background|bio|tell me about (him|kausik|yourself)|summari[sz]e (him|kausik)|kausik$)\b/],
  ["projects", /\b(projects|portfolio|his work|other work|what (has|did) (he|kausik) (build|built|make|made|work on|worked on))\b/],
  ["role", /\b(role|contribut\w*|his part|he (build|built|did|do|make|made|wrote|write|own)|kausik (build|built|did|do|make|made|wrote)|did (he|kausik) (build|do|make|write)|team|teammates?|solo|personally|responsible)\b/],
  ["status", /\b(status|statuses|implemented|simulated|planned|prototype|real|fake|mock|mocked|built yet|finished|actually (built|work|works)|features?|what works)\b/],
  ["architecture", /\b(architecture|how (does|do|did) (it|this|that|\w+)( \w+)? work|under the hood|internals?|components?|pipeline|workflow|data flow|designed)\b/],
  ["decisions", /\b(decisions?|trade ?offs?|design choices?|why (did|does) (he|it|they)|why \w+ (chose|choose|use|pick))\b/],
  ["challenges", /\b(challenges?|difficult\w*|hardest|problems faced|lessons?|learn(ed|t)|future|next steps?|improvements?|roadmap)\b/],
  ["results", /\b(results?|outcomes?|impact|metrics?|accuracy|benchmarks?|numbers|users)\b/],
  ["links", /\b(github|repo|repos|repository|repositories|source code|code|links?|live|demo|url|deployed|deployment)\b/],
];

const GREETING = /^(hi|hello|hey|hiya|yo|namaste|good (morning|afternoon|evening)|thanks|thank you|thx|cool|great|nice)( there| kai)?$/;

export function detectIntents(text: string): Set<Intent> {
  const n = normalise(text);
  const intents = new Set<Intent>();
  if (GREETING.test(n)) intents.add("greeting");
  for (const [intent, pattern] of INTENT_PATTERNS) if (pattern.test(n)) intents.add(intent);
  return intents;
}

/** Skills explicitly named in the text, e.g. "Does he know Kotlin?" → Kotlin. */
export function detectSkills(text: string): { cluster: string; name: string }[] {
  const padded = ` ${normalise(text)} `;
  const found: { cluster: string; name: string }[] = [];
  const seen = new Set<string>();
  for (const cluster of skillClusters) {
    for (const skill of cluster.skills) {
      const variants = new Set<string>([normalise(skill.name), normalise(skill.name.replace(/\.js$/i, ""))]);
      for (const part of skill.name.split(/\s*[·&/]\s*/)) variants.add(normalise(part));
      const hit = [...variants].some((v) => v.length >= 2 && padded.includes(` ${v} `));
      if (hit && !seen.has(skill.name.toLowerCase())) {
        seen.add(skill.name.toLowerCase());
        found.push({ cluster: cluster.id, name: skill.name });
      }
    }
  }
  return found;
}

export interface RetrievalQuery {
  /** The latest user message. */
  current: string;
  /** The previous user message, included only when `current` looks like a follow-up. */
  previous?: string;
}

const FOLLOW_UP_PRONOUNS = /\b(it|its|it's|that|this|those|these|they|them|their|he|his|him|same|the project|one)\b/i;

/**
 * Follow-up handling: "what stack did it use?" means nothing without the previous turn.
 * When the latest message is short or leans on a pronoun, the previous user message joins the
 * query (at reduced weight, and only for project mentions it does not override).
 */
export function buildRetrievalQuery(messages: ChatMessage[]): RetrievalQuery {
  const users = messages.filter((m) => m.role === "user" && m.content.trim());
  const current = users.at(-1)?.content.trim() ?? "";
  const previous = users.at(-2)?.content.trim();
  if (!previous) return { current };
  const short = tokenize(current).length <= 3;
  const followUp = short || FOLLOW_UP_PRONOUNS.test(current);
  return followUp ? { current, previous } : { current };
}

export interface QueryAnalysis {
  query: RetrievalQuery;
  /** Projects the question is about, in mention order (current message first). */
  projects: string[];
  /** Projects named in the latest message itself. */
  explicitProjects: string[];
  comparison: boolean;
  intents: Set<Intent>;
  skills: { cluster: string; name: string }[];
  /** Weighted BM25 query terms. */
  terms: Map<string, number>;
  /** Informative tokens of the latest message (for coverage checks). */
  currentTokens: string[];
  projectSlug?: string;
}

/** Intents that are about Kausik as a whole rather than about one project. */
const GLOBAL_INTENTS = new Set<Intent>(["contact", "achievements", "skills", "education", "leadership", "profile", "projects", "greeting"]);
/** Pronouns that point back at a thing (a project), as opposed to "he/his" which mean Kausik. */
const OBJECT_PRONOUNS = /\b(it|its|it's|that|this|those|these|they|them|their|same|the project|that project|which one|both)\b/i;

const INTENT_EXPANSIONS: Partial<Record<Intent, string[]>> = {
  contact: ["contact", "email", "linkedin"],
  achievements: ["achievement", "hackathon", "recognition", "finalist", "participant"],
  skills: ["skills", "expertise", "core"],
  education: ["education", "btech", "cgpa"],
  leadership: ["leadership", "club", "secretary"],
  research: ["research", "manuscript"],
  profile: ["about", "profile", "background"],
  projects: ["projects", "portfolio"],
  role: ["role", "contribution", "team"],
  status: ["status", "implemented", "simulated", "planned"],
  architecture: ["architecture", "workflow"],
  decisions: ["decisions", "tradeoffs"],
  challenges: ["challenges", "lessons"],
  results: ["results"],
  links: ["links", "github"],
  stack: ["stack"],
};

export function analyzeQuery(input: RetrievalQuery | string, projectSlug?: string): QueryAnalysis {
  const query: RetrievalQuery = typeof input === "string" ? { current: input } : input;
  const explicitProjects = detectProjects(query.current);
  let intents = detectIntents(query.current);

  // Decide whether the previous question's subject carries over. "What stack did it use?" does;
  // "Which hackathons has he been part of?" asks something new even though it says "he".
  const hasGlobalIntent = [...intents].some((i) => GLOBAL_INTENTS.has(i));
  const inherit =
    Boolean(query.previous) &&
    !explicitProjects.length &&
    (OBJECT_PRONOUNS.test(query.current) || !hasGlobalIntent);
  const previous = inherit ? query.previous : undefined;
  const previousProjects = previous ? detectProjects(previous) : [];

  // A follow-up like "and the challenges?" keeps its own intent; a bare "why?" inherits the last one.
  if (previous && intents.size === 0) intents = detectIntents(previous);

  let projects = explicitProjects.length ? [...explicitProjects] : [...previousProjects];
  const comparePhrase = intents.has("compare");
  if (comparePhrase) {
    for (const slug of previousProjects) if (!projects.includes(slug)) projects.push(slug);
    if (projectSlug && !projects.includes(projectSlug)) projects.push(projectSlug);
  }
  projects = projects.filter((s) => projectSlugs.includes(s));
  const comparison = comparePhrase && projects.length >= 2;

  const terms = new Map<string, number>();
  const add = (token: string, weight: number) => terms.set(token, Math.max(terms.get(token) ?? 0, weight));
  const currentTokens = tokenize(query.current);
  for (const t of currentTokens) add(t, 1);
  if (previous) for (const t of tokenize(previous)) add(t, 0.5);
  for (const intent of intents) for (const word of INTENT_EXPANSIONS[intent] ?? []) for (const t of tokenize(word)) add(t, 0.6);
  for (const slug of projects) add(compactSlug(slug), 0.8);

  return {
    query: { current: query.current, previous },
    projects,
    explicitProjects,
    comparison,
    intents,
    skills: detectSkills(query.current),
    terms,
    currentTokens: [...new Set(currentTokens)],
    projectSlug,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* BM25 index                                                                                  */
/* ------------------------------------------------------------------------------------------ */

interface IndexedDoc {
  chunk: KnowledgeChunk;
  tf: Map<string, number>;
  length: number;
}

interface Bm25Index {
  docs: IndexedDoc[];
  df: Map<string, number>;
  avgLength: number;
}

let indexMemo: Bm25Index | null = null;

function getIndex(): Bm25Index {
  if (indexMemo) return indexMemo;
  const docs = buildKnowledgeBase().map<IndexedDoc>((chunk) => {
    // Title counted twice: a heading match is a stronger signal than a passing mention.
    const tokens = tokenize(`${chunk.title} ${chunk.title} ${chunk.tags.join(" ")} ${chunk.text}`);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { chunk, tf, length: tokens.length };
  });
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const avgLength = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(1, docs.length);
  indexMemo = { docs, df, avgLength };
  return indexMemo;
}

const K1 = 1.2;
const B = 0.75;

function bm25(index: Bm25Index, doc: IndexedDoc, terms: Map<string, number>): number {
  const N = index.docs.length;
  let score = 0;
  for (const [term, weight] of terms) {
    const f = doc.tf.get(term);
    if (!f) continue;
    const df = index.df.get(term) ?? 0;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    score += weight * idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * doc.length) / index.avgLength)));
  }
  return score;
}

/** Does this chunk answer the kind of question being asked? */
function intentMatches(chunk: KnowledgeChunk, intents: Set<Intent>, aboutProject: boolean): boolean {
  const id = chunk.id;
  for (const intent of intents) {
    switch (intent) {
      case "contact":
        if (chunk.kind === "contact") return true;
        break;
      case "achievements":
        if (chunk.kind === "achievement") return true;
        break;
      case "education":
        if (chunk.kind === "education") return true;
        break;
      case "leadership":
        if (chunk.kind === "leadership") return true;
        break;
      case "research":
        if (chunk.kind === "research") return true;
        break;
      case "profile":
        if (chunk.kind === "profile") return true;
        break;
      case "skills":
        if (!aboutProject && chunk.kind === "skills") return true;
        break;
      case "stack":
        if (aboutProject ? id.endsWith(":stack") : chunk.kind === "skills") return true;
        break;
      case "projects":
        if (!aboutProject && id === "projects:index") return true;
        break;
      case "role":
        if (aboutProject ? id.endsWith(":role") : id === "projects:index") return true;
        break;
      case "status":
        if (id.endsWith(":features")) return true;
        break;
      case "architecture":
        if (id.endsWith(":architecture") || id.endsWith(":problem") || id.endsWith(":method")) return true;
        break;
      case "decisions":
        if (id.endsWith(":decisions")) return true;
        break;
      case "challenges":
        if (id.endsWith(":lessons")) return true;
        break;
      case "results":
        if (id.endsWith(":results") || id.endsWith(":evaluation")) return true;
        break;
      case "links":
        if (id.endsWith(":results") || (!aboutProject && chunk.kind === "contact")) return true;
        break;
    }
  }
  return false;
}

export interface ScoredChunk {
  chunk: KnowledgeChunk;
  /** Final ranking score (boosted BM25, or RRF when dense retrieval ran). */
  score: number;
  /** Boosted BM25 score; 0 means no lexical evidence at all. */
  lexical: number;
}

/** Lexical scores for every chunk (sorted, zero-score chunks dropped). */
export function searchLexical(analysis: QueryAnalysis): ScoredChunk[] {
  const index = getIndex();
  const aboutProject = analysis.projects.length > 0;
  const scoped = analysis.projectSlug;
  const results: ScoredChunk[] = [];

  for (const doc of index.docs) {
    let score = bm25(index, doc, analysis.terms);
    if (score <= 0) continue;
    const slug = doc.chunk.projectSlug;
    if (slug && analysis.projects.includes(slug)) score *= 1.6;
    else if (aboutProject && slug && doc.chunk.kind !== "achievement") score *= 0.6; // other projects
    if (slug && scoped === slug) score *= analysis.explicitProjects.length ? 1.1 : 1.4;
    if (intentMatches(doc.chunk, analysis.intents, aboutProject)) score *= 1.8;
    results.push({ chunk: doc.chunk, score, lexical: score });
  }
  return results.sort((a, b) => b.score - a.score);
}

/* ------------------------------------------------------------------------------------------ */
/* Dense retrieval (optional)                                                                  */
/* ------------------------------------------------------------------------------------------ */

const EMBED_RETRY_MS = 10 * 60 * 1000;
const embedMemo = new Map<string, Promise<number[][]>>();
const embedFailedAt = new Map<string, number>();

function chunkEmbeddingText(chunk: KnowledgeChunk): string {
  return `${chunk.title}\n${chunk.text}`.slice(0, 6000);
}

/** Embeds the whole KB once per server instance and provider/model (memoised promise). */
function getChunkEmbeddings(provider: LLMProvider, chunks: KnowledgeChunk[]): Promise<number[][]> | null {
  const key = `${provider.name}:${provider.embedModel}`;
  const failedAt = embedFailedAt.get(key);
  if (failedAt && Date.now() - failedAt < EMBED_RETRY_MS) return null;
  let promise = embedMemo.get(key);
  if (!promise) {
    // Not tied to any one request's signal: the result is shared by every later request.
    promise = provider.embed(chunks.map(chunkEmbeddingText), { purpose: "document" });
    promise.catch(() => {
      embedMemo.delete(key);
      embedFailedAt.set(key, Date.now());
    });
    embedMemo.set(key, promise);
  }
  return promise;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

async function denseRanking(
  provider: LLMProvider,
  analysis: QueryAnalysis,
  signal?: AbortSignal,
): Promise<KnowledgeChunk[] | null> {
  const chunks = buildKnowledgeBase();
  const pending = getChunkEmbeddings(provider, chunks);
  if (!pending) return null;
  try {
    const text = analysis.query.previous ? `${analysis.query.current}\n${analysis.query.previous}` : analysis.query.current;
    const [vectors, [queryVector]] = await Promise.all([pending, provider.embed([text], { signal, purpose: "query" })]);
    if (!queryVector?.length || vectors.length !== chunks.length) return null;
    return chunks
      .map((chunk, i) => ({ chunk, sim: cosine(queryVector, vectors[i]) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 24)
      .map((r) => r.chunk);
  } catch {
    return null;
  }
}

/** Reciprocal rank fusion (k = 60) of the lexical and dense rankings. */
function fuse(lexical: ScoredChunk[], dense: KnowledgeChunk[]): ScoredChunk[] {
  const RRF_K = 60;
  const byId = new Map<string, ScoredChunk>();
  lexical.forEach((r, rank) => byId.set(r.chunk.id, { ...r, score: 1 / (RRF_K + rank + 1) }));
  dense.forEach((chunk, rank) => {
    const add = 1 / (RRF_K + rank + 1);
    const existing = byId.get(chunk.id);
    if (existing) existing.score += add;
    else byId.set(chunk.id, { chunk, score: add, lexical: 0 });
  });
  return [...byId.values()].sort((a, b) => b.score - a.score);
}

/* ------------------------------------------------------------------------------------------ */
/* Public API                                                                                  */
/* ------------------------------------------------------------------------------------------ */

export interface RetrieveOptions {
  k?: number;
  projectSlug?: string;
  /** Provider used for dense retrieval; omit or null for lexical only. */
  provider?: LLMProvider | null;
  signal?: AbortSignal;
}

export interface RetrievalResult {
  analysis: QueryAnalysis;
  chunks: ScoredChunk[];
  /** Whether dense retrieval contributed to the ranking. */
  dense: boolean;
}

/** Comparisons must see both sides: seed the top 3 chunks of every compared project first. */
function ensureCoverage(ranked: ScoredChunk[], analysis: QueryAnalysis, k: number): ScoredChunk[] {
  const required: ScoredChunk[] = [];
  const slugs = analysis.comparison ? analysis.projects.slice(0, 3) : [];
  const perProject = slugs.length ? Math.max(2, Math.floor(k / slugs.length) - 1) : 0;
  for (const slug of slugs) {
    let pool = ranked.filter((r) => r.chunk.projectSlug === slug);
    if (!pool.length) {
      // No lexical hit at all: fall back to the project's overview chunk.
      const overview = buildKnowledgeBase().find((c) => c.id === `project:${slug}:overview`);
      pool = overview ? [{ chunk: overview, score: 0, lexical: 0 }] : [];
    }
    required.push(...pool.slice(0, Math.min(3, perProject)));
  }
  const seen = new Set(required.map((r) => r.chunk.id));
  const rest = ranked.filter((r) => !seen.has(r.chunk.id));
  return [...required, ...rest].slice(0, k);
}

/**
 * Retrieves the top-k chunks for a conversation (or a bare query string). Never throws:
 * dense retrieval failures degrade to lexical-only ranking.
 */
export async function retrieve(
  input: ChatMessage[] | RetrievalQuery | string,
  { k = 8, projectSlug, provider, signal }: RetrieveOptions = {},
): Promise<RetrievalResult> {
  const query = Array.isArray(input) ? buildRetrievalQuery(input) : input;
  const analysis = analyzeQuery(query, projectSlug);
  const lexical = searchLexical(analysis);

  let ranked = lexical;
  let dense = false;
  if (provider) {
    const denseRanked = await denseRanking(provider, analysis, signal);
    if (denseRanked?.length) {
      ranked = fuse(lexical, denseRanked);
      dense = true;
    }
  }

  // Scoped to a project page with no lexical evidence: make sure the project itself is present.
  if (projectSlug && !ranked.some((r) => r.chunk.projectSlug === projectSlug)) {
    const overview = buildKnowledgeBase().find((c) => c.id === `project:${projectSlug}:overview`);
    if (overview) ranked = [...ranked, { chunk: overview, score: 0, lexical: 0 }];
  }

  return { analysis, chunks: ensureCoverage(ranked, analysis, k), dense };
}

/** Test helper: clears memoised embeddings so a fresh provider mock is used. */
export function resetRetrievalCaches(): void {
  embedMemo.clear();
  embedFailedAt.clear();
}

/** Chunk kinds re-exported for consumers that only import retrieval. */
export type { ChunkKind };

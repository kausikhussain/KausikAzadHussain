import { cacheLife } from "next/cache";
import { z } from "zod";
import { profile, projects as contentProjects, type Project } from "@/content";

/**
 * Public GitHub activity for the "Developer activity" section.
 *
 * Structure:
 *  - Pure, injectable fetch/parse/aggregate functions (unit-tested with a mocked `fetch`).
 *  - One thin cached wrapper, `getGithubActivity()`, that the server component awaits.
 *
 * Honesty rules: every number shown comes straight from the API response. Nothing is
 * estimated, scraped or back-filled. When GitHub is unavailable the result says so
 * (`ok: false`) and the UI renders an honest fallback instead of numbers.
 */

export const GITHUB_USERNAME = "kausikhussain";

const API = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 10_000;
/** How many recently pushed original repos the optional byte breakdown samples. */
export const LANGUAGE_BYTES_SAMPLE = 12;
/** How many repos the "recent activity" list shows. */
export const RECENT_LIMIT = 6;

// ---------------------------------------------------------------------------
// Public types (all plain, serializable data; safe to return from "use cache")
// ---------------------------------------------------------------------------

export interface GithubRepo {
  name: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  /** ISO timestamp of the last push, or null if GitHub reports none. */
  pushedAt: string | null;
  homepage: string | null;
  fork: boolean;
}

export interface LanguageShare {
  language: string;
  /** Repo count (basis "repo-count") or bytes (basis "bytes"). */
  value: number;
  /** 0..1 of `total`. */
  share: number;
}

export interface LanguageBreakdown {
  basis: "repo-count" | "bytes";
  /** Number of repos the breakdown was computed from. */
  repoCount: number;
  /** Sum of `value` across items (repos with a language, or bytes). */
  total: number;
  /** Sorted by value, descending, then name. */
  items: LanguageShare[];
}

export interface ContributionDay {
  /** YYYY-MM-DD */
  date: string;
  count: number;
  /** 0 (none) … 4 (top quartile), as reported by GitHub. */
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ContributionCalendar {
  /** Exactly `totalContributions` from the GraphQL API. */
  total: number;
  weeks: ContributionDay[][];
}

export interface ProjectRepoPair {
  projectSlug: string;
  projectTitle: string;
  repos: { label: string; repo: GithubRepo }[];
}

export interface GithubActivityData {
  username: string;
  profileUrl: string;
  /** ISO timestamp of when this snapshot was fetched (stored in the cache entry). */
  fetchedAt: string;
  user: { publicRepos: number; followers: number; createdAt: string };
  repoCounts: {
    /** Repos returned by the list endpoint (max 100). */
    listed: number;
    original: number;
    forked: number;
    /** False when the account has more public repos than the single page we read. */
    complete: boolean;
  };
  /** Primary language per original repo. Always present. */
  languages: LanguageBreakdown;
  /** Byte-level breakdown (token only). Null unless every sampled request succeeded. */
  languageBytes: LanguageBreakdown | null;
  recent: GithubRepo[];
  pairs: ProjectRepoPair[];
  contributions: ContributionCalendar | null;
  contributionsStatus: "ok" | "no-token" | "unavailable";
}

export type GithubFailureReason = "rate-limited" | "http" | "network" | "malformed";

export type GithubActivityResult =
  | { ok: true; data: GithubActivityData }
  | {
      ok: false;
      reason: GithubFailureReason;
      status?: number;
      retryAfterSeconds?: number;
      fetchedAt: string;
      profileUrl: string;
    };

// ---------------------------------------------------------------------------
// Response schemas (defensive: only the fields we use, validated)
// ---------------------------------------------------------------------------

const userSchema = z.object({
  public_repos: z.number().int().nonnegative(),
  followers: z.number().int().nonnegative(),
  created_at: z.string(),
});

const repoSchema = z.object({
  name: z.string().min(1),
  fork: z.boolean(),
  language: z.string().nullish(),
  pushed_at: z.string().nullish(),
  // Rendered as an href, so only accept absolute https URLs.
  html_url: z.string().regex(/^https:\/\//),
  description: z.string().nullish(),
  stargazers_count: z.number().int().nonnegative(),
  homepage: z.string().nullish(),
});

const reposSchema = z.array(repoSchema);

const languagesSchema = z.record(z.string(), z.number().nonnegative());

const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
} as const;

const graphqlSchema = z.object({
  data: z.object({
    user: z.object({
      contributionsCollection: z.object({
        contributionCalendar: z.object({
          totalContributions: z.number().int().nonnegative(),
          weeks: z.array(
            z.object({
              contributionDays: z.array(
                z.object({
                  date: z.string(),
                  contributionCount: z.number().int().nonnegative(),
                  contributionLevel: z.string().optional(),
                  color: z.string().optional(),
                }),
              ),
            }),
          ),
        }),
      }),
    }),
  }),
});

const CONTRIBUTIONS_QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel color } }
      }
    }
  }
}`;

// ---------------------------------------------------------------------------
// Request layer
// ---------------------------------------------------------------------------

export class GithubError extends Error {
  constructor(
    readonly reason: GithubFailureReason,
    message: string,
    readonly status?: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "GithubError";
  }
}

export function githubHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "kausik-portfolio",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Seconds until the limit resets, from `retry-after` or `x-ratelimit-reset`. */
function retryAfterFrom(headers: Headers, nowMs: number): number | undefined {
  const retryAfter = Number(headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.ceil(retryAfter);
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (Number.isFinite(reset) && reset > 0) return Math.max(0, Math.ceil(reset - nowMs / 1000));
  return undefined;
}

interface RequestContext {
  fetchImpl: typeof fetch;
  token: string | null;
  nowMs: number;
  timeoutMs: number;
}

async function requestJson(ctx: RequestContext, url: string, init: RequestInit = {}): Promise<unknown> {
  let res: Response;
  try {
    res = await ctx.fetchImpl(url, {
      ...init,
      headers: { ...githubHeaders(ctx.token), ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(ctx.timeoutMs),
    });
  } catch (err) {
    throw new GithubError("network", err instanceof Error ? err.message : "Network request failed");
  }

  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const retryAfter = retryAfterFrom(res.headers, ctx.nowMs);
    let bodyText = "";
    try {
      bodyText = await res.text();
    } catch {
      // ignore: the status code is what matters
    }
    const rateLimited =
      res.status === 429 ||
      (res.status === 403 && (remaining === "0" || res.headers.has("retry-after") || /rate limit/i.test(bodyText)));
    if (rateLimited) {
      throw new GithubError("rate-limited", `GitHub rate limit (${res.status})`, res.status, retryAfter);
    }
    throw new GithubError("http", `GitHub responded ${res.status}`, res.status);
  }

  try {
    return await res.json();
  } catch {
    throw new GithubError("malformed", "GitHub returned invalid JSON", res.status);
  }
}

function parseWith<T>(schema: z.ZodType<T>, value: unknown, what: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new GithubError("malformed", `Unexpected ${what} payload from GitHub`);
  return parsed.data;
}

// ---------------------------------------------------------------------------
// Pure aggregation
// ---------------------------------------------------------------------------

export function toRepo(raw: z.infer<typeof repoSchema>): GithubRepo {
  return {
    name: raw.name,
    url: raw.html_url,
    description: raw.description?.trim() ? raw.description.trim() : null,
    language: raw.language ?? null,
    stars: raw.stargazers_count,
    pushedAt: raw.pushed_at ?? null,
    homepage: raw.homepage && /^https?:\/\//i.test(raw.homepage.trim()) ? raw.homepage.trim() : null,
    fork: raw.fork,
  };
}

function sortShares(entries: Map<string, number>, total: number): LanguageShare[] {
  return [...entries.entries()]
    .map(([language, value]) => ({ language, value, share: total > 0 ? value / total : 0 }))
    .sort((a, b) => b.value - a.value || a.language.localeCompare(b.language));
}

/** Count of original (non-fork) repos per primary language. Repos without a language are skipped. */
export function aggregatePrimaryLanguages(repos: GithubRepo[]): LanguageBreakdown {
  const original = repos.filter((r) => !r.fork);
  const counts = new Map<string, number>();
  for (const r of original) {
    if (!r.language) continue;
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return { basis: "repo-count", repoCount: original.length, total, items: sortShares(counts, total) };
}

/** Sum of linguist bytes per language across the sampled repos. */
export function aggregateLanguageBytes(perRepo: Record<string, number>[]): LanguageBreakdown {
  const bytes = new Map<string, number>();
  for (const langs of perRepo) {
    for (const [lang, n] of Object.entries(langs)) bytes.set(lang, (bytes.get(lang) ?? 0) + n);
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  return { basis: "bytes", repoCount: perRepo.length, total, items: sortShares(bytes, total) };
}

const pushedTime = (r: GithubRepo) => (r.pushedAt ? Date.parse(r.pushedAt) || 0 : 0);

/** Most recently pushed original repos. */
export function recentOriginalRepos(repos: GithubRepo[], limit = RECENT_LIMIT): GithubRepo[] {
  return repos
    .filter((r) => !r.fork && r.pushedAt)
    .sort((a, b) => pushedTime(b) - pushedTime(a))
    .slice(0, limit);
}

/**
 * Case study ↔ repository pairs: every content project whose GitHub link points at one of
 * `username`'s listed repos (forks included; the UI labels them as forks).
 */
export function matchProjectRepos(
  projects: Pick<Project, "slug" | "title" | "links">[],
  repos: GithubRepo[],
  username: string,
): ProjectRepoPair[] {
  const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const pattern = new RegExp(`^https?://(?:www\\.)?github\\.com/${username}/([^/?#]+)/?$`, "i");
  const pairs: ProjectRepoPair[] = [];
  for (const p of projects) {
    const matched: ProjectRepoPair["repos"] = [];
    for (const link of p.links) {
      if (link.kind !== "github") continue;
      const m = pattern.exec(link.href.trim());
      const repo = m ? byName.get(m[1].replace(/\.git$/i, "").toLowerCase()) : undefined;
      if (repo && !matched.some((x) => x.repo.name === repo.name)) matched.push({ label: link.label, repo });
    }
    if (matched.length) pairs.push({ projectSlug: p.slug, projectTitle: p.title, repos: matched });
  }
  return pairs;
}

function toLevel(raw: string | undefined, count: number, max: number): ContributionDay["level"] {
  if (raw && raw in LEVELS) return LEVELS[raw as keyof typeof LEVELS];
  // Fallback only if GitHub omits the level: quartiles of the year's max day.
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4))) as ContributionDay["level"];
}

export function parseContributionCalendar(payload: unknown): ContributionCalendar {
  const cal = parseWith(graphqlSchema, payload, "GraphQL").data.user.contributionsCollection.contributionCalendar;
  const max = Math.max(0, ...cal.weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: toLevel(d.contributionLevel, d.contributionCount, max),
      })),
    ),
  };
}

// ---------------------------------------------------------------------------
// Fetch orchestration (pure: no caching, injectable fetch/token/clock)
// ---------------------------------------------------------------------------

export interface FetchGithubActivityOptions {
  username?: string;
  /** Personal access token. Enables the contribution calendar and byte-level languages. */
  token?: string | null;
  fetchImpl?: typeof fetch;
  /** Projects to pair with repos. Defaults to none (the cached wrapper passes the site content). */
  projects?: Pick<Project, "slug" | "title" | "links">[];
  /** ISO timestamp stored as the snapshot time. */
  fetchedAt?: string;
  timeoutMs?: number;
}

async function fetchContributions(ctx: RequestContext, username: string): Promise<ContributionCalendar | null> {
  try {
    const payload = await requestJson(ctx, `${API}/graphql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: CONTRIBUTIONS_QUERY, variables: { login: username } }),
    });
    return parseContributionCalendar(payload);
  } catch {
    return null;
  }
}

async function fetchLanguageBytes(
  ctx: RequestContext,
  username: string,
  repos: GithubRepo[],
): Promise<LanguageBreakdown | null> {
  const sample = recentOriginalRepos(repos, LANGUAGE_BYTES_SAMPLE);
  if (!sample.length) return null;
  try {
    const perRepo = await Promise.all(
      sample.map(async (r) =>
        parseWith(
          languagesSchema,
          await requestJson(
            ctx,
            `${API}/repos/${encodeURIComponent(username)}/${encodeURIComponent(r.name)}/languages`,
          ),
          "languages",
        ),
      ),
    );
    return aggregateLanguageBytes(perRepo);
  } catch {
    // A partial sample would misrepresent the split, so show none rather than some.
    return null;
  }
}

/**
 * Fetches and aggregates public activity. Never throws: every failure becomes `{ ok: false }`.
 * Contributions and byte-level languages are optional extras that degrade independently.
 */
export async function fetchGithubActivity(options: FetchGithubActivityOptions = {}): Promise<GithubActivityResult> {
  const username = options.username ?? GITHUB_USERNAME;
  const token = options.token?.trim() ? options.token.trim() : null;
  const fetchedAt = options.fetchedAt ?? new Date().toISOString();
  const profileUrl = `https://github.com/${username}`;
  const ctx: RequestContext = {
    fetchImpl: options.fetchImpl ?? ((...args) => globalThis.fetch(...args)),
    token,
    nowMs: Date.parse(fetchedAt) || 0,
    timeoutMs: options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  };
  const user = encodeURIComponent(username);

  try {
    // GraphQL starts in parallel; it never rejects (null on any failure).
    const contributionsPromise = token ? fetchContributions(ctx, username) : Promise.resolve(null);
    const [userRaw, reposRaw] = await Promise.all([
      requestJson(ctx, `${API}/users/${user}`),
      requestJson(ctx, `${API}/users/${user}/repos?per_page=100&sort=pushed`),
    ]);
    const userData = parseWith(userSchema, userRaw, "user");
    const repos = parseWith(reposSchema, reposRaw, "repository list").map(toRepo);

    const [contributions, languageBytes] = await Promise.all([
      contributionsPromise,
      token ? fetchLanguageBytes(ctx, username, repos) : Promise.resolve(null),
    ]);

    const forked = repos.filter((r) => r.fork).length;
    return {
      ok: true,
      data: {
        username,
        profileUrl,
        fetchedAt,
        user: {
          publicRepos: userData.public_repos,
          followers: userData.followers,
          createdAt: userData.created_at,
        },
        repoCounts: {
          listed: repos.length,
          original: repos.length - forked,
          forked,
          complete: repos.length >= userData.public_repos,
        },
        languages: aggregatePrimaryLanguages(repos),
        languageBytes,
        recent: recentOriginalRepos(repos),
        pairs: matchProjectRepos(options.projects ?? [], repos, username),
        contributions,
        contributionsStatus: !token ? "no-token" : contributions ? "ok" : "unavailable",
      },
    };
  } catch (err) {
    const e = err instanceof GithubError ? err : new GithubError("network", String(err));
    return {
      ok: false,
      reason: e.reason,
      ...(e.status !== undefined ? { status: e.status } : {}),
      ...(e.retryAfterSeconds !== undefined ? { retryAfterSeconds: e.retryAfterSeconds } : {}),
      fetchedAt,
      profileUrl,
    };
  }
}

// ---------------------------------------------------------------------------
// Cached wrapper (used by the server component)
// ---------------------------------------------------------------------------

/**
 * Prerendered with the page and revalidated in the background:
 *  - full success: every 3 hours (expires after a day without traffic)
 *  - GitHub reachable but the token-only extras failed: every 15 minutes
 *  - GitHub unreachable / rate-limited: `minutes` profile (retry after ~1 minute),
 *    so a failure is only cached briefly. All lifetimes stay above the 5-minute
 *    `expire` threshold, so this never becomes a dynamic hole needing <Suspense>.
 * The snapshot time is taken here, inside the cache scope, so it is stored with the entry.
 */
export async function getGithubActivity(): Promise<GithubActivityResult> {
  "use cache";
  let result: GithubActivityResult;
  const fetchedAt = new Date().toISOString();
  try {
    result = await fetchGithubActivity({
      username: GITHUB_USERNAME,
      token: process.env.GITHUB_TOKEN ?? null,
      projects: contentProjects,
      fetchedAt,
    });
  } catch {
    result = { ok: false, reason: "network", fetchedAt, profileUrl: profile.links.github };
  }

  if (!result.ok) {
    cacheLife("minutes");
  } else if (
    result.data.contributionsStatus === "unavailable" ||
    (result.data.contributionsStatus === "ok" && result.data.languageBytes === null)
  ) {
    cacheLife({ stale: 300, revalidate: 15 * 60, expire: 24 * 60 * 60 });
  } else {
    cacheLife({ stale: 300, revalidate: 3 * 60 * 60, expire: 24 * 60 * 60 });
  }
  return result;
}

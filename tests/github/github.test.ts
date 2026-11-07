// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

// The cached wrapper is not exercised here; keep `next/cache` inert if it gets imported.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import {
  aggregatePrimaryLanguages,
  fetchGithubActivity,
  githubHeaders,
  matchProjectRepos,
  toRepo,
  type GithubRepo,
} from "@/lib/github";

const FETCHED_AT = "2026-11-08T12:00:00.000Z";

const user = { login: "kausikhussain", public_repos: 5, followers: 7, created_at: "2023-02-01T10:00:00Z" };

const repo = (name: string, over: Record<string, unknown> = {}) => ({
  name,
  fork: false,
  language: "TypeScript",
  pushed_at: "2026-10-01T00:00:00Z",
  html_url: `https://github.com/kausikhussain/${name}`,
  description: `${name} description`,
  stargazers_count: 0,
  homepage: null,
  ...over,
});

const repos = [
  repo("TripSync", { language: "TypeScript", pushed_at: "2026-11-01T00:00:00Z", stargazers_count: 2 }),
  repo("UberClone", { language: "JavaScript", pushed_at: "2026-09-01T00:00:00Z" }),
  repo("DI-UGMT", { language: "TeX", pushed_at: "2026-10-15T00:00:00Z" }),
  repo("Notes", { language: null, pushed_at: "2026-08-01T00:00:00Z" }),
  repo("Victus", { fork: true, language: "Python", pushed_at: "2026-11-05T00:00:00Z" }),
];

const calendar = {
  data: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 321,
          weeks: [
            {
              contributionDays: [
                { date: "2026-11-01", contributionCount: 0, contributionLevel: "NONE", color: "#ebedf0" },
                { date: "2026-11-02", contributionCount: 5, contributionLevel: "THIRD_QUARTILE", color: "#30a14e" },
              ],
            },
          ],
        },
      },
    },
  },
};

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

/** Routes mocked GitHub endpoints; records every call. */
function mockGithub(overrides: Partial<Record<"user" | "repos" | "graphql" | "languages", () => Response>> = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/graphql")) return overrides.graphql?.() ?? json(calendar);
    if (url.endsWith("/languages")) return overrides.languages?.() ?? json({ TypeScript: 1000, CSS: 250 });
    if (url.includes("/users/kausikhussain/repos")) return overrides.repos?.() ?? json(repos);
    if (url.endsWith("/users/kausikhussain")) return overrides.user?.() ?? json(user);
    return new Response("not found", { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchGithubActivity", () => {
  it("parses a successful response and aggregates correctly (forks excluded, languages counted)", async () => {
    const fetchMock = mockGithub();
    const result = await fetchGithubActivity({
      fetchedAt: FETCHED_AT,
      projects: [
        {
          slug: "tripsync",
          title: "TripSync",
          links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/TripSync", kind: "github" }],
        },
        {
          slug: "victus",
          title: "Victus",
          links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/victus/", kind: "github" }],
        },
        {
          slug: "other",
          title: "Elsewhere",
          links: [{ label: "Team repo", href: "https://github.com/someone-else/TripSync", kind: "github" }],
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { data } = result;

    expect(data.fetchedAt).toBe(FETCHED_AT);
    expect(data.user).toEqual({ publicRepos: 5, followers: 7, createdAt: "2023-02-01T10:00:00Z" });
    expect(data.repoCounts).toEqual({ listed: 5, original: 4, forked: 1, complete: true });

    // Python only appears on a fork, so it is not counted. The null-language repo is skipped.
    expect(data.languages.basis).toBe("repo-count");
    expect(data.languages.repoCount).toBe(4);
    expect(data.languages.total).toBe(3);
    expect(data.languages.items.map((i) => [i.language, i.value])).toEqual([
      ["JavaScript", 1],
      ["TeX", 1],
      ["TypeScript", 1],
    ]);
    expect(data.languages.items.some((i) => i.language === "Python")).toBe(false);

    // Recent: non-forks only, newest push first.
    expect(data.recent.map((r) => r.name)).toEqual(["TripSync", "DI-UGMT", "UberClone", "Notes"]);
    expect(data.recent[0].stars).toBe(2);

    // Pairs only match this user's repos (case-insensitive); forks are included and flagged.
    expect(data.pairs.map((p) => [p.projectSlug, p.repos.map((r) => [r.repo.name, r.repo.fork])])).toEqual([
      ["tripsync", [["TripSync", false]]],
      ["victus", [["Victus", true]]],
    ]);

    // Sends the documented headers, no Authorization without a token.
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Accept).toBe("application/vnd.github+json");
    expect(headers["X-GitHub-Api-Version"]).toBe("2022-11-28");
    expect(headers["User-Agent"]).toBe("kausik-portfolio");
    expect(headers.Authorization).toBeUndefined();
  });

  it("returns a rate-limited failure on 403 instead of throwing", async () => {
    mockGithub({
      user: () =>
        new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
          status: 403,
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Date.parse(FETCHED_AT) / 1000 + 600) },
        }),
    });
    const result = await fetchGithubActivity({ fetchedAt: FETCHED_AT });
    expect(result).toMatchObject({ ok: false, reason: "rate-limited", status: 403, retryAfterSeconds: 600 });
    expect(result).not.toHaveProperty("data");
  });

  it("treats 429 with Retry-After as rate-limited", async () => {
    mockGithub({ repos: () => new Response("slow down", { status: 429, headers: { "retry-after": "30" } }) });
    const result = await fetchGithubActivity({ fetchedAt: FETCHED_AT });
    expect(result).toMatchObject({ ok: false, reason: "rate-limited", status: 429, retryAfterSeconds: 30 });
  });

  it("returns failures for network errors, server errors and malformed JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(await fetchGithubActivity({ fetchedAt: FETCHED_AT })).toMatchObject({ ok: false, reason: "network" });

    mockGithub({ user: () => new Response("boom", { status: 502 }) });
    expect(await fetchGithubActivity({ fetchedAt: FETCHED_AT })).toMatchObject({ ok: false, reason: "http", status: 502 });

    mockGithub({ repos: () => new Response("{not json", { status: 200 }) });
    expect(await fetchGithubActivity({ fetchedAt: FETCHED_AT })).toMatchObject({ ok: false, reason: "malformed" });

    mockGithub({ repos: () => json({ message: "not a list" }) });
    expect(await fetchGithubActivity({ fetchedAt: FETCHED_AT })).toMatchObject({ ok: false, reason: "malformed" });
  });

  it("without a token: makes no GraphQL call and contributions are null", async () => {
    const fetchMock = mockGithub();
    const result = await fetchGithubActivity({ fetchedAt: FETCHED_AT, token: undefined });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.contributions).toBeNull();
    expect(result.data.contributionsStatus).toBe("no-token");
    expect(result.data.languageBytes).toBeNull();
    const urls = fetchMock.mock.calls.map(([u]) => String(u));
    expect(urls.some((u) => u.includes("graphql"))).toBe(false);
    expect(urls.some((u) => u.endsWith("/languages"))).toBe(false);
  });

  it("with a token: sends Authorization and parses the GraphQL calendar exactly", async () => {
    const fetchMock = mockGithub();
    const result = await fetchGithubActivity({ fetchedAt: FETCHED_AT, token: "ghp_test" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const graphqlCall = fetchMock.mock.calls.find(([u]) => String(u).endsWith("/graphql")) as unknown as [string, RequestInit];
    expect(graphqlCall).toBeDefined();
    expect(graphqlCall[1].method).toBe("POST");
    expect((graphqlCall[1].headers as Record<string, string>).Authorization).toBe("Bearer ghp_test");
    expect(JSON.parse(String(graphqlCall[1].body)).variables).toEqual({ login: "kausikhussain" });

    expect(result.data.contributionsStatus).toBe("ok");
    expect(result.data.contributions).toEqual({
      total: 321,
      weeks: [
        [
          { date: "2026-11-01", count: 0, level: 0 },
          { date: "2026-11-02", count: 5, level: 3 },
        ],
      ],
    });

    // Optional byte breakdown sampled from the 4 original repos (mock returns the same split each).
    expect(result.data.languageBytes).toMatchObject({ basis: "bytes", repoCount: 4, total: 5000 });
    expect(result.data.languageBytes?.items[0]).toMatchObject({ language: "TypeScript", value: 4000, share: 0.8 });
  });

  it("with a token: a failing GraphQL call degrades only the calendar", async () => {
    mockGithub({ graphql: () => json({ errors: [{ message: "Bad credentials" }] }) });
    const result = await fetchGithubActivity({ fetchedAt: FETCHED_AT, token: "ghp_test" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.contributions).toBeNull();
    expect(result.data.contributionsStatus).toBe("unavailable");
    expect(result.data.repoCounts.original).toBe(4);
  });
});

describe("pure helpers", () => {
  it("only adds Authorization when a token is set", () => {
    expect(githubHeaders()).not.toHaveProperty("Authorization");
    expect(githubHeaders("abc").Authorization).toBe("Bearer abc");
  });

  it("aggregates by repo count and ignores forks", () => {
    const list: GithubRepo[] = [
      toRepo(repo("a", { language: "Kotlin" })),
      toRepo(repo("b", { language: "Kotlin" })),
      toRepo(repo("c", { language: "Go" })),
      toRepo(repo("d", { language: "Go", fork: true })),
      toRepo(repo("e", { language: "Go", fork: true })),
    ];
    const out = aggregatePrimaryLanguages(list);
    expect(out.items).toEqual([
      { language: "Kotlin", value: 2, share: 2 / 3 },
      { language: "Go", value: 1, share: 1 / 3 },
    ]);
  });

  it("ignores non-GitHub and non-github-kind links when pairing", () => {
    const list = [toRepo(repo("Site"))];
    expect(
      matchProjectRepos(
        [
          {
            slug: "x",
            title: "X",
            links: [
              { label: "Live", href: "https://github.com/kausikhussain/Site", kind: "live" },
              { label: "Elsewhere", href: "https://gitlab.com/kausikhussain/Site", kind: "github" },
            ],
          },
        ],
        list,
        "kausikhussain",
      ),
    ).toEqual([]);
  });
});

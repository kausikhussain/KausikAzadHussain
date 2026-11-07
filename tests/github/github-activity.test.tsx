import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { profile } from "@/content";
import { GithubActivityView } from "@/components/sections/github-activity";
import type { GithubActivityData, GithubActivityResult, GithubRepo } from "@/lib/github";

const repo = (name: string, over: Partial<GithubRepo> = {}): GithubRepo => ({
  name,
  url: `https://github.com/kausikhussain/${name}`,
  description: `${name} description`,
  language: "TypeScript",
  stars: 0,
  pushedAt: "2026-11-01T09:30:00Z",
  homepage: null,
  fork: false,
  ...over,
});

function makeData(over: Partial<GithubActivityData> = {}): GithubActivityData {
  return {
    username: "kausikhussain",
    profileUrl: "https://github.com/kausikhussain",
    fetchedAt: "2026-11-08T12:05:00.000Z",
    user: { publicRepos: 23, followers: 9, createdAt: "2023-02-01T10:00:00Z" },
    repoCounts: { listed: 23, original: 17, forked: 6, complete: true },
    languages: {
      basis: "repo-count",
      repoCount: 17,
      total: 15,
      items: [
        { language: "TypeScript", value: 7, share: 7 / 15 },
        { language: "JavaScript", value: 4, share: 4 / 15 },
        { language: "Python", value: 2, share: 2 / 15 },
        { language: "Kotlin", value: 1, share: 1 / 15 },
        { language: "TeX", value: 1, share: 1 / 15 },
      ],
    },
    languageBytes: null,
    recent: [repo("TripSync", { stars: 3 }), repo("DI-UGMT", { language: "TeX", description: null })],
    pairs: [
      {
        projectSlug: "jansehat",
        projectTitle: "JanSehat",
        repos: [{ label: "Source (Kausik's fork)", repo: repo("Jansehat", { fork: true }) }],
      },
    ],
    contributions: null,
    contributionsStatus: "no-token",
    ...over,
  };
}

const ok = (over?: Partial<GithubActivityData>): GithubActivityResult => ({ ok: true, data: makeData(over) });

describe("GithubActivityView", () => {
  it("renders the section shell and stats straight from the data", () => {
    render(<GithubActivityView data={ok()} />);
    expect(document.getElementById("github")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Commits, not claims." })).toBeInTheDocument();

    const stats = screen.getByTestId("github-stats");
    expect(within(stats).getByText("23")).toBeInTheDocument();
    expect(within(stats).getByText("17 original, 6 forked")).toBeInTheDocument();
    expect(within(stats).getByText("5")).toBeInTheDocument(); // distinct primary languages
    expect(within(stats).getByText("2023")).toBeInTheDocument();
  });

  it("labels the language breakdown as repo counts, not lines of code", () => {
    render(<GithubActivityView data={ok()} />);
    const table = screen.getByRole("table", { name: /Primary language of 15 original repos/ });
    expect(table).toHaveTextContent(/not lines of code/);
    expect(table).toHaveTextContent(/2 more report no language/);
    expect(within(table).getByRole("rowheader", { name: /TypeScript/ })).toBeInTheDocument();
    expect(within(table).getByText("47%")).toBeInTheDocument();
  });

  it("lists recent repos, pairs and links to GitHub", () => {
    render(<GithubActivityView data={ok()} />);
    const recent = screen.getByRole("list", { name: /most recently pushed/i });
    expect(within(recent).getAllByRole("listitem")).toHaveLength(2);
    expect(within(recent).getByRole("link", { name: /TripSync/ })).toHaveAttribute(
      "href",
      "https://github.com/kausikhussain/TripSync",
    );
    expect(within(recent).getByText("3 stars")).toBeInTheDocument();
    // Pushed timestamp is a machine-readable <time>.
    expect(recent.querySelector("time")).toHaveAttribute("dateTime", "2026-11-01T09:30:00Z");

    expect(screen.getByRole("link", { name: /JanSehat/ })).toHaveAttribute("href", "/projects/jansehat");
    expect(screen.getByText("Fork")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /View all on GitHub/ })).toHaveAttribute("href", profile.links.github);
    expect(screen.getByTestId("github-provenance")).toHaveTextContent(
      "Source: GitHub REST API · updated 8 Nov 2026, 12:05 UTC",
    );
  });

  it("shows the token note (and no heatmap) without contributions", () => {
    render(<GithubActivityView data={ok()} />);
    expect(screen.getByTestId("contributions-note")).toHaveTextContent(
      "Contribution calendar appears when the site has a GitHub token.",
    );
    expect(screen.queryByTestId("contribution-total")).toBeNull();
    expect(screen.getByRole("link", { name: /See contributions on GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/kausikhussain",
    );
  });

  it("renders the heatmap with the exact API total when contributions exist", () => {
    const weeks = Array.from({ length: 53 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = new Date(Date.UTC(2025, 10, 9 + w * 7 + d)).toISOString().slice(0, 10);
        return { date, count: d === 3 ? 2 : 0, level: (d === 3 ? 2 : 0) as 0 | 2 };
      }),
    );
    render(
      <GithubActivityView
        data={ok({ contributionsStatus: "ok", contributions: { total: 1234, weeks } })}
      />,
    );
    expect(screen.getByTestId("contribution-total")).toHaveTextContent("1,234");
    expect(screen.getByRole("img", { name: /1,234 contributions in the last year/ })).toBeInTheDocument();
    expect(document.querySelectorAll("svg rect")).toHaveLength(53 * 7);
    expect(document.querySelector("svg")?.innerHTML).not.toMatch(/NaN/);
    expect(screen.getByRole("table", { name: /Contributions per month/ })).toBeInTheDocument();
    expect(screen.getByTestId("github-provenance")).toHaveTextContent("GraphQL API");
  });

  it("renders the honest fallback with no numbers when GitHub is unavailable", () => {
    const { container } = render(
      <GithubActivityView
        data={{
          ok: false,
          reason: "rate-limited",
          status: 403,
          retryAfterSeconds: 600,
          fetchedAt: "2026-11-08T12:00:00.000Z",
          profileUrl: "https://github.com/kausikhussain",
        }}
      />,
    );
    const box = screen.getByTestId("github-unavailable");
    expect(box).toHaveTextContent("GitHub data is temporarily unavailable — view the profile on GitHub");
    expect(within(box).getByRole("link", { name: /view the profile on GitHub/ })).toHaveAttribute(
      "href",
      profile.links.github,
    );
    expect(box).toHaveTextContent(/rate limit/i);
    expect(screen.queryByTestId("github-stats")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    // No stats or counts anywhere: the only digits are the status code and the timestamp.
    const text = (container.textContent ?? "").replace(/8 Nov 2026, 12:00 UTC/, "").replace("403", "");
    expect(text.replace(/^[\s\S]*?Commits, not claims\./, "")).not.toMatch(/\d/);
  });
});

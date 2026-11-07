import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Section } from "@/components/layout/section";
import { Reveal } from "@/components/motion/reveal";
import { ContributionHeatmap } from "@/components/github/contribution-heatmap";
import { formatDate, formatDateTime } from "@/components/github/format";
import { LanguageBreakdown } from "@/components/github/language-breakdown";
import { buildLanguageColors, languageStyle, type LanguageColors } from "@/components/github/palette";
import { RelativeTime } from "@/components/github/relative-time";
import { profile } from "@/content";
import {
  getGithubActivity,
  type GithubActivityData,
  type GithubActivityResult,
  type GithubFailureReason,
  type GithubRepo,
} from "@/lib/github";
import { cn } from "@/lib/utils";

const LINK =
  "group/link inline-flex min-h-10 items-center gap-2 text-sm text-foreground underline decoration-hairline underline-offset-[6px] transition-colors hover:decoration-signal";

function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(LINK, className)}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
      <ArrowUpRight
        aria-hidden
        className="size-3.5 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
      />
    </a>
  );
}

function SubHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="label-mono flex items-center gap-3 text-foreground/80">
      <span aria-hidden className="h-px w-6 bg-hairline" />
      {children}
    </h3>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---------------------------------------------------------------------------

function Stats({ data }: { data: GithubActivityData }) {
  const { repoCounts, languages, user } = data;
  const sinceYear = new Date(Date.parse(user.createdAt)).getUTCFullYear();
  const stats: { label: string; value: ReactNode; srValue?: string; note: string }[] = [
    {
      label: "Public repositories",
      value: user.publicRepos,
      note: `on github.com/${data.username}`,
    },
    {
      label: "Original · forked",
      value: (
        <>
          {repoCounts.original}
          <span className="mx-2 text-muted-foreground">·</span>
          {repoCounts.forked}
        </>
      ),
      srValue: `${repoCounts.original} original, ${repoCounts.forked} forked`,
      note: repoCounts.complete
        ? `of ${plural(repoCounts.listed, "listed repo")}`
        : `among the ${repoCounts.listed} most recently pushed`,
    },
    {
      label: "Primary languages",
      value: languages.items.length,
      note: `across ${plural(repoCounts.original, "original repo")}`,
    },
    {
      label: "On GitHub since",
      value: Number.isFinite(sinceYear) ? sinceYear : "—",
      note: `joined ${formatDate(user.createdAt)}`,
    },
  ];

  return (
    <dl className="grid grid-cols-2 border-y border-hairline lg:grid-cols-4" data-testid="github-stats">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={cn(
            "flex flex-col gap-2 px-1 py-6 sm:px-5 md:py-8",
            i % 2 === 1 && "border-l border-hairline pl-4",
            i >= 2 && "border-t border-hairline lg:border-t-0",
            i === 2 && "lg:border-l",
          )}
        >
          <dt className="label-mono">{s.label}</dt>
          <dd className="order-first font-mono text-[clamp(2rem,4.5vw,3.25rem)] leading-none tabular-nums text-foreground">
            {s.srValue ? (
              <>
                <span aria-hidden>{s.value}</span>
                <span className="sr-only">{s.srValue}</span>
              </>
            ) : (
              s.value
            )}
          </dd>
          <dd className="text-xs text-muted-foreground">{s.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function Languages({ data, colors }: { data: GithubActivityData; colors: LanguageColors }) {
  const { languages, languageBytes } = data;
  const withoutLanguage = languages.repoCount - languages.total;
  const caption =
    `Primary language of ${plural(languages.total, "original repo")}, counted per repository (not lines of code)` +
    (withoutLanguage > 0 ? `; ${withoutLanguage} more report no language.` : ".");

  return (
    <div>
      <SubHeading>Languages</SubHeading>
      <div className="mt-6">
        <LanguageBreakdown breakdown={languages} colors={colors} caption={caption} />
      </div>
      {languageBytes ? (
        <div className="mt-10">
          <h4 className="label-mono">By bytes of code</h4>
          <div className="mt-4">
            <LanguageBreakdown
              breakdown={languageBytes}
              colors={colors}
              caption={`Bytes per language as measured by GitHub across the ${plural(languageBytes.repoCount, "most recently pushed original repo")}.`}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LanguageTag({ language, colors }: { language: string | null; colors: LanguageColors }) {
  if (!language) return null;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="size-2 rounded-full" style={languageStyle(language, colors)} />
      {language}
    </span>
  );
}

function RecentActivity({ repos, colors }: { repos: GithubRepo[]; colors: LanguageColors }) {
  return (
    <div>
      <SubHeading>Recently pushed</SubHeading>
      {repos.length ? (
        <ol className="mt-4" aria-label="Most recently pushed original repositories">
          {repos.map((repo) => (
            <li key={repo.name} className="border-b border-hairline py-4 last:border-b-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <ExternalLink href={repo.url} className="min-w-0 break-all font-mono text-[0.95rem] no-underline hover:text-signal">
                  {repo.name}
                </ExternalLink>
                {repo.pushedAt ? (
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    <span className="sr-only">Last pushed </span>
                    <RelativeTime iso={repo.pushedAt} />
                  </span>
                ) : null}
              </div>
              {repo.description ? (
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{repo.description}</p>
              ) : null}
              {repo.language || repo.stars > 0 ? (
                <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-ink-soft">
                  <LanguageTag language={repo.language} colors={colors} />
                  {repo.stars > 0 ? (
                    <span>
                      <span aria-hidden>★ </span>
                      {plural(repo.stars, "star")}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No original repositories with a recorded push yet.</p>
      )}
    </div>
  );
}

function Contributions({ data }: { data: GithubActivityData }) {
  return (
    <div>
      <SubHeading>Contribution calendar</SubHeading>
      <div className="mt-6">
        {data.contributionsStatus === "ok" && data.contributions ? (
          <ContributionHeatmap calendar={data.contributions} />
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-hairline p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <p className="text-sm leading-relaxed text-muted-foreground" data-testid="contributions-note">
              {data.contributionsStatus === "no-token"
                ? "Contribution calendar appears when the site has a GitHub token."
                : "GitHub's contribution calendar couldn't be loaded this time. It retries automatically."}
            </p>
            <ExternalLink href={data.profileUrl} className="shrink-0">
              See contributions on GitHub
            </ExternalLink>
          </div>
        )}
      </div>
    </div>
  );
}

function Pairs({ data, colors }: { data: GithubActivityData; colors: LanguageColors }) {
  if (!data.pairs.length) return null;
  return (
    <div>
      <SubHeading>Case study ↔ repository</SubHeading>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.pairs.map((pair) => (
          <li key={pair.projectSlug} className="flex flex-col rounded-2xl border border-hairline bg-card/40 p-5">
            <p className="label-mono">Case study</p>
            <Link
              href={`/projects/${pair.projectSlug}`}
              className="group/link mt-2 inline-flex min-h-10 items-center gap-2 text-foreground"
            >
              <span className="display text-[1.7rem] leading-tight">{pair.projectTitle}</span>
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:translate-x-1 group-hover/link:text-signal"
              />
            </Link>
            <p aria-hidden className="my-3 font-mono text-xs text-muted-foreground">
              ↕
            </p>
            <ul className="mt-auto space-y-3 border-t border-hairline pt-3" aria-label={`Repositories for ${pair.projectTitle}`}>
              {pair.repos.map(({ repo }) => (
                <li key={repo.name}>
                  <ExternalLink href={repo.url} className="break-all font-mono text-[0.85rem] no-underline hover:text-signal">
                    {repo.name}
                  </ExternalLink>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                    {repo.fork ? (
                      <span className="rounded-full border border-hairline px-2 py-0.5 uppercase tracking-[0.14em] text-ink-soft">
                        Fork
                      </span>
                    ) : null}
                    <LanguageTag language={repo.language} colors={colors} />
                    {repo.pushedAt ? (
                      <span>
                        pushed <RelativeTime iso={repo.pushedAt} />
                      </span>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Provenance({ fetchedAt, graphql }: { fetchedAt: string; graphql: boolean }) {
  return (
    <div className="flex flex-col gap-3 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground" data-testid="github-provenance">
        Source: GitHub REST API{graphql ? " + GraphQL API" : ""} · updated{" "}
        <time dateTime={fetchedAt}>{formatDateTime(fetchedAt)}</time>
      </p>
      <ExternalLink href={profile.links.github}>View all on GitHub</ExternalLink>
    </div>
  );
}

// ---------------------------------------------------------------------------

const REASON_LABEL: Record<GithubFailureReason, string> = {
  "rate-limited": "GitHub API rate limit reached",
  http: "GitHub returned an error",
  network: "GitHub could not be reached",
  malformed: "Unexpected response from GitHub",
};

function Unavailable({ result }: { result: Extract<GithubActivityResult, { ok: false }> }) {
  return (
    <Reveal>
      <div role="status" className="rounded-2xl border border-hairline bg-card/40 p-6 sm:p-10" data-testid="github-unavailable">
        <p className="label-mono">
          {REASON_LABEL[result.reason]}
          {result.status ? ` · ${result.status}` : ""}
        </p>
        <p className="display mt-4 max-w-2xl text-[clamp(1.6rem,3.4vw,2.4rem)] leading-tight text-foreground">
          GitHub data is temporarily unavailable —{" "}
          <a
            href={profile.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-hairline underline-offset-[6px] transition-colors hover:decoration-signal"
          >
            view the profile on GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          No numbers are shown rather than stale or estimated ones. Last checked{" "}
          <time dateTime={result.fetchedAt}>{formatDateTime(result.fetchedAt)}</time>; it retries automatically.
        </p>
      </div>
    </Reveal>
  );
}

function ActivityBody({ data }: { data: GithubActivityData }) {
  const colors = buildLanguageColors(data.languages);
  return (
    <div className="space-y-16 md:space-y-20">
      <Reveal>
        <Stats data={data} />
      </Reveal>
      <div className="grid gap-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <Reveal>
          <Languages data={data} colors={colors} />
        </Reveal>
        <Reveal delay={0.08}>
          <RecentActivity repos={data.recent} colors={colors} />
        </Reveal>
      </div>
      <Reveal>
        <Contributions data={data} />
      </Reveal>
      {data.pairs.length ? (
        <Reveal>
          <Pairs data={data} colors={colors} />
        </Reveal>
      ) : null}
      <Provenance fetchedAt={data.fetchedAt} graphql={data.contributionsStatus === "ok"} />
    </div>
  );
}

/** Pure presentational section: renders exactly what `data` contains (or the honest fallback). */
export function GithubActivityView({ data }: { data: GithubActivityResult }) {
  return (
    <Section
      id="github"
      index="06"
      eyebrow="Open source"
      title="Commits, not claims."
      intro={
        <p>
          Pulled server-side from GitHub&apos;s public API and refreshed every few hours. Every number here comes
          straight from the response; when GitHub can&apos;t be reached, this section says so instead of guessing.
        </p>
      }
    >
      {data.ok ? <ActivityBody data={data.data} /> : <Unavailable result={data} />}
    </Section>
  );
}

/** Server component: awaits the cached, prerendered GitHub snapshot. */
export async function GithubActivity() {
  const data = await getGithubActivity();
  return <GithubActivityView data={data} />;
}

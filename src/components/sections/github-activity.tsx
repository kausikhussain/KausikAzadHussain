import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ContributionHeatmap } from "@/components/github/contribution-heatmap";
import { formatDate, formatDateTime } from "@/components/github/format";
import { LanguageBreakdown } from "@/components/github/language-breakdown";
import { buildLanguageColors, languageStyle, type LanguageColors } from "@/components/github/palette";
import { RelativeTime } from "@/components/github/relative-time";
import { SignalTrace } from "@/components/github/signal-trace";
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

/** Instrument-panel heading: channel tag + mono label. */
function PanelHeading({ channel, children, aside }: { channel: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hairline pb-4">
      <h3 className="label-mono flex items-center gap-3 text-foreground/85">
        <span aria-hidden className="rounded-md border border-hairline bg-background/50 px-1.5 py-0.5 text-[0.58rem] text-signal">
          {channel}
        </span>
        {children}
      </h3>
      {aside}
    </div>
  );
}

const panel = "relative overflow-hidden rounded-[1.5rem] p-5 sm:p-7";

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
          <span className="mx-[0.12em] text-muted-foreground/60">/</span>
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
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] border border-hairline bg-hairline lg:grid-cols-4" data-testid="github-stats">
      {stats.map((s, i) => (
        <div key={s.label} className="mat-brushed relative flex min-w-0 flex-col gap-3 rounded-none border-0 px-4 py-6 sm:px-6 md:py-9">
          <span
            aria-hidden
            className={cn(
              "absolute left-4 top-4 size-1.5 rounded-full sm:left-6",
              i === 0 ? "bg-signal shadow-[0_0_10px_var(--signal)]" : "bg-foreground/20",
            )}
          />
          <dt className="label-mono mt-3 text-[0.62rem] sm:text-[0.7rem]">{s.label}</dt>
          <dd className="text-metal order-first mt-5 font-mono text-[clamp(2.6rem,6.4vw,5.75rem)] font-medium leading-[0.9] tracking-[-0.04em] tabular-nums">
            {s.srValue ? (
              <>
                <span aria-hidden>{s.value}</span>
                <span className="sr-only">{s.srValue}</span>
              </>
            ) : (
              s.value
            )}
          </dd>
          <dd className="text-xs leading-relaxed text-muted-foreground">{s.note}</dd>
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
    <div className={cn(panel, "mat-frost h-full")}>
      <PanelHeading channel="CH·B">Language spectrum</PanelHeading>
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
    <div className={cn(panel, "mat-brushed h-full")}>
      <PanelHeading
        channel="CH·C"
        aside={
          <span aria-hidden className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-success">
            <span className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-pulse-soft" />
              <span className="relative m-auto size-1.5 rounded-full bg-success" />
            </span>
            Feed
          </span>
        }
      >
        Recently pushed
      </PanelHeading>
      {repos.length ? (
        <ol className="relative mt-2" aria-label="Most recently pushed original repositories">
          {/* Feed spine */}
          <span aria-hidden className="absolute bottom-6 left-[0.3rem] top-6 w-px bg-linear-to-b from-signal/60 via-hairline to-transparent" />
          {repos.map((repo, i) => (
            <li key={repo.name} className="relative grid grid-cols-[1.25rem_1fr] gap-x-3 border-b border-hairline py-4 last:border-b-0">
              <span
                aria-hidden
                className={cn(
                  "relative z-10 mt-[0.45rem] size-[0.65rem] rounded-full border",
                  i === 0
                    ? "border-signal bg-signal shadow-[0_0_12px_var(--signal)]"
                    : "border-foreground/30 bg-[var(--charcoal)]",
                )}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <ExternalLink
                    href={repo.url}
                    className="min-h-8 min-w-0 break-all font-mono text-[0.98rem] text-foreground no-underline hover:text-signal"
                  >
                    {repo.name}
                  </ExternalLink>
                  {repo.pushedAt ? (
                    <span className="shrink-0 rounded-full border border-hairline bg-background/40 px-2.5 py-0.5 font-mono text-[0.68rem] text-muted-foreground">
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
              </div>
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
    <div className={cn(panel, "mat-frost")}>
      <PanelHeading channel="CH·D">Contribution calendar</PanelHeading>
      <div className="mt-6">
        {data.contributionsStatus === "ok" && data.contributions ? (
          <ContributionHeatmap calendar={data.contributions} />
        ) : (
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl border border-dashed border-hairline p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            {/* A blank calendar well: shows the instrument without inventing any readings. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle,color-mix(in_oklab,var(--foreground)_10%,transparent)_1.6px,transparent_2px)] [background-size:13px_13px] [mask-image:linear-gradient(to_right,black,transparent_85%)]"
            />
            <p className="relative text-sm leading-relaxed text-muted-foreground" data-testid="contributions-note">
              {data.contributionsStatus === "no-token"
                ? "Contribution calendar appears when the site has a GitHub token."
                : "GitHub's contribution calendar couldn't be loaded this time. It retries automatically."}
            </p>
            <ExternalLink href={data.profileUrl} className="relative shrink-0">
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
      <PanelHeading channel="CH·E">Case study ↔ repository</PanelHeading>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.pairs.map((pair) => (
          <li key={pair.projectSlug} className="mat-frost group/pair relative flex flex-col overflow-hidden rounded-[1.35rem] p-5 sm:p-6">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-signal/50 to-transparent"
            />
            <p className="label-mono text-[0.62rem]">Case study</p>
            <Link
              href={`/projects/${pair.projectSlug}`}
              className="group/link mt-2 inline-flex min-h-10 items-center gap-2 text-foreground"
            >
              <span className="display-grotesk text-[1.35rem] leading-none tracking-[-0.02em]">{pair.projectTitle}</span>
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:translate-x-1 group-hover/link:text-signal"
              />
            </Link>
            <span aria-hidden className="my-3 flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
              <span className="h-px flex-1 bg-hairline" />
              linked source
              <span className="h-px flex-1 bg-hairline" />
            </span>
            <ul className="mt-auto space-y-3" aria-label={`Repositories for ${pair.projectTitle}`}>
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
      <div
        role="status"
        className="mat-brushed relative overflow-hidden rounded-[1.75rem] p-6 sm:p-10 md:p-14"
        data-testid="github-unavailable"
      >
        {/* Flatline: the wall without a signal. Decorative, carries no data. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-linear-to-r from-transparent via-warning/40 to-transparent"
        />
        <p className="label-mono relative flex items-center gap-2.5 text-warning">
          <span aria-hidden className="size-1.5 rounded-full bg-warning" />
          {REASON_LABEL[result.reason]}
          {result.status ? ` · ${result.status}` : ""}
        </p>
        <p className="display relative mt-5 max-w-3xl text-[clamp(1.8rem,4vw,3.2rem)] leading-tight text-foreground">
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
        <p className="relative mt-5 max-w-2xl text-sm text-muted-foreground">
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
    <div className="space-y-4 md:space-y-5">
      <Reveal>
        <Stats data={data} />
      </Reveal>
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Reveal className="min-w-0">
          <Languages data={data} colors={colors} />
        </Reveal>
        <Reveal delay={0.08} className="min-w-0">
          <RecentActivity repos={data.recent} colors={colors} />
        </Reveal>
      </div>
      <Reveal>
        <Contributions data={data} />
      </Reveal>
      {data.pairs.length ? (
        <Reveal className="pt-8 md:pt-12">
          <Pairs data={data} colors={colors} />
        </Reveal>
      ) : null}
      <div className="pt-8">
        <Provenance fetchedAt={data.fetchedAt} graphql={data.contributionsStatus === "ok"} />
      </div>
    </div>
  );
}

/** Pure presentational section: renders exactly what `data` contains (or the honest fallback). */
export function GithubActivityView({ data }: { data: GithubActivityResult }) {
  // Note for the fallback: every digit in this header sits *before* the title.
  return (
    <section id="github" aria-labelledby="github-title" className="relative isolate scroll-mt-20 overflow-hidden py-28 md:py-40">
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 -z-20 opacity-30 [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_70%,transparent)]"
      />
      <div className="container-wide">
        <header className="relative mb-12 grid gap-8 md:mb-16 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal y={12}>
              <p className="label-mono flex flex-wrap items-center gap-3">
                <span className="text-signal">06</span>
                <span aria-hidden className="h-px w-8 bg-hairline" />
                <span>Open source</span>
                <span aria-hidden className="text-foreground/25">/</span>
                <span>Telemetry</span>
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 id="github-title" className="mt-6 text-foreground">
                <span className="display-grotesk block text-[clamp(2.6rem,7.4vw,8.5rem)]">Commits,</span>{" "}
                <span className="display block text-[clamp(2.4rem,6vw,6rem)] italic leading-[0.95]">
                  not <span className="text-gradient-signal pr-[0.08em]">claims</span>.
                </span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="lg:col-span-4 lg:pb-3">
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              Pulled server-side from GitHub&apos;s public API and refreshed every few hours. Every number here comes
              straight from the response; when GitHub can&apos;t be reached, this section says so instead of guessing.
            </p>
            <p
              className={cn(
                "mt-5 inline-flex items-center gap-2.5 rounded-full border px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.18em]",
                data.ok ? "border-success/30 bg-success/10 text-success" : "border-warning/35 bg-warning/10 text-warning",
              )}
            >
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              {data.ok ? "Signal · live from GitHub" : "Signal lost · showing no data"}
            </p>
          </Reveal>
          <SignalTrace className="lg:col-span-12" calm={data.ok} />
        </header>
        {data.ok ? <ActivityBody data={data.data} /> : <Unavailable result={data} />}
      </div>
    </section>
  );
}

/** Server component: awaits the cached, prerendered GitHub snapshot. */
export async function GithubActivity() {
  const data = await getGithubActivity();
  return <GithubActivityView data={data} />;
}

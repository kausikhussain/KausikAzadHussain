import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Download } from "lucide-react";
import { profile } from "@/content";
import { RESUME_FILENAME, getResumeData, type ResumeProject } from "@/lib/resume-pdf";
import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: "Résumé",
  description: `Résumé of ${profile.name}: ${profile.title}. Education, selected projects, skills, achievements and leadership.`,
  alternates: { canonical: "/resume" },
};

/**
 * Print isolation: on paper only the résumé article is shown, in ink-on-white tokens, on A4.
 * Fixed chrome (header, 3D canvas, KAI launcher, grain) is hidden regardless of who owns it.
 */
const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm 15mm; }
  html, body { background: #fff !important; }
  body * { visibility: hidden; }
  #resume, #resume * { visibility: visible; }
  #resume {
    position: absolute; inset: 0 auto auto 0; width: 100%;
    --foreground: #0c1120; --muted-foreground: #4f5769; --ink-soft: #3a4256;
    --signal: #1f4fe0; --hairline: rgb(12 17 32 / 0.16); --card: #fff;
  }
  #resume a { text-decoration: none; }
  #resume .avoid-break { break-inside: avoid; }
}
`;

const actionClass =
  "inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-sm text-foreground transition-colors hover:border-foreground/40";

function Block({ label, children }: { label: string; children: ReactNode }) {
  const id = `resume-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="grid gap-3 border-t border-hairline py-7 md:grid-cols-[10rem_1fr] md:gap-8 print:grid-cols-[8.5rem_1fr] print:gap-6 print:py-4">
      <h2 id={id} className="label-mono pt-0.5 text-signal">
        {label}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function ProjectEntry({ project }: { project: ResumeProject }) {
  return (
    <article className="avoid-break border-b border-hairline pb-5 last:border-0 last:pb-0 print:pb-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h3 className="text-base font-medium text-foreground">
          <Link href={`/projects/${project.slug}`} className="hover:text-signal">
            {project.title}
          </Link>
          <span className="font-normal text-muted-foreground">
            {" "}
            · {project.team} · {project.role}
          </span>
        </h3>
        <p className="shrink-0 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">
          {project.year} · {project.status}
        </p>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{project.tagline}</p>
      {project.recognition ? <p className="mt-1 text-sm text-signal">{project.recognition}</p> : null}
      {project.highlights.length ? (
        <ul className="mt-2 space-y-1 text-sm leading-relaxed text-muted-foreground">
          {project.highlights.map((h) => (
            <li key={h} className="flex gap-2.5">
              <span aria-hidden className="mt-[0.6em] h-px w-2.5 shrink-0 bg-signal" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {project.stack.length ? (
        <p className="mt-2 font-mono text-[0.68rem] tracking-[0.04em] text-muted-foreground">{project.stack.join(" · ")}</p>
      ) : null}
    </article>
  );
}

export default function ResumePage() {
  const data = getResumeData();

  return (
    <div className="relative pb-24 pt-28 md:pb-32 md:pt-36 print:p-0">
      <style>{PRINT_CSS}</style>

      <div className="container-x">
        {/* Actions */}
        <div className="no-print mx-auto mb-8 flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft aria-hidden className="size-4" />
            Back to portfolio
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/resume/pdf"
              download={RESUME_FILENAME}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
            >
              <Download aria-hidden className="size-4" />
              Download PDF
            </a>
            <PrintButton className={actionClass} />
          </div>
        </div>

        <article
          id="resume"
          className="mx-auto max-w-4xl rounded-2xl border border-hairline bg-card px-5 py-8 sm:px-10 sm:py-12 md:px-14 print:max-w-none print:rounded-none print:border-0 print:bg-white print:p-0"
        >
          <header className="pb-8 print:pb-5">
            <p className="label-mono">Résumé</p>
            <h1 className="display mt-4 text-[clamp(2.6rem,7vw,4.5rem)] text-foreground print:text-[2.6rem]">{data.name}</h1>
            <p className="mt-3 text-base text-ink-soft">{data.title}</p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground" aria-label="Contact details">
              <li>{data.location}</li>
              <li>
                <a href={`mailto:${data.email}`} className="text-foreground underline decoration-hairline underline-offset-4 hover:decoration-signal">
                  {data.email}
                </a>
              </li>
              {data.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                    <span className="sr-only">{l.label}: </span>
                    {l.display}
                  </a>
                </li>
              ))}
            </ul>
          </header>

          <Block label="Profile">
            <p className="text-[0.95rem] leading-relaxed text-ink-soft">{data.summary}</p>
            <p className="mt-2 text-sm text-muted-foreground">{data.availability}.</p>
          </Block>

          <Block label="Education">
            <ul className="space-y-3">
              {data.education.map((e) => (
                <li key={e.institution} className="avoid-break flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <p className="text-sm">
                    <span className="font-medium text-foreground">{e.institution}</span>
                    {e.location ? <span className="text-muted-foreground">, {e.location}</span> : null}
                    <span className="block text-muted-foreground">
                      {e.credential}
                      {e.score ? ` · ${e.score}` : ""}
                    </span>
                  </p>
                  <p className="shrink-0 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">{e.period}</p>
                </li>
              ))}
            </ul>
          </Block>

          <Block label="Selected work">
            <div className="space-y-5 print:space-y-3">
              {data.featured.map((p) => (
                <ProjectEntry key={p.slug} project={p} />
              ))}
            </div>
          </Block>

          <Block label="Also built">
            <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              {data.other.map((p) => (
                <li key={p.slug} className="avoid-break">
                  <Link href={`/projects/${p.slug}`} className="font-medium text-foreground hover:text-signal">
                    {p.title}
                  </Link>{" "}
                  ({p.team.toLowerCase()}, {p.year}) — {p.tagline}
                </li>
              ))}
            </ul>
          </Block>

          <Block label="Skills">
            <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              {data.skills.map((g) => (
                <div key={g.label} className="avoid-break">
                  <dt className="font-medium text-foreground">{g.label}</dt>
                  <dd className="text-muted-foreground">{g.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block label="Achievements">
            <ul className="space-y-2 text-sm">
              {data.achievements.map((a) => (
                <li key={`${a.event}-${a.year}`} className="avoid-break flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <p>
                    <span className="font-medium text-foreground">{a.event}</span>
                    <span className="text-muted-foreground"> — {a.label}</span>
                  </p>
                  <p className="shrink-0 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">{a.year}</p>
                </li>
              ))}
            </ul>
          </Block>

          <Block label="Leadership">
            <ul className="space-y-2 text-sm">
              {data.leadership.map((l) => (
                <li key={`${l.role}-${l.period}`} className="avoid-break flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <p>
                    <span className="font-medium text-foreground">{l.role}</span>
                    <span className="text-muted-foreground"> · {l.org}</span>
                  </p>
                  <p className="shrink-0 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">{l.period}</p>
                </li>
              ))}
            </ul>
          </Block>
        </article>
      </div>
    </div>
  );
}

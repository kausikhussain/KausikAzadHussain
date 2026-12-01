import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { profile, siteArtwork, skillClusters } from "@/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { DossierStage } from "@/components/about/dossier-stage";
import { IdentityPlate } from "@/components/about/identity-plate";
import { KeywordBand } from "@/components/about/keyword-band";
import { TimelineSpine } from "@/components/about/timeline-spine";
import { buildTimeline } from "@/components/about/timeline-data";
import { coordinatesFor } from "@/components/about/places";

/** Résumé PDF filename derived from the name, e.g. "SK-Kausik-Hussain-Resume.pdf". */
const RESUME_FILENAME = `${profile.name.replace(/\s+/g, "-")}-Resume.pdf`;

/** Keyword band, second row: evidenced (non-"familiar") skills from the AI, ML, real-time and creative clusters. */
const BAND_CLUSTERS = ["ai", "ml", "realtime", "creative"];
const bandSkills = [
  ...new Set(
    skillClusters
      .filter((c) => BAND_CLUSTERS.includes(c.id))
      .flatMap((c) => c.skills.filter((s) => s.depth !== "familiar").map((s) => s.name)),
  ),
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Small mono chapter marker used down the dossier ("A · Story"). */
function Chapter({ letter, children }: { letter: string; children: ReactNode }) {
  return (
    <p className="label-mono flex items-center gap-3">
      <span className="text-signal">{letter}</span>
      <span aria-hidden className="h-px w-6 bg-hairline" />
      {children}
    </p>
  );
}

/**
 * About, chamber 01 ("dossier"): an asymmetric editorial composition. Giant layered title,
 * a typographic identity plate (no photo), the lead as a serif pull-quote, a keyword band,
 * story + record card, numbered principles and a scroll-drawn timeline built from content.
 * Server component; motion lives in small client islands.
 */
export function About() {
  const { about } = profile;
  const degree = profile.education[0];
  const timeline = buildTimeline(profile);
  const coords = coordinatesFor(profile.location);
  const monogram = profile.name.split(" ")[0] ?? profile.shortName.slice(0, 2);
  const artwork = siteArtwork["chamber-about"];

  const facts: { term: string; detail: ReactNode }[] = [
    { term: "Based in", detail: profile.location },
    ...(degree
      ? [
          {
            term: "Education",
            detail: (
              <>
                {degree.credential}
                <span className="mt-0.5 block text-muted-foreground">
                  {degree.institution} · {degree.period}
                </span>
              </>
            ),
          },
          ...(degree.score ? [{ term: "Academics", detail: degree.score }] : []),
        ]
      : []),
    { term: "Availability", detail: profile.availability },
    {
      term: "Email",
      detail: (
        <a
          href={`mailto:${profile.email}`}
          className="underline decoration-hairline underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
        >
          {profile.email}
        </a>
      ),
    },
  ];

  return (
    <section id="about" aria-labelledby="about-title" className="relative scroll-mt-20 overflow-x-clip py-24 md:py-36">
      <DossierStage className="relative">
        {/* ---------- Layered background: light, grid fragments, coordinates ---------- */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-background/45 md:bg-background/25" />
          <div className="atmosphere absolute inset-0 [--x:80%] [--y:8%]" />
          {artwork ? (
            <Image
              src={artwork.src}
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-20 mix-blend-screen [mask-image:linear-gradient(to_bottom,black,transparent_45%)]"
            />
          ) : null}
          <div className="hairline-grid absolute left-0 top-0 h-[44rem] w-[60%] opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black_10%,transparent_65%)]" />
          <div className="hairline-grid absolute bottom-0 right-0 h-[40rem] w-[45%] opacity-40 [mask-image:radial-gradient(ellipse_at_bottom_right,black_5%,transparent_65%)]" />
          {coords ? (
            <span className="absolute left-3 top-48 hidden rotate-180 font-mono text-[0.58rem] uppercase tracking-[0.3em] text-muted-foreground/70 [writing-mode:vertical-rl] xl:block">
              {coords} — {profile.location}
            </span>
          ) : null}
          <span className="absolute right-[6%] top-[38rem] hidden font-mono text-xs text-muted-foreground/50 lg:block">+</span>
          <span className="absolute left-[44%] top-[12rem] hidden font-mono text-xs text-muted-foreground/50 lg:block">+</span>
        </div>

        <div className="container-wide relative">
          {/* ---------- Chamber header ---------- */}
          <Reveal y={10}>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-hairline pb-4">
              <p className="label-mono flex items-center gap-3">
                <span className="text-signal">01</span>
                <span aria-hidden className="h-px w-8 bg-hairline" />
                <span>About</span>
                <span aria-hidden className="text-muted-foreground/60">/ Chamber · Dossier</span>
              </p>
              <p aria-hidden className="label-mono hidden text-muted-foreground/70 sm:block">
                Subject · {profile.name}
              </p>
            </div>
          </Reveal>

          {/* ---------- Title + pull-quote | identity plate ---------- */}
          <div className="relative mt-10 grid gap-14 md:mt-14 lg:grid-cols-12 lg:gap-10">
            <div className="relative min-w-0 lg:col-span-8">
              <span
                aria-hidden
                data-parallax="-24"
                className="display-grotesk text-outline pointer-events-none absolute -top-[0.28em] left-[38%] select-none whitespace-nowrap text-[clamp(4.5rem,15vw,16rem)] leading-none opacity-30"
              >
                Dossier
              </span>
              <h2 id="about-title" data-reveal-group className="display-grotesk relative text-foreground">
                <span className="block overflow-hidden pb-[0.08em]">
                  <span data-reveal-line className="block text-[clamp(1.5rem,3.2vw,3.25rem)] text-ink-soft">
                    Hello, I&apos;m
                  </span>
                </span>
                <span className="block overflow-hidden pb-[0.06em]">
                  <span data-reveal-line className="block text-[clamp(3.1rem,10.2vw,11rem)] text-metal">
                    {profile.shortName}
                    <span className="text-signal">.</span>
                  </span>
                </span>
              </h2>

              <figure className="relative mt-12 md:mt-16 lg:pl-[8%]">
                <span
                  aria-hidden
                  className="display pointer-events-none absolute -left-1 -top-10 select-none text-[8rem] leading-none text-signal/80 md:-top-14 md:text-[11rem] lg:left-[2%]"
                >
                  &ldquo;
                </span>
                <blockquote>
                  <p className="display relative max-w-[22ch] text-[clamp(2rem,3.6vw,3.6rem)] italic leading-[1.04] text-foreground">
                    {about.lead}
                  </p>
                </blockquote>
                <figcaption className="label-mono mt-6 flex items-center gap-3">
                  <span aria-hidden className="h-px w-10 bg-signal/60" />
                  {profile.name}
                  <span aria-hidden className="text-muted-foreground/60">· {profile.roles[0]}</span>
                </figcaption>
              </figure>
            </div>

            <div className="relative lg:col-span-4 lg:pt-6">
              <div data-parallax="-10" className="mx-auto max-w-[26rem] lg:max-w-none">
                <Reveal y={30}>
                  <IdentityPlate
                    monogram={monogram}
                    name={profile.name}
                    roles={profile.roles}
                    location={profile.location}
                    study={
                      degree
                        ? { credential: degree.credential, institution: degree.institution, period: degree.period }
                        : undefined
                    }
                  />
                </Reveal>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- Keyword band (full bleed) ---------- */}
        <div className="relative mt-20 md:mt-28">
          <h3 className="sr-only">Interests and working skills</h3>
          <KeywordBand primary={about.interests} secondary={bandSkills} />
        </div>

        <div className="container-wide relative">
          {/* ---------- Story | record card ---------- */}
          <div className="mt-24 grid gap-14 md:mt-32 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-2">
              <div className="lg:sticky lg:top-28">
                <Chapter letter="A">Story</Chapter>
                <p aria-hidden className="mt-4 hidden font-mono text-[0.62rem] uppercase leading-relaxed tracking-[0.2em] text-muted-foreground/70 lg:block">
                  {pad(about.paragraphs.length)} paragraphs
                  <br />
                  first person
                </p>
              </div>
            </div>

            <RevealGroup className="max-w-[64ch] space-y-7 lg:col-span-6">
              {about.paragraphs.map((paragraph, i) => (
                <RevealItem key={i}>
                  <p
                    className={
                      i === 0
                        ? "text-xl leading-relaxed text-foreground first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-[5.2rem] first-letter:leading-[0.78] first-letter:text-signal md:text-[1.4rem]"
                        : "text-base leading-relaxed text-ink-soft md:text-[1.1rem]"
                    }
                  >
                    {paragraph}
                  </p>
                </RevealItem>
              ))}
            </RevealGroup>

            <aside aria-labelledby="about-record-title" className="lg:col-span-4">
              <Reveal className="lg:sticky lg:top-28">
                <div className="mat-frost overflow-hidden rounded-2xl bg-[color-mix(in_oklab,var(--surface-2)_82%,transparent)]">
                  <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                    <h3 id="about-record-title" className="label-mono text-foreground">
                      Record
                    </h3>
                    <span aria-hidden className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-success motion-safe:animate-pulse-soft" />
                      Open to work
                    </span>
                  </div>

                  <dl className="divide-y divide-hairline px-5">
                    {facts.map(({ term, detail }) => (
                      <div key={term} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-3.5">
                        <dt className="label-mono pt-[0.2rem] text-[0.62rem]">{term}</dt>
                        <dd className="text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">{detail}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="border-t border-hairline px-5 py-4">
                    <h4 className="label-mono flex items-center gap-2 text-[0.62rem]">
                      <span aria-hidden className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse-soft" />
                      Currently exploring
                    </h4>
                    <ol className="mt-3 space-y-2.5">
                      {about.currentlyExploring.map((item, i) => (
                        <li key={item} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 text-sm leading-snug text-ink-soft">
                          <span aria-hidden className="pt-0.5 font-mono text-[0.62rem] tracking-[0.14em] text-muted-foreground">
                            E.{pad(i + 1)}
                          </span>
                          {item}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 gap-2 border-t border-hairline p-4 min-[400px]:grid-cols-2">
                    <Link
                      href="/resume"
                      data-cursor="view"
                      data-cursor-label="Résumé"
                      className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-foreground/20 px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/50 hover:bg-foreground/5"
                    >
                      View résumé
                      <ArrowUpRight
                        aria-hidden
                        className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </Link>
                    <a
                      href="/resume/pdf"
                      download={RESUME_FILENAME}
                      data-cursor="link"
                      className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
                    >
                      Download PDF
                      <Download
                        aria-hidden
                        className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-y-0.5"
                      />
                    </a>
                  </div>
                </div>
              </Reveal>
            </aside>
          </div>

          {/* ---------- Principles: numbered editorial blocks ---------- */}
          <div className="mt-24 md:mt-32">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Chapter letter="B">Principles</Chapter>
                <h3 className="display-grotesk mt-5 text-[clamp(2.4rem,5.2vw,5.2rem)] text-foreground">
                  How I <span className="text-outline">work</span>
                </h3>
              </div>
              <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground md:text-base">
                Three rules that decide what ships, and how it is described.
              </p>
            </div>
            <RevealGroup as="ol" className="mt-12 grid gap-0 border-t border-hairline md:grid-cols-3">
              {about.principles.map((principle, i) => (
                <RevealItem
                  as="li"
                  key={principle.title}
                  className={
                    "relative border-b border-hairline py-9 md:border-b-0 md:px-8 md:py-10 md:first:pl-0 md:[&:not(:first-child)]:border-l " +
                    (i === 1 ? "lg:mt-16" : i === 2 ? "lg:mt-32" : "")
                  }
                >
                  <span
                    aria-hidden
                    className="display-grotesk text-outline block text-[5.5rem] leading-none md:text-[7.5rem]"
                  >
                    {pad(i + 1)}
                  </span>
                  <h4 className="display mt-5 text-[2rem] leading-[1.02] text-foreground md:text-[2.5rem]">
                    {principle.title}
                  </h4>
                  <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-ink-soft">{principle.detail}</p>
                  <span aria-hidden className="mt-6 block h-px w-12 bg-signal/70" />
                </RevealItem>
              ))}
            </RevealGroup>
          </div>

          {/* ---------- Timeline spine ---------- */}
          <div className="mt-28 md:mt-40">
            <TimelineSpine years={timeline} />
          </div>
        </div>
      </DossierStage>
    </section>
  );
}

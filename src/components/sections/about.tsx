import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { profile } from "@/content";
import { Section } from "@/components/layout/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";

/** Résumé PDF filename derived from the name, e.g. "SK-Kausik-Hussain-Resume.pdf". */
const RESUME_FILENAME = `${profile.name.replace(/\s+/g, "-")}-Resume.pdf`;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * About: editorial pull-quote, story, working principles and an at-a-glance profile card.
 * Server component; only the reveal wrappers are client islands.
 */
export function About() {
  const { about } = profile;
  const degree = profile.education[0];

  const facts: { term: string; detail: ReactNode }[] = [
    { term: "Name", detail: profile.name },
    { term: "Based in", detail: profile.location },
    ...(degree
      ? [
          {
            term: "Education",
            detail: (
              <>
                {degree.credential}
                <span className="mt-1 block text-muted-foreground">
                  {degree.institution}
                  {degree.location ? `, ${degree.location.split(",")[0]}` : ""} · {degree.period}
                </span>
              </>
            ),
          },
          ...(degree.score ? [{ term: "Academics", detail: degree.score }] : []),
        ]
      : []),
    { term: "Focus", detail: profile.roles.join(" · ") },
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
    <Section id="about" index="01" eyebrow="About" title={`Hello, I'm ${profile.shortName}.`}>
      {/* Pull-quote */}
      <Reveal>
        <figure className="border-t border-hairline pt-10 md:pt-14">
          <blockquote>
            <p className="display max-w-[23ch] text-[clamp(2rem,4.6vw,4.1rem)] leading-[1.02] text-foreground [text-indent:-0.4em]">
              <span aria-hidden className="text-signal">
                &ldquo;
              </span>
              {about.lead}
              <span aria-hidden className="text-signal">
                &rdquo;
              </span>
            </p>
          </blockquote>
          <figcaption className="label-mono mt-6 flex items-center gap-3">
            <span aria-hidden className="h-px w-6 bg-hairline" />
            {profile.name}
          </figcaption>
        </figure>
      </Reveal>

      <div className="mt-16 grid gap-16 md:mt-24 lg:grid-cols-12 lg:gap-10">
        {/* Story + principles */}
        <div className="lg:col-span-7">
          <RevealGroup className="max-w-[62ch] space-y-6">
            {about.paragraphs.map((paragraph, i) => (
              <RevealItem key={i}>
                <p
                  className={
                    i === 0
                      ? "text-lg leading-relaxed text-foreground md:text-xl"
                      : "text-base leading-relaxed text-muted-foreground md:text-[1.075rem]"
                  }
                >
                  {paragraph}
                </p>
              </RevealItem>
            ))}
          </RevealGroup>

          <div className="mt-16 md:mt-20">
            <Reveal y={12}>
              <h3 className="label-mono flex items-center gap-3">
                <span className="text-signal">P</span>
                <span aria-hidden className="h-px w-6 bg-hairline" />
                How I work
              </h3>
            </Reveal>
            <RevealGroup as="ol" className="mt-6 border-t border-hairline">
              {about.principles.map((principle, i) => (
                <RevealItem
                  as="li"
                  key={principle.title}
                  className="group grid grid-cols-[3rem_1fr] gap-x-4 border-b border-hairline py-7 md:grid-cols-[5.5rem_1fr] md:py-9"
                >
                  <span aria-hidden className="pt-2 font-mono text-xs tracking-[0.14em] text-signal md:pt-3">
                    {pad(i + 1)}
                  </span>
                  <div>
                    <h4 className="display text-[1.85rem] leading-[1.05] text-foreground md:text-[2.4rem]">
                      {principle.title}
                    </h4>
                    <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted-foreground">
                      {principle.detail}
                    </p>
                  </div>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </div>

        {/* Profile card */}
        <aside aria-labelledby="about-profile-title" className="lg:col-span-5 lg:pl-4 xl:pl-10">
          <Reveal className="lg:sticky lg:top-28">
            <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
              <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
                <h3 id="about-profile-title" className="label-mono">
                  Profile <span className="text-muted-foreground/70">— at a glance</span>
                </h3>
                <span aria-hidden className="flex gap-1">
                  <span className="size-1.5 rounded-full bg-foreground/20" />
                  <span className="size-1.5 rounded-full bg-foreground/20" />
                  <span className="size-1.5 rounded-full bg-signal" />
                </span>
              </div>

              <dl className="divide-y divide-hairline px-6">
                {facts.map(({ term, detail }) => (
                  <div key={term} className="grid grid-cols-[6.5rem_1fr] gap-4 py-4">
                    <dt className="label-mono pt-[0.2rem]">{term}</dt>
                    <dd className="text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">{detail}</dd>
                  </div>
                ))}
              </dl>

              <div className="grid grid-cols-1 gap-2 border-t border-hairline p-4 min-[400px]:grid-cols-2">
                <Link
                  href="/resume"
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

      {/* Interests + currently exploring */}
      <div className="mt-20 grid gap-14 border-t border-hairline pt-12 md:mt-28 md:grid-cols-2 md:gap-10">
        <div>
          <Reveal y={12}>
            <h3 className="label-mono">Interests</h3>
          </Reveal>
          <RevealGroup as="ul" className="mt-6 flex flex-wrap gap-2" stagger={0.05}>
            {about.interests.map((interest) => (
              <RevealItem
                as="li"
                key={interest}
                className="rounded-full border border-hairline px-4 py-2 text-sm text-ink-soft"
              >
                {interest}
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        <div>
          <Reveal y={12}>
            <h3 className="label-mono flex items-center gap-2.5">
              <span aria-hidden className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse-soft" />
              Currently exploring
            </h3>
          </Reveal>
          <RevealGroup as="ol" className="mt-6 space-y-5">
            {about.currentlyExploring.map((item, i) => (
              <RevealItem as="li" key={item} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
                <span aria-hidden className="pt-1 font-mono text-[0.7rem] tracking-[0.14em] text-muted-foreground">
                  E.{pad(i + 1)}
                </span>
                <p className="text-base leading-relaxed text-foreground/90 md:text-lg">{item}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </Section>
  );
}

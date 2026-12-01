import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { navItems, profile } from "@/content";
import { BrandIcon, type BrandName } from "@/components/sections/hero";
import { BackToTop, CopyrightNotice } from "./footer-client";

/*
 * Server component. `hero.tsx` is a client module, so only its *component* (BrandIcon) can be
 * rendered from here: plain values such as SOCIALS / BRAND_LABELS would arrive as client
 * references on the server. The social list is therefore derived from content locally.
 */
const SOCIAL_LINKS: { name: BrandName; label: string; href: string }[] = [
  { name: "github", label: "GitHub", href: profile.links.github },
  { name: "linkedin", label: "LinkedIn", href: profile.links.linkedin },
  { name: "leetcode", label: "LeetCode", href: profile.links.leetcode },
];

/** Short commit hash on Vercel builds; a neutral label elsewhere. Read at build time, not per request. */
const BUILD_ID = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";

const RESUME_FILENAME = `${profile.name.replace(/\s+/g, "-")}-Resume.pdf`;

const WORDMARK = profile.shortName.toUpperCase();

const linkClass =
  "group inline-flex min-h-10 items-center gap-2 text-sm text-ink-soft transition-colors hover:text-foreground";

function ColumnTitle({ children }: { children: string }) {
  return (
    <p className="label-mono flex items-center gap-2 text-[0.62rem]">
      <span aria-hidden className="size-1 rounded-full bg-signal" />
      {children}
    </p>
  );
}

/** Finale strip: sign-off, index, a giant metal wordmark and the colophon. */
export function SiteFooter() {
  return (
    <footer className="no-print relative z-10 overflow-hidden border-t border-hairline bg-background">
      <div aria-hidden className="hairline-grid pointer-events-none absolute inset-0 opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-30%] left-1/2 h-[70%] w-[90%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--cobalt)_20%,transparent),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-signal/50 to-transparent"
      />

      <div className="container-wide relative pb-8 pt-16 md:pt-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Sign-off */}
          <div className="lg:col-span-5">
            <p className="label-mono flex items-center gap-3">
              <span className="text-signal">∎</span>
              <span aria-hidden className="h-px w-8 bg-hairline" />
              <span>Sign-off</span>
            </p>
            <p className="display mt-6 max-w-md text-[clamp(2rem,3.6vw,3.2rem)] leading-[1] text-foreground">
              Signal in, <em className="text-gradient-signal pr-[0.06em]">systems</em> out.
            </p>
            <a
              href={`mailto:${profile.email}`}
              className="group mt-6 inline-flex min-h-10 items-center gap-2 text-base text-foreground [overflow-wrap:anywhere] md:text-lg"
            >
              <span className="underline decoration-hairline decoration-1 underline-offset-[6px] transition-colors group-hover:decoration-signal">
                {profile.email}
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal"
              />
            </a>
            <p className="mt-2 flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-success" />
              {profile.availability}.
            </p>
          </div>

          {/* Index */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7">
            <nav aria-label="Footer" className="col-span-2">
              <ColumnTitle>Index</ColumnTitle>
              <ul className="mt-4 grid grid-cols-2 gap-x-6">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} className={linkClass}>
                      <span className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1">{item.label}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/projects" className={linkClass}>
                    <span className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1">All projects</span>
                  </Link>
                </li>
              </ul>
            </nav>

            <div>
              <ColumnTitle>Elsewhere</ColumnTitle>
              <ul className="mt-4">
                {SOCIAL_LINKS.map(({ name, label, href }) => (
                  <li key={name}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      <BrandIcon name={name} className="size-3.5 text-muted-foreground group-hover:text-foreground" />
                      {label}
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <ColumnTitle>Résumé</ColumnTitle>
              <ul className="mt-4">
                <li>
                  <Link href="/resume" className={linkClass}>
                    View online
                  </Link>
                </li>
                <li>
                  <a href="/resume/pdf" download={RESUME_FILENAME} className={linkClass}>
                    <Download aria-hidden className="size-3.5 text-muted-foreground group-hover:text-signal" />
                    Download PDF
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Wordmark: metal face over an offset outline ghost */}
        <div aria-hidden className="relative mt-16 select-none md:mt-24">
          <p className="display-grotesk text-outline absolute inset-x-0 top-0 translate-x-[0.035em] translate-y-[0.05em] whitespace-nowrap text-center text-[clamp(4.5rem,19.5vw,22rem)] leading-[0.8] opacity-50">
            {WORDMARK}
          </p>
          <p className="display-grotesk text-metal relative whitespace-nowrap text-center text-[clamp(4.5rem,19.5vw,22rem)] leading-[0.8]">
            {WORDMARK}
          </p>
          <span className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-background/80 to-transparent" />
        </div>

        {/* Colophon */}
        <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>
            <CopyrightNotice name={profile.name} />
            <span aria-hidden className="mx-2 text-foreground/25">/</span>
            Designed &amp; engineered by {profile.shortName}.
          </p>
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em]">
            Next.js · React · Three.js · Motion · GSAP <span aria-hidden className="text-signal">/</span> build {BUILD_ID}
          </p>
          <BackToTop className="-ml-1 self-start md:ml-0 md:self-auto" />
        </div>
      </div>
    </footer>
  );
}

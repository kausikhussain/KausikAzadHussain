"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { Award } from "lucide-react";
import { categoryLabels, type Project } from "@/content";
import { gsap } from "@/components/motion/smooth-scroll";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { ProjectVisual } from "@/components/projects/visuals";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { ProjectStatusPill } from "@/components/projects/status-badge";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { EDITION_LABEL, mediaFor, teamShort, type Edition } from "./edition";
import { MediaTag } from "./media-frames";
import { LinkButtons } from "./project-links";

/**
 * Split a title into a solid lead and an outlined tail for the layered intro type:
 * "DevDocs AI" → DevDocs / AI, "CrowdShield" → Crowd / Shield, "DI-UGMT" → DI- / UGMT.
 */
export function splitTitle(title: string): [string, string] {
  const words = title.split(" ");
  if (words.length > 1) return [words.slice(0, -1).join(" "), words[words.length - 1]];
  const hyphen = title.indexOf("-");
  if (hyphen > 0 && hyphen < title.length - 1) return [title.slice(0, hyphen + 1), title.slice(hyphen + 1)];
  const camel = title.search(/(?<=[a-z])[A-Z]/);
  if (camel > 0) return [title.slice(0, camel), title.slice(camel)];
  return [title, ""];
}

/**
 * Font size that lets the longest title line fit its column: ~90vw on phones, ~58vw beside the
 * stage on desktop. Archivo at width 125 / weight 800 advances ≈ 0.95em per uppercase glyph.
 */
function titleVars(lead: string, tail: string): CSSProperties {
  const longest = Math.max(lead.length, tail.length, 3);
  return {
    "--t-m": `${(88 / (longest * 0.95)).toFixed(2)}vw`,
    "--t-d": `${(56 / (longest * 0.95)).toFixed(2)}vw`,
  } as CSSProperties;
}

/**
 * Full-screen (100svh) cinematic project intro.
 *
 * Layers, back to front: cover artwork / screenshot (or the project's illustrative visual on an
 * atmospheric stage when no media exists yet) → giant outlined ghost title → content (title,
 * tagline, links, metadata rail) → scroll cue. Scrolling into the story scales and fades the
 * stage (GSAP scrub); the per-project accent drives the light, which follows the pointer on fine
 * pointers. Reduced motion: no scrub, no pointer light, everything static.
 */
export function CaseIntro({ project, edition }: { project: Project; edition: Edition }) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLParagraphElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const media = mediaFor(project.slug);
  const cover = media.cover;
  const [lead, tail] = splitTitle(project.title);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const scrub = { trigger: root, start: "top top", end: "bottom top", scrub: true } as const;
        gsap.to(stageRef.current, { yPercent: 16, scale: 1.1, opacity: 0.2, ease: "none", scrollTrigger: scrub });
        gsap.to(ghostRef.current, { xPercent: -14, ease: "none", scrollTrigger: scrub });
        gsap.to(contentRef.current, {
          yPercent: -10,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: root, start: "35% top", end: "bottom top", scrub: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--lx", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--ly", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const meta: { term: string; value: ReactNode }[] = [
    { term: "Year", value: project.year },
    { term: "Role", value: project.role.title },
    { term: "Team", value: teamShort(project) },
    { term: "Status", value: <ProjectStatusPill project={project} /> },
  ];

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { y: "105%" },
          animate: { y: "0%" },
          transition: { duration: 1.1, ease: EASE_OUT_EXPO, delay },
        };
  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.9, ease: EASE_OUT_EXPO, delay },
        };

  return (
    <header
      ref={rootRef}
      onPointerMove={onPointerMove}
      data-case-intro={edition}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden [--lx:72%] [--ly:38%]"
    >
      {/* Stage */}
      <div ref={stageRef} className="absolute inset-0 -z-20 origin-top will-change-transform">
        {cover ? (
          <>
            <Image
              src={cover.src}
              alt={cover.alt}
              fill
              preload
              sizes="100vw"
              placeholder={cover.blurDataURL ? "blur" : "empty"}
              blurDataURL={cover.blurDataURL}
              className="object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,var(--background)_6%,color-mix(in_oklab,var(--background)_55%,transparent)_45%,color-mix(in_oklab,var(--background)_25%,transparent)_100%)]" />
            <div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(to_right,color-mix(in_oklab,var(--background)_80%,transparent),transparent_60%)] lg:block" />
          </>
        ) : (
          <FallbackStage project={project} edition={edition} />
        )}
      </div>

      {/* Accent light (follows the pointer on fine pointers). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(42% 46% at var(--lx) var(--ly), color-mix(in oklab, var(--project-accent) 20%, transparent), transparent 70%)",
        }}
      />

      {/* Ghost title, outlined, bleeding off the frame. */}
      <p
        ref={ghostRef}
        aria-hidden
        className="display-grotesk text-outline pointer-events-none absolute -left-[2vw] top-[16%] -z-10 select-none whitespace-nowrap text-[clamp(7rem,24vw,28rem)] opacity-40"
      >
        {project.title}
      </p>

      <div ref={contentRef} className="container-wide relative flex flex-1 flex-col pt-24 pb-6 md:pt-28 md:pb-8">
        <motion.nav aria-label="Breadcrumb" {...fade(0)}>
          <ol className="label-mono flex flex-wrap items-center gap-2">
            <li>
              <Link href="/projects" className="transition-colors hover:text-foreground">
                Projects
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-foreground/80">
              {project.title}
            </li>
          </ol>
        </motion.nav>

        <div className="mt-auto pt-[26vh] lg:max-w-[64%] lg:pt-10">
          <motion.p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1" {...fade(0.1)}>
            <span aria-hidden className="h-px w-8 bg-[var(--project-accent)]" />
            <span className="text-[var(--accent-ink)]">{EDITION_LABEL[edition]}</span>
            <span aria-hidden>·</span>
            {project.categories.map((c) => categoryLabels[c]).join(" / ")}
          </motion.p>

          <h1
            className="display-grotesk mt-5 text-[length:min(var(--t-m),8.5rem)] text-foreground lg:text-[length:min(var(--t-d),11rem)]"
            style={titleVars(lead, tail)}
            aria-label={project.title}
          >
            <span aria-hidden className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block" {...rise(0.15)}>
                {lead}
              </motion.span>
            </span>
            {tail ? (
              <span aria-hidden className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  className="block"
                  style={{ color: "transparent", WebkitTextStroke: "1.5px var(--project-accent)" }}
                  {...rise(0.28)}
                >
                  {tail}
                </motion.span>
              </span>
            ) : null}
          </h1>

          <motion.p className="mt-6 max-w-2xl text-lg leading-snug text-ink-soft md:text-2xl" {...fade(0.45)}>
            {project.tagline}
          </motion.p>

          <motion.div className="mt-7 flex flex-wrap items-center gap-3" {...fade(0.55)}>
            <LinkButtons links={project.links} />
            <AskKaiButton projectSlug={project.slug} projectTitle={project.title} className="bg-background/40 backdrop-blur-md" />
          </motion.div>
        </div>

        {/* Metadata rail */}
        <motion.div className="mt-10 md:mt-14" {...fade(0.7)}>
          <dl className="grid grid-cols-2 border-t border-hairline md:grid-cols-4 xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)]">
            {meta.map((m) => (
              <div key={m.term} className="flex flex-col gap-2 border-b border-hairline py-4 pr-4 md:border-b-0 md:border-r md:px-5 md:first:pl-0">
                <dt className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{m.term}</dt>
                <dd className="text-sm leading-snug text-foreground">{m.value}</dd>
              </div>
            ))}
            {project.recognition ? (
              <div className="col-span-2 flex flex-col gap-2 py-4 md:col-span-4 md:border-t md:border-hairline xl:col-span-1 xl:border-t-0 xl:pl-5">
                <dt className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Recognition</dt>
                <dd className="flex items-start gap-2 text-sm leading-snug text-foreground">
                  <Award aria-hidden className="mt-0.5 size-4 shrink-0 text-warm" />
                  {project.recognition}
                </dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-4 flex items-center justify-between gap-4">
            <a
              href="#overview"
              className="group label-mono inline-flex min-h-10 items-center gap-3 text-[0.62rem] transition-colors hover:text-foreground"
            >
              <span aria-hidden className="relative block h-8 w-px overflow-hidden bg-hairline">
                <span className="absolute inset-x-0 top-0 h-1/2 bg-[var(--project-accent)] animate-scroll-cue" />
              </span>
              Scroll to the story
            </a>
            <MediaTag asset={cover} illustration={!cover} />
          </div>
        </motion.div>
      </div>
    </header>
  );
}

/**
 * No cover yet: the project's own illustrative visual, staged per edition, so the intro never
 * looks empty. Purely decorative here (the interactive version has its own chapter).
 */
function FallbackStage({ project, edition }: { project: Project; edition: Edition }) {
  return (
    <div aria-hidden className="absolute inset-0">
      {edition === "systems" ? (
        <div className="hairline-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(90%_80%_at_70%_40%,black,transparent)]" />
      ) : null}
      {edition === "research" ? (
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle at 70% 40%, transparent 0 38px, color-mix(in oklab, var(--project-accent) 14%, transparent) 38px 39px)",
            maskImage: "radial-gradient(70% 70% at 70% 40%, black, transparent)",
          }}
        />
      ) : null}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 70% at 75% 35%, color-mix(in oklab, var(--project-accent) 14%, transparent), transparent 70%), radial-gradient(40% 40% at 10% 90%, color-mix(in oklab, var(--cobalt) 12%, transparent), transparent 70%)",
        }}
      />
      {/* The visual: right half on desktop, top band on phones. */}
      <div
        className={cn(
          "absolute inset-x-[-12%] top-[11%] h-[44%] opacity-70 md:inset-x-[4%] lg:inset-x-auto lg:right-[3%] lg:top-[13%] lg:h-[62%] lg:w-[50%] lg:opacity-100",
          edition === "product" && "lg:[transform:perspective(1600px)_rotateY(-14deg)_rotateX(4deg)]",
        )}
      >
        <div
          className={cn(
            "relative h-full w-full overflow-hidden",
            edition === "product" && "mat-frost rounded-[1.4rem] p-2",
            edition === "systems" && "rounded-2xl border border-hairline bg-background/30",
            edition === "research" && "rounded-sm border border-foreground/15 bg-background/40",
          )}
        >
          <div className={cn("h-full w-full overflow-hidden", edition === "product" && "rounded-[1rem] bg-background/60")}>
            <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} tag={false} className="h-full w-full" />
          </div>
          {edition === "systems" ? (
            <>
              <span className="label-mono absolute left-4 top-3 text-[0.58rem]">Feed · illustrative</span>
              <span className="absolute right-4 top-3.5 size-1.5 rounded-full bg-[var(--project-accent)] shadow-[0_0_10px_var(--project-accent)]" />
              <span className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(255_255_255/0.025)_0_1px,transparent_1px_3px)]" />
            </>
          ) : null}
          {edition === "research" ? (
            <span className="absolute bottom-3 left-4 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
              Fig. 0 · schematic
            </span>
          ) : null}
        </div>
      </div>
      {/* Legibility: fade the stage into the page toward the text. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--background)_8%,color-mix(in_oklab,var(--background)_70%,transparent)_42%,transparent_75%)]" />
    </div>
  );
}

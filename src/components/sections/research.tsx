"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { ArrowRight, ArrowUpRight, FileWarning } from "lucide-react";
import { gsap } from "@/components/motion/smooth-scroll";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { EquationPlate, eqNo, pickEquations } from "@/components/research/equation-plate";
import { MethodDiagram, type MethodCopy } from "@/components/research/method-diagram";
import { CropMarks, Plate } from "@/components/research/plate";
import { PositioningMap } from "@/components/research/positioning-map";
import { TopoBackdrop } from "@/components/research/topo-backdrop";
import { UncertaintyGate } from "@/components/research/uncertainty-gate";
import { getProject, profile, siteArtwork, type MediaAsset, type Project, type ResearchDetail } from "@/content";
import { cn } from "@/lib/utils";

/**
 * 05 · Research: a "scientific plate" chamber in cold violet light.
 * Every fact is read from the DI-UGMT content. Honesty rules: the exact
 * publication status is shown prominently, nothing implies acceptance or
 * peer review, and no numeric results appear anywhere (figures are labelled
 * illustrations built from toy models).
 */

const RESEARCH_SLUG = "di-ugmt";

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const OWNER_NAMES = new Set([profile.name, profile.legalName].filter(Boolean).map((n) => normalise(n as string)));

const num = (re: RegExp, s: string | undefined, fallback: number) => {
  const m = s?.match(re);
  const v = m ? Number(m[1]) : NaN;
  return Number.isFinite(v) ? v : fallback;
};

function methodCopy(project: Project): { copy: MethodCopy; passes: number } {
  const { nodes, edges } = project.architecture;
  const node = (id: string) => nodes.find((n) => n.id === id);
  const fits = (s: string | undefined, max: number) => (s && s.length <= max ? s : undefined);
  const passes = num(/M\s*=\s*(\d+)/, node("teacher")?.sub, 5);
  const ema = project.research?.equations.find((e) => /\bEMA\b/.test(e.label));
  return {
    passes,
    copy: {
      p2: node("p2")?.label.split(" ")[0] ?? "P²",
      perturb: fits(node("trf")?.label, 16) ?? "Perturbation",
      perturbSub: fits(edges.find((e) => e.from === "trf")?.label, 14) ?? "perturbed view",
      student: fits(node("student")?.label, 10) ?? "Student",
      studentSub: "learns · θ",
      teacher: "Teacher",
      teacherSub: `EMA · MC ×${passes}`,
      gate: (fits(node("gate")?.label, 22) ?? "reliability gate").replace(/\s+g$/, "").toLowerCase(),
      gateSub: fits(node("gate")?.sub, 28),
      ema: fits(ema?.expression.split(",")[0].trim(), 34),
    },
  };
}

/** Section-scoped keyframes for the SVG figures (paused offscreen, removed with reduced motion). */
const CHAMBER_CSS = `
@keyframes research-ping { 0% { transform: scale(.35); opacity: .75 } 100% { transform: scale(2.4); opacity: 0 } }
@keyframes research-mc { 0%, 100% { opacity: .35 } 50% { opacity: 1 } }
.research-ping { transform-box: fill-box; transform-origin: center; opacity: 0; animation: research-ping 3.3s cubic-bezier(.16,1,.3,1) infinite; }
.research-mc { animation: research-mc 2.4s ease-in-out infinite; }
#research[data-live="false"] .research-ping, #research[data-live="false"] .research-mc { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .research-ping, .research-mc { animation: none !important; }
  .research-ping { opacity: .22; transform: scale(1.3); }
}
`;

/* -------------------------------------------------------------------------- */
/*  Pieces                                                                     */
/* -------------------------------------------------------------------------- */

function Authors({ authors }: { authors: ResearchDetail["authors"] }) {
  return (
    <div>
      <p className="label-mono text-[0.62rem]">Authors · {authors.length}</p>
      <ol className="mt-4 flex flex-wrap gap-x-1.5 gap-y-3 text-base leading-relaxed">
        {authors.map((a, i) => {
          const isOwner = OWNER_NAMES.has(normalise(a.name));
          const last = i === authors.length - 1;
          return (
            <li key={a.name} className="inline-flex flex-wrap items-baseline gap-x-1.5">
              <sup aria-hidden className="font-mono text-[0.6rem] text-violet">
                {i + 1}
              </sup>
              <span
                className={cn(
                  isOwner
                    ? "font-medium text-foreground underline decoration-violet decoration-2 underline-offset-[6px]"
                    : "text-ink-soft",
                )}
              >
                {a.name}
              </span>
              {isOwner && (a.note || i === 0) ? (
                <span className="rounded-full bg-violet px-2 py-0.5 font-mono text-[0.6rem] tracking-[0.14em] text-background uppercase">
                  {a.note ?? "First author"}
                </span>
              ) : a.note ? (
                <span className="font-mono text-[0.68rem] text-muted-foreground">({a.note})</span>
              ) : null}
              {!last ? (
                <span aria-hidden className="text-muted-foreground">
                  ,
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StatusBanner({ status }: { status: string }) {
  return (
    <div
      data-r-plate
      className="relative overflow-hidden rounded-2xl border border-warning/45 bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--warning)_9%,transparent)_0_10px,transparent_10px_22px)]"
    >
      <div className="flex flex-col gap-4 bg-background/80 px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-7 md:m-2 md:rounded-xl">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-warning/50 text-warning">
          <FileWarning className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[0.68rem] tracking-[0.2em] text-warning uppercase">Publication status</p>
          <p className="mt-1.5 text-lg leading-snug text-foreground md:text-xl">{status}</p>
        </div>
      </div>
    </div>
  );
}

interface Milestone {
  k: string;
  title: string;
  detail: string;
  state: "complete" | "planned";
}

function Milestones({ items }: { items: Milestone[] }) {
  return (
    <ol aria-label="Research milestones" className="relative grid gap-4 md:grid-cols-3 md:gap-0">
      <span aria-hidden className="absolute top-[1.15rem] right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-violet/70 via-violet/40 to-transparent md:block" />
      {items.map((m) => (
        <li key={m.k} className="relative flex gap-4 md:flex-col md:items-center md:px-6 md:text-center">
          <span
            className={cn(
              "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border font-mono text-[0.65rem]",
              m.state === "complete" ? "border-violet bg-violet text-background" : "border-dashed border-violet/60 bg-background text-violet",
            )}
          >
            {m.k}
          </span>
          <span className="min-w-0">
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-full border px-2.5 font-mono text-[0.6rem] tracking-[0.14em] uppercase",
                m.state === "complete" ? "border-violet/40 text-foreground" : "border-dashed border-planned/60 text-planned",
              )}
            >
              {m.state === "complete" ? "Complete" : "Planned"}
            </span>
            <span className="mt-2 block text-lg font-medium text-foreground">{m.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{m.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function ArtLayer({ asset, className }: { asset: MediaAsset | undefined; className?: string }) {
  if (!asset) return null;
  return (
    <Image
      src={asset.src}
      alt=""
      fill
      sizes="100vw"
      placeholder={asset.blurDataURL ? "blur" : "empty"}
      blurDataURL={asset.blurDataURL}
      className={cn("object-cover", className)}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export function Research() {
  const rootRef = useRef<HTMLElement>(null);
  const live = useInView(rootRef, { margin: "200px 0px" });

  // Scroll choreography: ghost-type parallax, the violet key light drifting,
  // plates rising in. Static for reduced motion; lighter on small screens.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-r-ghost]",
          { yPercent: -18 },
          { yPercent: 22, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } },
        );
        gsap.fromTo(
          "[data-r-light]",
          { "--y": "8%" },
          { "--y": "78%", ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } },
        );
        gsap.utils.toArray<HTMLElement>("[data-r-plate]").forEach((el) => {
          gsap.from(el, {
            y: 56,
            opacity: 0,
            duration: 1.1,
            ease: "expo.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const project: Project | undefined = getProject(RESEARCH_SLUG);
  const research = project?.research;
  if (!project || !research) return null;

  const { copy, passes } = methodCopy(project);
  const equations = pickEquations(research.equations);
  const eqFor = (re: RegExp) => equations.find((e) => re.test(e.label));
  const p2Eq = eqFor(/P²|standardi[sz]ation/i);
  const thmEq = eqFor(/theorem/i);
  const uncEq = eqFor(/uncertainty/i);
  const gateEq = eqFor(/gate/i);
  const overlapEq = research.equations.find((e) => /overlap/i.test(e.label));

  const tau = num(/τ_pos\s*=\s*([\d.]+)/, uncEq?.expression, 0.005);
  const gamma = num(/γ_ov\s*=\s*([\d.]+)/, overlapEq?.expression, 0.02);
  const scope = research.method.find((m) => /theorem/i.test(m.name))?.detail;
  const benchmark = project.stack.flatMap((s) => s.items).find((i) => /benchmark/i.test(i));
  const repo = project.links[0];

  const done = project.features.filter((f) => f.status !== "planned");
  const planned = project.features.filter((f) => f.status === "planned");
  const nextStep = project.future[0]?.replace(/^Next:\s*/i, "");
  const milestones: Milestone[] = [
    ...(done[0]
      ? [{ k: "01", title: "Manuscript drafted", detail: `${done[0].title} · ${research.authors.length} authors`, state: "complete" as const }]
      : []),
    ...(done.length > 1
      ? [{ k: "02", title: "Public repository", detail: done.slice(1).map((f) => f.title).join(" · "), state: "complete" as const }]
      : []),
    ...planned.map((f, i) => ({
      k: String(3 + i).padStart(2, "0"),
      title: f.title,
      detail: i === 0 && nextStep ? nextStep.charAt(0).toUpperCase() + nextStep.slice(1) : f.title,
      state: "planned" as const,
    })),
  ];

  const methodLabel =
    `Illustrative method schematic for ${project.title}. Each Wi-Fi scan is standardized (P²). The student learns from a structurally perturbed view; ` +
    `the teacher, an exponential moving average (EMA) of the student, reads the clean scan with ${passes} Monte Carlo dropout passes. ` +
    `The ${copy.gate} passes, down-weights or excludes each pseudo-target before the consistency loss.`;

  const chamberArt = siteArtwork["chamber-research"] as MediaAsset | undefined;
  const topoArt = siteArtwork["texture-topo"] as MediaAsset | undefined;

  return (
    <section
      ref={rootRef}
      id="research"
      aria-labelledby="research-title"
      data-live={live ? "true" : "false"}
      className="relative isolate scroll-mt-20 overflow-hidden py-24 md:py-36"
    >
      <style href="research-chamber" precedence="medium">
        {CHAMBER_CSS}
      </style>

      {/* ---------- Chamber light & texture ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--background)_82%,transparent)_10%,color-mix(in_oklab,var(--background)_88%,transparent)_90%,transparent)]" />
        <div
          data-r-light
          className="absolute inset-0 [--x:72%] [--y:22%] bg-[radial-gradient(55%_38%_at_var(--x)_var(--y),color-mix(in_oklab,var(--violet)_24%,transparent),transparent_70%),radial-gradient(40%_30%_at_12%_60%,color-mix(in_oklab,var(--cobalt)_12%,transparent),transparent_70%)]"
        />
        <ArtLayer asset={chamberArt} className="opacity-25 mix-blend-screen [mask-image:radial-gradient(70%_60%_at_70%_20%,black,transparent)]" />
        <ArtLayer asset={topoArt} className="opacity-20 [mask-image:linear-gradient(180deg,transparent,black_20%,black_60%,transparent)]" />
        <TopoBackdrop className="absolute inset-x-0 top-0 h-[70%] w-full opacity-70 [mask-image:radial-gradient(75%_70%_at_65%_30%,black,transparent)]" />
        <div className="hairline-grid absolute inset-0 opacity-50 [mask-image:linear-gradient(180deg,transparent,black_30%,black_70%,transparent)]" />
      </div>

      <div className="container-wide">
        {/* ---------- Plate header ---------- */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-violet/20 pb-4">
          <p className="label-mono flex items-center gap-3">
            <span className="text-violet">05</span>
            <span aria-hidden className="h-px w-8 bg-violet/40" />
            <span>Research</span>
          </p>
          <p aria-hidden className="label-mono hidden text-[0.62rem] sm:block">
            Plate 05 · Semi-supervised learning · Wi-Fi indoor localization
          </p>
          {chamberArt ? <p className="label-mono text-[0.58rem]">Backdrop · {chamberArt.kind === "artwork" ? "Illustration" : "Live capture"}</p> : null}
        </div>

        {/* ---------- Title + record ---------- */}
        <div className="relative mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-14 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <p
            aria-hidden
            data-r-ghost
            className="display-grotesk text-outline pointer-events-none absolute -top-[0.35em] -right-[0.04em] text-[clamp(5rem,21vw,22rem)] leading-none whitespace-nowrap opacity-50 select-none"
          >
            {project.title}
          </p>
          <div className="relative min-w-0 lg:col-span-8">
            <h2 id="research-title" className="display-grotesk text-[clamp(2.1rem,6.4vw,6.75rem)] text-foreground">
              <span className="block">Teaching a</span>{" "}
              <span className="block">
                model to{" "}
                <em className="display -ml-[0.02em] align-baseline text-[1.12em] font-normal tracking-[-0.03em] text-violet normal-case italic">
                  doubt
                </em>
              </span>{" "}
              <span className="block">its teacher.</span>
            </h2>
            <p className="mt-8 max-w-2xl text-base leading-relaxed text-ink-soft md:text-lg">{project.tagline}</p>
          </div>

          <dl
            data-r-plate
            className="mat-frost relative grid min-w-0 grid-cols-[auto_1fr] gap-x-5 gap-y-3 rounded-2xl p-5 text-sm lg:col-span-4"
          >
            <CropMarks />
            <dt className="label-mono text-[0.6rem]">Status</dt>
            <dd className="text-foreground">{project.status.label}</dd>
            <dt className="label-mono text-[0.6rem]">Role</dt>
            <dd className="text-foreground">{project.role.title}</dd>
            <dt className="label-mono text-[0.6rem]">Authors</dt>
            <dd className="text-foreground tabular-nums">{research.authors.length}</dd>
            {benchmark ? (
              <>
                <dt className="label-mono text-[0.6rem]">Benchmark</dt>
                <dd className="text-foreground">{benchmark}</dd>
              </>
            ) : null}
            <dt className="label-mono text-[0.6rem]">Results</dt>
            <dd className="text-muted-foreground">Not shown here: no public training code yet</dd>
            {repo ? (
              <>
                <dt className="label-mono text-[0.6rem]">Source</dt>
                <dd>
                  <a
                    href={repo.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="link"
                    className="group/r inline-flex min-h-10 items-center gap-1.5 text-foreground underline decoration-violet/50 underline-offset-[5px] hover:decoration-violet"
                  >
                    {repo.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                    <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover/r:-translate-y-0.5 group-hover/r:translate-x-0.5" />
                  </a>
                </dd>
              </>
            ) : null}
          </dl>
        </div>

        {/* ---------- Publication status ---------- */}
        <div className="mt-12 md:mt-16">
          <StatusBanner status={research.publicationStatus} />
        </div>

        {/* ---------- Manuscript ---------- */}
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 md:mt-20 lg:grid-cols-12 lg:gap-x-12">
          <div data-r-plate className="min-w-0 lg:col-span-7">
            <p className="label-mono text-[0.62rem]">Manuscript · full title</p>
            <h3 className="display mt-4 text-[clamp(1.9rem,3.4vw,3.25rem)] leading-[1.04] text-foreground">{research.fullTitle}</h3>
            <div className="mt-8">
              <Authors authors={research.authors} />
            </div>
          </div>
          <div data-r-plate className="min-w-0 lg:col-span-5">
            <p className="label-mono text-[0.62rem]">Contributions claimed in the manuscript</p>
            <ol className="mt-4 border-t border-violet/20">
              {research.contributions.map((c, i) => {
                const [head, ...rest] = c.split(":");
                return (
                  <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-violet/15 py-4">
                    <span className="font-mono text-xs text-violet">C{i + 1}</span>
                    <span className="text-[0.95rem] leading-relaxed text-ink-soft">
                      {rest.length ? (
                        <>
                          <span className="font-medium text-foreground">{head}.</span> {rest.join(":").trim()}
                        </>
                      ) : (
                        c
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* ---------- Fig. R1: indoor positioning map ---------- */}
        <div data-r-plate className="mt-16 md:mt-24">
          <Plate
            fig="R1"
            title="Two phones, one spot: what P² removes"
            meta="Interactive · toy model"
            caption="Illustrative only: a synthetic floor plan with a textbook path-loss model and an invented gain offset. Not the UJIIndoorLoc data and not a figure from the manuscript."
          >
            <PositioningMap
              scopeNote={scope}
              equationRef={[p2Eq, thmEq].filter(Boolean).map((e) => eqNo(e!.n)).join(" · ") || undefined}
            />
          </Plate>
        </div>

        {/* ---------- Fig. R2 + R3 ---------- */}
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12">
          <div data-r-plate className="min-w-0 lg:col-span-7">
            <Plate
              fig="R2"
              title="Method architecture"
              meta="Student · EMA teacher · gate"
              caption="Illustrative schematic of the method as the manuscript describes it. Not measured data."
              className="h-full"
            >
              <MethodDiagram copy={copy} label={methodLabel} />
              <div className="mt-6 border-t border-violet/15 pt-5">
                <p className="label-mono text-[0.6rem]">Method · {String(research.method.length).padStart(2, "0")} parts</p>
                <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-8 sm:grid-cols-2">
                  {research.method.map((m, i) => (
                    <li key={m.name} className="grid grid-cols-[2rem_1fr] items-baseline gap-2 border-b border-violet/10 py-2.5">
                      <span className="font-mono text-[0.68rem] text-violet">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-sm text-foreground">{m.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Plate>
          </div>
          <div data-r-plate className="min-w-0 lg:col-span-5">
            <Plate
              fig="R3"
              title="Which pseudo-labels get through"
              meta="Interactive"
              caption="Illustrative: six invented scans run through the manuscript's gate formula. Not results."
              className="h-full"
            >
              <UncertaintyGate
                tau={tau}
                gamma={gamma}
                passes={passes}
                equationRef={[uncEq, gateEq].filter(Boolean).map((e) => eqNo(e!.n)).join(" · ") || undefined}
              />
            </Plate>
          </div>
        </div>

        {/* ---------- Equations ---------- */}
        <div className="mt-20 md:mt-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-violet/20 pb-5">
            <h3 className="display-grotesk text-[clamp(1.8rem,4.2vw,3.75rem)] text-foreground">
              The <span className="text-outline">maths</span>
            </h3>
            <p className="label-mono max-w-sm text-[0.62rem] leading-relaxed">
              {equations.length} of {research.equations.length} equations · numbered in manuscript order · plain-text notation
            </p>
          </div>
          <div data-r-plate>
            <EquationPlate equations={equations} />
          </div>
        </div>

        {/* ---------- Milestones + CTA ---------- */}
        <div className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-12 border-t border-violet/20 pt-12 md:mt-28 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-8">
            <p className="label-mono mb-8 text-[0.62rem]">Where the work stands</p>
            <Milestones items={milestones} />
          </div>
          <div className="flex min-w-0 flex-col items-start gap-4 lg:col-span-4 lg:items-end">
            <Link
              href={`/projects/${project.slug}`}
              data-cursor="link"
              className="group/cta inline-flex h-12 items-center gap-2 rounded-full bg-violet px-6 text-sm font-medium text-background transition-[filter] hover:brightness-110"
            >
              Read the research case study
              <ArrowRight aria-hidden className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:translate-x-1" />
            </Link>
            <AskKaiButton projectSlug={project.slug} projectTitle={project.title} />
          </div>
        </div>
      </div>
    </section>
  );
}

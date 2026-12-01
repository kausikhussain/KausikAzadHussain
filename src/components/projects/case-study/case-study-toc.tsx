"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ChevronDown } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import type { CaseSectionMeta } from "./case-section";

/**
 * Tracks which section is currently being read: the last section whose top has crossed a
 * reading line ~30% down the viewport. IntersectionObserver only tells us *when* to recompute,
 * so we never do layout reads on every scroll frame.
 */
export function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);

  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const recompute = () => {
      const line = window.innerHeight * 0.3;
      let current: string | null = els[0].id;
      for (const el of els) {
        if (el.getBoundingClientRect().top - line <= 0) current = el.id;
        else break;
      }
      setActive(current);
    };

    const observer = new IntersectionObserver(recompute, {
      // A thin band around the reading line plus the full viewport, so entering/leaving triggers updates.
      rootMargin: "-30% 0px -69% 0px",
      threshold: [0, 1],
    });
    els.forEach((el) => observer.observe(el));
    recompute();
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

/**
 * Case-study navigation.
 *
 * Desktop (lg+): a sticky vertical table of contents with the active section highlighted
 * (`aria-current`) and a progress rail.
 * Mobile: a compact sticky bar with a reading-progress line and a disclosure menu listing
 * every section.
 */
export function CaseStudyToc({
  sections,
  title,
  variant = "rail",
}: {
  sections: CaseSectionMeta[];
  title: string;
  /** `rail`: sticky vertical list in a left column (lg+). `bar`: sticky horizontal chapter strip (lg+). */
  variant?: "rail" | "bar";
}) {
  const idKey = sections.map((s) => s.id).join("|");
  const ids = useMemo(() => idKey.split("|"), [idKey]);
  const active = useActiveSection(ids);
  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === active));
  const reduce = useReducedMotion();

  return (
    <>
      {variant === "rail" ? (
        <DesktopToc sections={sections} active={active} activeIndex={activeIndex} />
      ) : (
        <DesktopBar sections={sections} active={active} activeIndex={activeIndex} reduce={reduce ?? false} />
      )}
      <MobileToc
        sections={sections}
        active={active}
        activeIndex={activeIndex}
        title={title}
        reduce={reduce ?? false}
        bleed={variant === "rail"}
      />
    </>
  );
}

/**
 * Product edition: a horizontal, sticky chapter strip under the site header, with a reading
 * progress line. The active chapter is kept in view by scrolling the strip itself (never the page).
 */
function DesktopBar({
  sections,
  active,
  activeIndex,
  reduce,
}: {
  sections: CaseSectionMeta[];
  active: string | null;
  activeIndex: number;
  reduce: boolean;
}) {
  const stripRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  useEffect(() => {
    const strip = stripRef.current;
    const item = strip?.querySelector<HTMLElement>(`[data-toc="${active}"]`);
    if (!strip || !item) return;
    const left = item.offsetLeft - strip.clientWidth / 2 + item.clientWidth / 2;
    strip.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [active, reduce]);

  return (
    <nav aria-label="Case study sections" className="container-wide sticky top-[4.6rem] z-30 hidden lg:block">
      <div className="overflow-hidden rounded-full border border-hairline bg-background/90 shadow-[0_16px_40px_-24px_rgb(0_0_0/0.7)] backdrop-blur-xl">
        <div className="flex items-center gap-4 pl-5">
          <span className="label-mono shrink-0 text-[0.6rem]">
            <span className="text-[var(--accent-ink)] tabular-nums">{String(activeIndex + 1).padStart(2, "0")}</span>
            <span aria-hidden> / {String(sections.length).padStart(2, "0")}</span>
          </span>
          <ol
            ref={stripRef}
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-1.5 pr-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sections.map((s, i) => {
              const isActive = s.id === active;
              return (
                <li key={s.id} data-toc={s.id} className="shrink-0">
                  <a
                    href={`#${s.id}`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-2 rounded-full px-3.5 text-[0.8rem] whitespace-nowrap transition-colors duration-300",
                      isActive
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground",
                    )}
                  >
                    <span className={cn("font-mono text-[0.6rem] tabular-nums", isActive ? "text-background/60" : "text-muted-foreground/60")}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.label}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="relative h-px w-full bg-hairline">
          <motion.span
            aria-hidden
            className="absolute inset-0 origin-left bg-[var(--accent-ink)]"
            style={{ scaleX: reduce ? scrollYProgress : scaleX }}
          />
        </div>
      </div>
    </nav>
  );
}

function DesktopToc({
  sections,
  active,
  activeIndex,
}: {
  sections: CaseSectionMeta[];
  active: string | null;
  activeIndex: number;
}) {
  const progress = sections.length > 1 ? activeIndex / (sections.length - 1) : 1;
  return (
    <nav aria-label="Case study sections" className="hidden lg:block">
      <div className="sticky top-28">
        <p className="label-mono mb-5">Contents</p>
        <div className="relative pl-5">
          {/* Progress rail */}
          <span aria-hidden className="absolute left-0 top-1 bottom-1 w-px bg-hairline" />
          <span
            aria-hidden
            className="absolute left-0 top-1 w-px origin-top bg-[var(--accent-ink)] transition-[height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ height: `calc((100% - 0.5rem) * ${progress})` }}
          />
          <ol className="space-y-0.5">
            {sections.map((s, i) => {
              const isActive = s.id === active;
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "group flex items-baseline gap-3 py-1.5 text-sm transition-colors duration-300",
                      isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[0.62rem] tabular-nums tracking-[0.1em] transition-colors",
                        isActive ? "text-[var(--accent-ink)]" : "text-muted-foreground/60",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className={cn("transition-transform duration-300", isActive && "translate-x-0.5")}>{s.label}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </nav>
  );
}

function MobileToc({
  sections,
  active,
  activeIndex,
  title,
  reduce,
  bleed,
}: {
  sections: CaseSectionMeta[];
  active: string | null;
  activeIndex: number;
  title: string;
  reduce: boolean;
  /** Cancel the parent container's padding (when rendered inside .container-x). */
  bleed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const current = sections[activeIndex];

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav aria-label="Case study sections" className={cn("sticky top-[var(--header-h,4.75rem)] z-30 lg:hidden", bleed && "-mx-4 sm:-mx-6")}>
      <div className="glass border-x-0 border-t-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
          className="flex h-12 w-full items-center gap-3 px-4 text-left sm:px-6"
        >
          <span className="font-mono text-[0.66rem] tabular-nums text-[var(--accent-ink)]">
            {String(activeIndex + 1).padStart(2, "0")}/{String(sections.length).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">
            <span className="sr-only">{title}, current section: </span>
            {current?.label}
          </span>
          <span className="label-mono text-[0.62rem]">Contents</span>
          <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-300", open && "rotate-180")} />
        </button>
        <div className="relative h-px w-full bg-hairline">
          <motion.span
            aria-hidden
            className="absolute inset-0 origin-left bg-[var(--accent-ink)]"
            style={{ scaleX: reduce ? scrollYProgress : scaleX }}
          />
        </div>
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              id={menuId}
              key="menu"
              initial={reduce ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
              className="overflow-hidden"
            >
              <ol className="max-h-[60vh] overflow-y-auto px-2 py-2 sm:px-4">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      onClick={() => setOpen(false)}
                      aria-current={s.id === active ? "true" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm",
                        s.id === active ? "bg-surface-2/70 text-foreground" : "text-muted-foreground",
                      )}
                    >
                      <span className="font-mono text-[0.62rem] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ol>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </nav>
  );
}

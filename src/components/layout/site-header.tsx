"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { navItems, profile } from "@/content";
import { useKai } from "@/components/kai/kai-context";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { MobileNav, navHref } from "@/components/layout/mobile-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Shared navigation model (also used by the mobile overlay)
 * -----------------------------------------------------------------------------------------------*/

/** Home section ids observed for the active indicator, in page order. */
const SECTION_IDS = ["hero", ...navItems.map((item) => item.id)];

/** Inline links. KAI gets a dedicated button instead of a link to its section. */
export const NAV_LINKS = navItems.filter((item) => item.id !== "kai");

/** Initials for the monogram, e.g. "SK Kausik Hussain" → "SK". */
export const MONOGRAM = profile.name.split(/\s+/)[0]?.toUpperCase().slice(0, 2) ?? "SK";
/** Wordmark without the leading initials, e.g. "Kausik Hussain". */
export const WORDMARK = profile.name.replace(/^\S+\s+/, "");

/* -------------------------------------------------------------------------------------------------
 * Hooks
 * -----------------------------------------------------------------------------------------------*/

/**
 * Which home section is under the reading line (a band around 45% of the viewport height).
 * Returns null when disabled (non-home routes) or while the hero is in view.
 */
function useActiveSection(enabled: boolean): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (elements.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // The last section (in page order) crossing the reading line wins.
        const current = [...SECTION_IDS].reverse().find((id) => visible.has(id)) ?? null;
        setActive(current === "hero" ? null : current);
      },
      { rootMargin: "-45% 0px -54% 0px", threshold: 0 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [enabled]);

  return enabled ? active : null;
}

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

/** True once the page has scrolled past `threshold`; hydration-safe (false on the server). */
function useScrolledPast(threshold: number): boolean {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > threshold,
    () => false,
  );
}

/* -------------------------------------------------------------------------------------------------
 * KAI launcher (also used by the 404 page)
 * -----------------------------------------------------------------------------------------------*/

export function KaiLaunchButton({ className, children }: { className?: string; children?: ReactNode }) {
  const { open } = useKai();
  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "group inline-flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-signal/30 bg-signal/[0.08] pl-3.5 pr-4 text-[0.8rem] font-medium text-foreground transition-colors hover:border-signal/60 hover:bg-signal/[0.14]",
        className,
      )}
    >
      <span aria-hidden className="relative flex size-2">
        <span className="absolute inset-0 rounded-full bg-signal opacity-50 motion-safe:animate-pulse-soft" />
        <span className="relative m-auto size-1.5 rounded-full bg-signal" />
      </span>
      {children ?? "Ask KAI"}
    </button>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Header
 * -----------------------------------------------------------------------------------------------*/

/**
 * Fixed site header. Transparent over the hero, condenses into a glass bar after 24px of scroll,
 * hides while scrolling down and returns on the way up (never with reduced motion, never while the
 * mobile menu is open, and always when focus moves into it).
 */
export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/";
  const reduce = useReducedMotion();
  const scrolled = useScrolledPast(24);
  const section = useActiveSection(isHome);
  const activeId = isHome ? section : pathname.startsWith("/projects") ? "projects" : null;

  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? y;
    if (reduce || menuOpen || y < 140) {
      if (hidden) setHidden(false);
      return;
    }
    const delta = y - previous;
    if (Math.abs(delta) < 4) return;
    const next = delta > 0;
    if (next !== hidden) setHidden(next);
  });

  const onMenuOpenChange = useCallback((open: boolean) => {
    setMenuOpen(open);
    if (open) setHidden(false);
  }, []);

  const isHidden = hidden && !menuOpen && !reduce;

  return (
    <motion.header
      className="no-print fixed inset-x-0 top-0 z-50"
      initial={false}
      animate={{ y: isHidden ? "-110%" : "0%" }}
      transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
      onFocusCapture={() => setHidden(false)}
    >
      <div className="container-x pt-2.5 sm:pt-3">
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-2xl border px-2.5 transition-[height,background-color,border-color,box-shadow,backdrop-filter] duration-500 ease-out-expo sm:px-3",
            scrolled
              ? "glass h-14 shadow-[0_12px_40px_-24px_rgb(0_0_0/0.6)]"
              : "h-16 border-transparent bg-transparent",
          )}
        >
          <Link href="/" className="group flex min-h-11 items-center gap-3 rounded-full pr-2" aria-label={`${profile.name}, home`}>
            <span className="relative grid size-9 place-items-center rounded-full border border-foreground/15 bg-background/40 transition-colors group-hover:border-foreground/35">
              <span className="display text-[1.02rem] leading-none tracking-[-0.01em] text-foreground">{MONOGRAM}</span>
              <span aria-hidden className="absolute -right-0.5 top-0.5 size-1.5 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]" />
            </span>
            <span className="hidden text-[0.92rem] font-medium tracking-tight text-foreground sm:block lg:hidden xl:block">
              {WORDMARK}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center">
              {NAV_LINKS.map((item) => {
                const active = activeId === item.id;
                const href = navHref(item, isHome);
                const className = cn(
                  "relative flex h-9 items-center rounded-full px-3 text-[0.8rem] transition-colors xl:px-3.5",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                );
                const content = (
                  <>
                    {active ? (
                      reduce ? (
                        <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-foreground/[0.07] ring-1 ring-inset ring-hairline" />
                      ) : (
                        <motion.span
                          aria-hidden
                          layoutId="site-nav-active"
                          className="absolute inset-0 -z-10 rounded-full bg-foreground/[0.07] ring-1 ring-inset ring-hairline"
                          transition={{ type: "spring", bounce: 0.18, duration: 0.55 }}
                        />
                      )
                    ) : null}
                    {item.label}
                  </>
                );
                return (
                  <li key={item.id} className="relative isolate">
                    {isHome ? (
                      <a href={href} className={className} aria-current={active ? "location" : undefined}>
                        {content}
                      </a>
                    ) : (
                      <Link href={href} className={className} aria-current={active ? "page" : undefined}>
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <KaiLaunchButton className="hidden sm:inline-flex" />
            <ThemeToggle className="hidden lg:inline-flex" />
            <MobileNav links={NAV_LINKS} isHome={isHome} activeId={activeId} onOpenChange={onMenuOpenChange} />
          </div>
        </div>
      </div>
    </motion.header>
  );
}

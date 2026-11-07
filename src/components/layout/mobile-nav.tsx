"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowUpRight, X } from "lucide-react";
import { profile, type NavItem } from "@/content";
import { useKai } from "@/components/kai/kai-context";
import { DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { BRAND_LABELS, BrandIcon, SOCIALS } from "@/components/sections/hero";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** On the home page link straight to the anchor; elsewhere go home first. */
export function navHref(item: Pick<NavItem, "id" | "href">, isHome: boolean): string {
  return isHome ? `#${item.id}` : item.href;
}

/** Staggered entrance for overlay content; renders static with reduced motion. */
function Stagger({
  index,
  className,
  children,
  as = "div",
}: {
  index: number;
  className?: string;
  children: ReactNode;
  as?: "div" | "li";
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.slow, ease: EASE_OUT_EXPO, delay: 0.06 + index * 0.045 }}
    >
      {children}
    </Comp>
  );
}

/**
 * Full-screen navigation for viewports below `lg`. Built on the Base UI dialog (via Sheet), so focus
 * is trapped while open, Escape closes it and focus returns to the menu button. In-page links wait
 * for the close transition (and the scroll lock release) before scrolling to their section.
 */
export function MobileNav({
  links,
  isHome,
  activeId,
  onOpenChange,
}: {
  links: NavItem[];
  isHome: boolean;
  activeId: string | null;
  onOpenChange?: (open: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const { open: openKai } = useKai();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  /** Section to scroll to, or "kai" to open the assistant, once the overlay has fully closed. */
  const pending = useRef<{ kind: "section"; id: string } | { kind: "kai" } | null>(null);

  // Close on any route change (adjusting state during render, not in an effect).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const onSectionLink = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    pending.current = { kind: "section", id };
    setOpen(false);
  };

  const onAskKai = () => {
    pending.current = { kind: "kai" };
    setOpen(false);
  };

  const afterClose = () => {
    const action = pending.current;
    pending.current = null;
    if (!action) return;
    if (action.kind === "kai") {
      openKai();
      return;
    }
    const target = document.getElementById(action.id);
    if (!target) return;
    window.history.pushState(null, "", `#${action.id}`);
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // Move focus with the reader so keyboard and screen-reader users land in the section.
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  return (
    <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={(isOpen) => !isOpen && afterClose()}>
      <SheetTrigger
        render={
          <button
            type="button"
            aria-label="Open menu"
            className="group grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-foreground/[0.06] lg:hidden"
          />
        }
      >
        <span aria-hidden className="flex w-[1.15rem] flex-col items-end gap-[5px]">
          <span className="h-px w-full bg-current" />
          <span className="h-px w-2/3 bg-current transition-[width] duration-500 ease-out-expo group-hover:w-full" />
        </span>
      </SheetTrigger>

      <SheetContent
        side="top"
        showCloseButton={false}
        finalFocus={() => pending.current === null}
        className="bottom-0 h-dvh! max-h-dvh gap-0 overflow-y-auto overscroll-contain border-0! bg-background/[0.97] p-0 shadow-none supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur-2xl lg:hidden"
      >
        <div aria-hidden className="hairline-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_80%_60%_at_80%_10%,black,transparent_70%)]" />

        <div className="container-x relative flex min-h-full flex-col pb-8 pt-2.5 sm:pt-3">
          {/* Top bar mirrors the header so the close button sits where the menu button was. */}
          <div className="flex h-16 items-center justify-between px-2.5 sm:px-3">
            <SheetTitle className="label-mono font-mono text-[0.7rem] font-normal text-muted-foreground">
              Menu <span className="text-signal">/</span> Index
            </SheetTitle>
            <SheetClose
              render={
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline pl-4 pr-3 text-sm text-foreground transition-colors hover:border-foreground/40"
                />
              }
            >
              Close
              <X aria-hidden className="size-4" />
            </SheetClose>
          </div>
          <SheetDescription className="sr-only">Site sections, profiles and settings.</SheetDescription>

          <nav aria-label="Mobile" className="mt-6 flex-1 sm:mt-10">
            <ul className="border-t border-hairline">
              {links.map((item, index) => {
                const active = activeId === item.id;
                const href = navHref(item, isHome);
                const className = cn(
                  "group flex min-h-14 items-baseline gap-4 py-3 sm:gap-6 sm:py-4",
                  active ? "text-foreground" : "text-ink-soft hover:text-foreground",
                );
                const inner = (
                  <>
                    <span className="label-mono w-6 shrink-0 text-[0.62rem] tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="display text-[clamp(2.4rem,11vw,4.25rem)] leading-[1] transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5">
                      {active ? <em>{item.label}</em> : item.label}
                    </span>
                    {active ? (
                      <span aria-hidden className="ml-auto size-1.5 self-center rounded-full bg-signal shadow-[0_0_10px_var(--signal)]" />
                    ) : null}
                  </>
                );
                return (
                  <Stagger as="li" key={item.id} index={index} className="border-b border-hairline">
                    {isHome ? (
                      <a
                        href={href}
                        onClick={(e) => onSectionLink(e, item.id)}
                        className={className}
                        aria-current={active ? "location" : undefined}
                      >
                        {inner}
                      </a>
                    ) : (
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        className={className}
                        aria-current={active ? "page" : undefined}
                      >
                        {inner}
                      </Link>
                    )}
                  </Stagger>
                );
              })}
            </ul>
          </nav>

          <Stagger index={links.length} className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onAskKai}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-signal px-6 text-sm font-medium text-signal-ink transition-colors hover:bg-signal/90"
            >
              <span aria-hidden className="size-1.5 rounded-full bg-signal-ink/70" />
              Ask KAI
            </button>
            <ThemeToggle withLabel className="h-12 justify-center" />
          </Stagger>

          <Stagger index={links.length + 1} className="mt-10 flex flex-wrap items-end justify-between gap-6 border-t border-hairline pt-6">
            <div className="min-w-0">
              <p className="label-mono text-[0.62rem]">Write to me</p>
              <a
                href={`mailto:${profile.email}`}
                className="mt-1.5 inline-flex min-h-10 items-center text-[0.95rem] text-foreground underline decoration-hairline underline-offset-4 hover:decoration-signal [overflow-wrap:anywhere]"
              >
                {profile.email}
              </a>
            </div>
            <ul className="flex items-center gap-1" aria-label="Profiles and résumé">
              {SOCIALS.map(({ name, href }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${BRAND_LABELS[name]} (opens in a new tab)`}
                    className="grid size-11 place-items-center rounded-full border border-hairline text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                  >
                    <BrandIcon name={name} className="size-4" />
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/resume"
                  onClick={() => setOpen(false)}
                  className="ml-1 inline-flex h-11 items-center gap-1.5 rounded-full border border-hairline px-4 text-sm text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  Résumé
                  <ArrowUpRight aria-hidden className="size-3.5" />
                </Link>
              </li>
            </ul>
          </Stagger>
        </div>
      </SheetContent>
    </Sheet>
  );
}

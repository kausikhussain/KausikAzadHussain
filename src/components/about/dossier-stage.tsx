"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/components/motion/smooth-scroll";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";

/**
 * Scroll choreography for the About dossier, applied to server-rendered children by attribute:
 *  - `data-reveal-line`: masked line rises into place when it enters the viewport.
 *  - `data-parallax="<yPercent>"`: scrubbed depth drift across the section (≥ 768px only).
 * Markup is always the final state, so reduced motion / no-JS simply see the static layout.
 */
export function DossierStage({ children, className }: { children: ReactNode; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (reduce || !root) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
        gsap.from(group.querySelectorAll("[data-reveal-line]"), {
          yPercent: 115,
          rotate: 2,
          duration: 1.25,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: group, start: "top 86%", once: true },
        });
      });

      mm.add("(min-width: 768px)", () => {
        root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
          const amount = Number(el.dataset.parallax) || 0;
          gsap.fromTo(
            el,
            { yPercent: -amount / 2 },
            {
              yPercent: amount / 2,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });
      });
    }, root);
    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [reduce]);

  return (
    <div ref={rootRef} className={className}>
      {children}
    </div>
  );
}

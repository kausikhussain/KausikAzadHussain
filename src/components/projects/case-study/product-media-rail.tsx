"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { MediaAsset, Project } from "@/content";
import { ProjectVisual } from "@/components/projects/visuals";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { useActiveSection } from "./case-study-toc";
import { LaptopFrame, MediaTag, PhoneFrame } from "./media-frames";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Product edition: the sticky media column beside the story.
 *
 * Real screenshots appear in CSS device frames (laptop for desktop captures, a phone overlapping
 * it for mobile captures) and advance as the reader moves through the story's chapters. With no
 * captures, the project's illustration sits on a frosted plate instead: an illustration is never
 * put inside a device frame, so it can't be mistaken for the real interface.
 */
export function ProductMediaRail({
  project,
  desktop,
  mobile,
  sectionIds,
}: {
  project: Project;
  desktop: MediaAsset[];
  mobile: MediaAsset[];
  sectionIds: string[];
}) {
  const reduce = useReducedMotion() ?? false;
  const idKey = sectionIds.join("|");
  const ids = useMemo(() => idKey.split("|"), [idKey]);
  const active = useActiveSection(ids);
  const at = Math.max(0, ids.indexOf(active ?? ""));
  const slides = desktop.length;
  const current = slides ? Math.min(slides - 1, Math.floor((at / ids.length) * slides)) : 0;
  const phone = mobile.length ? mobile[Math.min(mobile.length - 1, current)] : undefined;
  const asset = desktop[current];

  return (
    <div className="relative flex h-full flex-col justify-center py-10">
      {/* Light pooled under the device. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[10%] bottom-[10%]"
        style={{
          background:
            "radial-gradient(50% 50% at 50% 55%, color-mix(in oklab, var(--project-accent) 18%, transparent), transparent 70%)",
        }}
      />
      {slides ? (
        <div className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={asset.src}
              initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.98 }}
              transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            >
              <LaptopFrame asset={asset} tag={false} className={cn(phone && "mr-[12%]")} />
            </motion.div>
          </AnimatePresence>
          {phone ? (
            <PhoneFrame asset={phone} className="absolute -bottom-6 right-0 w-[26%]" />
          ) : null}
          <div className="mt-10 flex items-center justify-between gap-4">
            <MediaTag asset={asset} />
            {slides > 1 ? (
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground">
                <span className="text-foreground tabular-nums">{pad(current + 1)}</span> / {pad(slides)}
              </p>
            ) : null}
          </div>
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{asset.alt}</p>
        </div>
      ) : (
        <figure className="relative">
          <div className="mat-frost relative overflow-hidden rounded-[1.75rem] p-2.5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-background/70">
              <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} tag={false} className="h-full w-full" />
            </div>
          </div>
          <figcaption className="mt-5 flex flex-col gap-3">
            <MediaTag illustration className="w-fit" />
            <span className="max-w-md text-sm leading-relaxed text-muted-foreground">{project.visualCaption}</span>
          </figcaption>
        </figure>
      )}
    </div>
  );
}

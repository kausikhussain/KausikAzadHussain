"use client";

import type { ProjectVisual as ProjectVisualKind } from "@/content/types";
import { CrowdMap } from "./crowd-map";
import { DistributedNodes } from "./distributed-nodes";
import { TelemedFlow } from "./telemed-flow";
import { ResearchFigure } from "./research-figure";
import { RealtimeSync } from "./realtime-sync";
import { RideDispatch } from "./ride-dispatch";
import { LmsRoles } from "./lms-roles";
import { Storefront } from "./storefront";
import { SiteSections } from "./site-sections";
import { RagPipeline } from "./rag-pipeline";
import { ConsentLedger } from "./consent-ledger";
import type { VisualProps } from "./shared";

export type { VisualProps } from "./shared";
export {
  CrowdMap,
  DistributedNodes,
  TelemedFlow,
  ResearchFigure,
  RealtimeSync,
  RideDispatch,
  LmsRoles,
  Storefront,
  SiteSections,
  RagPipeline,
  ConsentLedger,
};

/**
 * Illustrative, explanatory mini-visualisation of how a project's system works.
 * SVG + motion only (no WebGL). Pauses off screen, renders a meaningful still
 * under reduced motion, and carries an "Illustrative" tag.
 *
 * Sizing: fills its width at 16/10 by default; pass `className="h-full w-full"`
 * to fill a framed panel of any aspect (the drawing is contained and centred,
 * backdrop elements bleed to the edges).
 *
 * `interactive` (default true) renders real buttons / tooltips where a visual has
 * them. Pass `interactive={false}` whenever the visual sits inside a link or a
 * button (e.g. a project card) so there is no nested interactive content.
 * `tag={false}` hides the visual's own "Illustrative" tag when the frame around
 * it already shows one.
 */
export function ProjectVisual({
  visual,
  accent,
  className,
  interactive = true,
  tag = true,
}: { visual: ProjectVisualKind } & VisualProps) {
  const props: VisualProps = { accent, className, interactive, tag };
  switch (visual) {
    case "crowd-map":
      return <CrowdMap {...props} />;
    case "distributed-nodes":
      return <DistributedNodes {...props} />;
    case "telemed-flow":
      return <TelemedFlow {...props} />;
    case "research-figure":
      return <ResearchFigure {...props} />;
    case "realtime-sync":
      return <RealtimeSync {...props} />;
    case "ride-dispatch":
      return <RideDispatch {...props} />;
    case "lms-roles":
      return <LmsRoles {...props} />;
    case "storefront":
      return <Storefront {...props} />;
    case "site-sections":
      return <SiteSections {...props} />;
    case "rag-pipeline":
      return <RagPipeline {...props} />;
    case "consent-ledger":
      return <ConsentLedger {...props} />;
  }
}

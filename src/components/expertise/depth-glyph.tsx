import { cn } from "@/lib/utils";
import type { Depth } from "./universe-data";

/**
 * The same moon glyphs the orbit uses, for HTML: core = solid, working = tinted, familiar = hollow dashed.
 * Decorative; the depth is always also written as text next to it.
 */
export function DepthGlyph({ depth, className }: { depth: Depth; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={cn("size-3 shrink-0 overflow-visible", className)}>
      {depth === "core" ? (
        <circle cx={6} cy={6} r={4.5} fill="currentColor" />
      ) : depth === "working" ? (
        <circle cx={6} cy={6} r={4} fill="currentColor" fillOpacity={0.4} stroke="currentColor" strokeWidth={1.2} />
      ) : (
        <circle cx={6} cy={6} r={4} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="1.6 1.6" />
      )}
    </svg>
  );
}

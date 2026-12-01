import { contourPath, sampleGrid, terrain } from "./geometry";
import { cn } from "@/lib/utils";

const W = 1600;
const H = 1000;
const LEVELS = [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92];

// Computed once per module load: deterministic, identical on server and client.
let cache: string[] | null = null;
function paths(): string[] {
  if (!cache) {
    const grid = sampleGrid(64, 40, terrain);
    cache = LEVELS.map((lv) => contourPath(grid, lv, W, H));
  }
  return cache;
}

/** Decorative topographic contour field (Direction B's survey texture), purely presentational. */
export function TopoBackdrop({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none", className)}
    >
      <g fill="none" className="stroke-violet" strokeLinecap="round">
        {paths().map((d, i) => (
          <path key={i} d={d} strokeWidth={i % 3 === 0 ? 1.4 : 0.7} strokeOpacity={0.18 + i * 0.03} />
        ))}
      </g>
    </svg>
  );
}

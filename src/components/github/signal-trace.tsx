import { cn } from "@/lib/utils";

/**
 * The telemetry wall's "calm signal flow": a slow carrier wave across the chamber with
 * packets drifting along it. Purely decorative (it encodes no data) and aria-hidden.
 * When GitHub is unreachable it flatlines. Server-rendered SVG; CSS animation only,
 * which the global reduced-motion rule stills.
 */

const W = 1200;
const H = 72;

function wave(): string {
  const points: string[] = [];
  for (let x = 0; x <= W; x += 8) {
    const t = x / W;
    // Two incommensurate sines, tapered at both ends so it fades into the margins.
    const envelope = Math.sin(Math.PI * t);
    const y = H / 2 + envelope * (Math.sin(t * 14.2) * 14 + Math.sin(t * 37.7 + 1.3) * 5);
    points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`);
  }
  return points.join(" ");
}

const WAVE = wave();
const FLAT = `M0 ${H / 2} L${W} ${H / 2}`;

export function SignalTrace({ className, calm = true }: { className?: string; calm?: boolean }) {
  const d = calm ? WAVE : FLAT;
  return (
    <div aria-hidden className={cn("pointer-events-none relative h-14 w-full md:h-[4.5rem]", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="signal-trace-fade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.2" stopColor="currentColor" stopOpacity="1" />
            <stop offset="0.8" stopColor="currentColor" stopOpacity="1" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={FLAT} className="text-hairline" stroke="url(#signal-trace-fade)" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" />
        <path
          d={d}
          className={calm ? "text-signal/45" : "text-warning/50"}
          stroke="url(#signal-trace-fade)"
          strokeWidth="1.25"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
        {calm ? (
          <path
            d={d}
            className="animate-dash text-signal [animation-duration:2.8s]"
            stroke="url(#signal-trace-fade)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="2 22"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
    </div>
  );
}

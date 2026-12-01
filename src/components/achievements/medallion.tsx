import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Engraved-metal medallion (SVG): brushed disc, guilloché rosette, a ring of
 * engraved ticks and the event name set on a circular path. Purely decorative
 * (aria-hidden); the standing is always also rendered as real text nearby.
 *
 * `tone="amber"` is reserved for the top standing; "steel" for other finals.
 */
export function Medallion({
  arcText,
  centerTop,
  centerBottom,
  tone = "amber",
  className,
  rosetteClassName,
}: {
  arcText: string;
  centerTop: string;
  centerBottom: string;
  tone?: "amber" | "steel";
  className?: string;
  /** Hook for scroll-driven rotation of the engraving. */
  rosetteClassName?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const C = 200;
  const metal = tone === "amber" ? "var(--warm)" : "var(--silver)";
  const ring = (r: number) => `M ${C - r} ${C} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`;
  const label = `${arcText.toUpperCase()}  ·  `;

  return (
    <svg aria-hidden viewBox="0 0 400 400" className={cn("h-auto w-full overflow-visible", className)}>
      <defs>
        <radialGradient id={`face-${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={metal} stopOpacity={0.55} />
          <stop offset="45%" stopColor={metal} stopOpacity={0.2} />
          <stop offset="100%" stopColor={metal} stopOpacity={0.04} />
        </radialGradient>
        <linearGradient id={`spec-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.22} />
          <stop offset="40%" stopColor="#fff" stopOpacity={0} />
          <stop offset="75%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id={`halo-${uid}`}>
          <stop offset="55%" stopColor={metal} stopOpacity={tone === "amber" ? 0.32 : 0.14} />
          <stop offset="100%" stopColor={metal} stopOpacity={0} />
        </radialGradient>
        <path id={`arc-${uid}`} d={ring(168)} />
        <pattern id={`brush-${uid}`} width="4" height="400" patternUnits="userSpaceOnUse">
          <rect width="1" height="400" fill="#fff" fillOpacity={0.035} />
        </pattern>
      </defs>

      {/* Warm halo (the key light catching the rim) */}
      <circle cx={C} cy={C} r={250} fill={`url(#halo-${uid})`} />

      {/* Disc */}
      <circle cx={C} cy={C} r={196} className="fill-charcoal" />
      <circle cx={C} cy={C} r={196} fill={`url(#face-${uid})`} />
      <circle cx={C} cy={C} r={196} fill={`url(#brush-${uid})`} />
      <circle cx={C} cy={C} r={196} fill="none" stroke={metal} strokeOpacity={0.9} strokeWidth={2.5} />
      <circle cx={C} cy={C} r={186} fill="none" stroke={metal} strokeOpacity={0.35} strokeWidth={1} />

      {/* Engraved ticks */}
      <g stroke={metal} strokeOpacity={0.55}>
        {Array.from({ length: 120 }, (_, i) => {
          const a = (i / 120) * Math.PI * 2;
          const r0 = i % 10 === 0 ? 140 : 145;
          const x0 = C + Math.cos(a) * r0;
          const y0 = C + Math.sin(a) * r0;
          const x1 = C + Math.cos(a) * 150;
          const y1 = C + Math.sin(a) * 150;
          return <line key={i} x1={x0.toFixed(2)} y1={y0.toFixed(2)} x2={x1.toFixed(2)} y2={y1.toFixed(2)} strokeWidth={i % 10 === 0 ? 1.4 : 0.6} />;
        })}
      </g>

      {/* Arc lettering */}
      <text fontSize={13} letterSpacing="3.2" className="font-mono" fill={metal} fillOpacity={0.95}>
        <textPath href={`#arc-${uid}`} startOffset="0">
          {label.repeat(Math.max(1, Math.ceil(1050 / (label.length * 11.4))))}
        </textPath>
      </text>

      {/* Guilloché rosette */}
      <g className={rosetteClassName} style={{ transformOrigin: "200px 200px", transformBox: "view-box" }}>
        <g fill="none" stroke={metal} strokeOpacity={0.3} strokeWidth={0.7}>
          {Array.from({ length: 18 }, (_, i) => (
            <ellipse key={i} cx={C} cy={C} rx={132} ry={48} transform={`rotate(${i * 10} ${C} ${C})`} />
          ))}
        </g>
      </g>

      {/* Center boss */}
      <circle cx={C} cy={C} r={88} className="fill-charcoal" />
      <circle cx={C} cy={C} r={88} fill={`url(#face-${uid})`} />
      <circle cx={C} cy={C} r={88} fill="none" stroke={metal} strokeOpacity={0.8} strokeWidth={1.5} />
      <circle cx={C} cy={C} r={80} fill="none" stroke={metal} strokeOpacity={0.3} strokeWidth={0.75} strokeDasharray="1 3" />
      <text x={C} y={C + 12} textAnchor="middle" fontSize={50} className="font-grotesk" fontWeight={800} fill="currentColor" style={{ color: "var(--foreground)" }}>
        {centerTop}
      </text>
      <text x={C} y={C + 40} textAnchor="middle" fontSize={11} letterSpacing="2.6" className="font-mono" fill={metal}>
        {centerBottom.toUpperCase()}
      </text>

      {/* Specular sheen over everything */}
      <circle cx={C} cy={C} r={196} fill={`url(#spec-${uid})`} />
    </svg>
  );
}

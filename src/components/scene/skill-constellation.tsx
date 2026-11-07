"use client";

/**
 * SkillConstellation: decorative, interactive map of the skill clusters.
 *
 * - With 3D available (and the shared canvas live) it renders a drei <View>
 *   placeholder; the constellation itself is drawn by the site's single canvas.
 * - Otherwise (reduced motion, low power, no WebGL, compact screens, or before
 *   the canvas is ready) it renders a lightweight static SVG of the same layout.
 *
 * Always aria-hidden: the Expertise section renders the accessible cluster list
 * and drives `activeId`. Mouse hover/click here is a convenience mirror of it.
 */
import {
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import dynamic from "next/dynamic";
import type { SkillCluster } from "@/content";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { buildConstellation, rotateAround, CONSTELLATION_RADIUS } from "./constellation-geometry";
import { useCanvasLive } from "./scene-store";

/** Only fetched once the shared canvas is live, so three.js is already loaded by then. */
const ConstellationView = dynamic(() => import("./constellation-view"), { ssr: false, loading: () => null });

export interface SkillConstellationProps {
  clusters: SkillCluster[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** Upper bound on clusters the 3D picker tracks. */
const MAX_CLUSTERS = 64;

/** Pick radius around a projected core, in CSS pixels. */
const PICK_RADIUS = 40;

interface HoverState {
  index: number;
  /** Position of the hovered core in % of the container (3D mode only). */
  left: number;
  top: number;
}

export function SkillConstellation({ clusters, activeId, onSelect }: SkillConstellationProps) {
  const caps = useCapabilities();
  const live = useCanvasLive();
  const use3D = caps.ready && caps.allow3D && !caps.compact && live;
  const activeIndex = clusters.findIndex((c) => c.id === activeId);

  const hoverRef = useRef(-1);
  // Written by the 3D view each frame; sized generously so it never needs reallocating.
  const projRef = useRef<Float32Array>(new Float32Array(MAX_CLUSTERS * 3));
  const [hover, setHover] = useState<HoverState | null>(null);

  /** Nearest projected core under the pointer (3D mode), or null. */
  const pick = (event: ReactMouseEvent<HTMLDivElement>): HoverState | null => {
    const rect = event.currentTarget.getBoundingClientRect();
    const proj = projRef.current;
    let best = -1;
    let bestD = PICK_RADIUS;
    let left = 0;
    let top = 0;
    for (let i = 0; i < Math.min(clusters.length, MAX_CLUSTERS); i++) {
      if (proj[i * 3 + 2] < 0.5) continue;
      const x = ((proj[i * 3] + 1) / 2) * rect.width;
      const y = ((1 - proj[i * 3 + 1]) / 2) * rect.height;
      const d = Math.hypot(event.clientX - rect.left - x, event.clientY - rect.top - y);
      if (d < bestD) {
        bestD = d;
        best = i;
        left = (x / rect.width) * 100;
        top = (y / rect.height) * 100;
      }
    }
    return best >= 0 ? { index: best, left, top } : null;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!use3D || event.pointerType === "touch") return;
    const next = pick(event);
    hoverRef.current = next ? next.index : -1;
    setHover((prev) => {
      if (!prev || !next) return next;
      const same =
        prev.index === next.index && Math.abs(prev.left - next.left) < 0.5 && Math.abs(prev.top - next.top) < 0.5;
      return same ? prev : next;
    });
  };

  const onPointerLeave = () => {
    hoverRef.current = -1;
    setHover(null);
  };

  const onClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!use3D) return;
    const hit = pick(event);
    if (hit) onSelect(clusters[hit.index].id);
  };

  return (
    <div
      aria-hidden="true"
      className={cn("relative aspect-[4/5] h-full w-full select-none", use3D && hover && "cursor-pointer")}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onClick={onClick}
    >
      <ConstellationSvg
        clusters={clusters}
        activeIndex={activeIndex}
        onSelect={onSelect}
        interactive={!use3D}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700 ease-out-expo",
          use3D ? "pointer-events-none opacity-0" : "opacity-100",
        )}
      />
      {use3D ? (
        <ConstellationView
          className="absolute inset-0 size-full"
          clusters={clusters}
          activeIndex={activeIndex}
          hoverRef={hoverRef}
          projRef={projRef}
        />
      ) : null}
      {use3D && hover ? (
        <span
          className="label-mono pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap pt-5 text-[0.6rem] text-foreground"
          style={{ left: `${hover.left}%`, top: `${hover.top}%` }}
        >
          {clusters[hover.index]?.label}
        </span>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Static 2D constellation                                                   */
/* ------------------------------------------------------------------------ */

const SVG_SIZE = 400;
/** Fixed viewing angle for the 2D projection (matches the 3D rest pose closely). */
const VIEW_YAW = 0.5;
const VIEW_TILT = 0.2;

interface FlatStar {
  x: number;
  y: number;
}

function flatten(clusters: readonly SkillCluster[]) {
  const data = buildConstellation(clusters);
  const scale = (SVG_SIZE * 0.44) / CONSTELLATION_RADIUS;
  const cy = Math.cos(VIEW_YAW);
  const sy = Math.sin(VIEW_YAW);
  const cx = Math.cos(VIEW_TILT);
  const sx = Math.sin(VIEW_TILT);
  const project = (x: number, y: number, z: number): FlatStar => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    return { x: SVG_SIZE / 2 + x1 * scale, y: SVG_SIZE / 2 - y2 * scale };
  };

  const systems = clusters.map((cluster, c) => {
    const core: [number, number, number] = [data.cores[c * 3], data.cores[c * 3 + 1], data.cores[c * 3 + 2]];
    const axis: [number, number, number] = [data.orbits[c][0], data.orbits[c][1], data.orbits[c][2]];
    const satellites = data.satellites[c].map((s) => {
      const o = rotateAround(s.offset, axis, s.phase);
      return { ...project(core[0] + o[0], core[1] + o[1], core[2] + o[2]), level: s.level };
    });
    return { id: cluster.id, label: cluster.label, core: project(...core), satellites };
  });
  const links = data.links.map(([a, b]) => [systems[a].core, systems[b].core] as const);
  const dust: (FlatStar & { level: number })[] = [];
  for (let i = 0; i < data.dust.length / 4; i += 2) {
    const p = project(data.dust[i * 4], data.dust[i * 4 + 1], data.dust[i * 4 + 2]);
    if (p.x > 4 && p.x < SVG_SIZE - 4 && p.y > 4 && p.y < SVG_SIZE - 4) dust.push({ ...p, level: data.dust[i * 4 + 3] });
  }
  return { systems, links, dust };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function ConstellationSvg({
  clusters,
  activeIndex,
  onSelect,
  interactive,
  className,
}: {
  clusters: readonly SkillCluster[];
  activeIndex: number;
  onSelect: (id: string) => void;
  interactive: boolean;
  className?: string;
}) {
  const flat = useMemo(() => flatten(clusters), [clusters]);
  const [hovered, setHovered] = useState(-1);

  return (
    <svg
      viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
      className={cn("text-foreground", className)}
    >
      <defs>
        <radialGradient id="skill-constellation-halo">
          <stop offset="0" style={{ stopColor: "var(--signal)", stopOpacity: 0.45 }} />
          <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      <g fill="currentColor">
        {flat.dust.map((d, i) => (
          <circle key={i} cx={r1(d.x)} cy={r1(d.y)} r={0.8} opacity={0.12 * d.level} />
        ))}
      </g>

      <g stroke="currentColor" strokeWidth={0.6} opacity={0.14}>
        {flat.links.map(([a, b], i) => (
          <line key={i} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} />
        ))}
      </g>

      {flat.systems.map((system, i) => {
        const active = i === activeIndex;
        const hot = active || i === hovered;
        const dimmed = activeIndex >= 0 && !hot;
        return (
          <g
            key={system.id}
            className={cn("transition-opacity duration-500", interactive && "cursor-pointer")}
            opacity={dimmed ? 0.5 : 1}
            onClick={interactive ? () => onSelect(system.id) : undefined}
            onPointerEnter={interactive ? () => setHovered(i) : undefined}
            onPointerLeave={interactive ? () => setHovered(-1) : undefined}
          >
            {/* Generous invisible hit area for the mouse. */}
            {interactive ? <circle cx={r1(system.core.x)} cy={r1(system.core.y)} r={30} fill="transparent" /> : null}
            <g
              strokeWidth={0.7}
              className={hot ? "stroke-signal" : "stroke-current"}
              opacity={hot ? 0.6 : 0.22}
            >
              {system.satellites.map((s, j) => (
                <line key={j} x1={r1(system.core.x)} y1={r1(system.core.y)} x2={r1(s.x)} y2={r1(s.y)} />
              ))}
            </g>
            <g className={hot ? "fill-signal" : "fill-current"}>
              {system.satellites.map((s, j) => (
                <circle key={j} cx={r1(s.x)} cy={r1(s.y)} r={r1(1.2 + 1.3 * s.level)} opacity={0.45 + 0.5 * s.level} />
              ))}
            </g>
            <circle
              cx={r1(system.core.x)}
              cy={r1(system.core.y)}
              r={active ? 22 : 15}
              fill="url(#skill-constellation-halo)"
              opacity={hot ? 1 : 0.55}
            />
            <circle
              cx={r1(system.core.x)}
              cy={r1(system.core.y)}
              r={active ? 4.6 : 3.6}
              className={hot ? "fill-signal" : "fill-current"}
            />
            {hot ? (
              <text
                x={r1(system.core.x)}
                y={r1(system.core.y + 30)}
                textAnchor="middle"
                className="fill-current font-mono uppercase"
                style={{ fontSize: 9, letterSpacing: "0.16em" }}
              >
                {system.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

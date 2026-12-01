"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { ArchEdge, Architecture } from "@/content";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import {
  FONT,
  LANE_FONT,
  NODE_PAD_X,
  layoutArchitecture,
  type EdgeKind,
  type EdgeRoute,
  type Lane,
  type NodeBox,
} from "./architecture-layout";

/** Group tint: how much of the project accent each group mixes into the muted ink. */
const GROUP_MIX = [100, 58, 30, 80, 14, 44, 68, 22];
const groupColor = (i: number) =>
  `color-mix(in oklab, var(--arch-accent) ${GROUP_MIX[i % GROUP_MIX.length]}%, var(--muted-foreground))`;

const KIND_LABEL: Record<EdgeKind, string> = {
  data: "Request / data",
  stream: "Real-time stream",
  control: "Control / orchestration",
};

const KIND_ORDER: EdgeKind[] = ["data", "stream", "control"];

/** Seconds for one packet to travel a stream edge. */
const PACKET_DUR = 2.6;

export interface ArchitectureDiagramProps {
  architecture: Architecture;
  accent: string;
  /**
   * Nodes to light up (e.g. the step being narrated in a scrollytelling sequence). Edges between
   * them are highlighted and everything else dims. Hover / focus still take precedence.
   */
  activeNodes?: string[];
  /**
   * `full` (default): toolbar with legend and a "View as list" toggle, focusable nodes and the
   * text alternative. `figure`: decorative companion drawing (aria-hidden, no toolbar, no tab
   * stops) for places where the surrounding text already carries the meaning.
   */
  presentation?: "full" | "figure";
  className?: string;
}

/**
 * Architecture diagram drawn from content data.
 *
 * - Group lanes are tinted regions; nodes are glass / brushed-metal plates with a status LED.
 * - Edges draw in when the figure scrolls into view. `stream` edges carry glowing data packets
 *   (SMIL `animateMotion`, paused while off screen); highlighted edges carry one packet too.
 * - Hovering or focusing a node (Tab) highlights its connections and dims the rest.
 * - A full text alternative (every node with its connections, every edge) is always in the DOM:
 *   visually hidden in diagram view, shown in "List" view. Nodes reference their entry via
 *   `aria-describedby`.
 * - Below `md` the drawing keeps a readable minimum width inside a horizontally scrollable frame.
 * - Reduced motion: everything renders in its final state, no packets.
 */
export function ArchitectureDiagram({
  architecture,
  accent,
  activeNodes,
  presentation = "full",
  className,
}: ArchitectureDiagramProps) {
  const layout = useMemo(() => layoutArchitecture(architecture), [architecture]);
  const reduce = useReducedMotion() ?? false;
  const frameRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(frameRef, { once: true, amount: 0.2 });
  const visible = useInView(frameRef, { amount: 0 });
  const drawn = reduce || inView;
  const full = presentation === "full";

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const activeId = hoverId ?? focusId;
  const [view, setView] = useState<"diagram" | "list">("diagram");
  const uid = useId().replace(/:/g, "");

  // Packets are SMIL animations: pause them while the drawing is off screen.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof svg.pauseAnimations !== "function") return;
    if (visible) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [visible]);

  const nodeLabel = (id: string) => layout.byId.get(id)?.node.label ?? id;
  const groupLabel = (id: string) => architecture.groups.find((g) => g.id === id)?.label ?? id;

  const activeKey = activeNodes?.join("|") ?? "";
  const lit = useMemo(() => {
    if (activeId) {
      const nodes = new Set<string>([activeId]);
      const edges = new Set<string>();
      for (const e of layout.edges) {
        if (e.edge.from === activeId || e.edge.to === activeId) {
          edges.add(e.key);
          nodes.add(e.edge.from);
          nodes.add(e.edge.to);
        }
      }
      return { nodes, edges, focus: new Set([activeId]) };
    }
    const ids = activeKey ? activeKey.split("|").filter((id) => layout.byId.has(id)) : [];
    if (ids.length === 0) return null;
    const nodes = new Set(ids);
    let edges = layout.edges.filter((e) => nodes.has(e.edge.from) && nodes.has(e.edge.to));
    if (edges.length === 0) edges = layout.edges.filter((e) => nodes.has(e.edge.from) || nodes.has(e.edge.to));
    return { nodes, edges: new Set(edges.map((e) => e.key)), focus: nodes };
  }, [activeId, activeKey, layout]);

  const kindsPresent = KIND_ORDER.filter((k) => layout.edges.some((e) => e.kind === k));
  const connId = (nodeId: string) => `${uid}-conn-${nodeId}`;
  const altId = `${uid}-alt`;
  const glowId = `${uid}-glow`;
  const plateId = (gi: number) => `${uid}-plate-${gi}`;

  const style = { "--project-accent": accent } as CSSProperties;

  return (
    <div
      style={style}
      aria-hidden={full ? undefined : true}
      className={cn(
        "[--arch-accent:color-mix(in_oklab,var(--project-accent)_58%,var(--foreground))] dark:[--arch-accent:var(--project-accent)]",
        className,
      )}
    >
      {/* Toolbar: legend + view toggle */}
      {full ? (
        <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <ul aria-label="Legend" className="flex flex-wrap gap-x-2 gap-y-2">
            {architecture.groups.map((g, i) => (
              <li
                key={g.id}
                className="label-mono flex items-center gap-2 rounded-full border border-hairline bg-background/40 px-2.5 py-1 text-[0.6rem]"
              >
                <span aria-hidden className="size-2 rounded-[3px]" style={{ background: groupColor(i) }} />
                {g.label}
              </li>
            ))}
            {kindsPresent.map((k) => (
              <li key={k} className="label-mono flex items-center gap-2 px-2 py-1 text-[0.6rem]">
                <EdgeSwatch kind={k} />
                {KIND_LABEL[k]}
              </li>
            ))}
          </ul>
          <div role="group" aria-label="Architecture view" className="flex shrink-0 gap-1 rounded-full border border-hairline bg-background/40 p-1">
            {(["diagram", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn(
                  "h-8 rounded-full px-3.5 font-mono text-[0.66rem] uppercase tracking-[0.14em] transition-colors",
                  view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v === "diagram" ? "Diagram" : "View as list"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Drawing */}
      <div
        ref={frameRef}
        hidden={view !== "diagram"}
        className={cn("relative", full && "-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0")}
      >
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border border-hairline",
            full && "min-w-[880px] md:min-w-0",
          )}
          style={{
            background:
              "radial-gradient(70% 90% at 50% 0%, color-mix(in oklab, var(--arch-accent) 9%, transparent), transparent 70%), linear-gradient(180deg, color-mix(in oklab, var(--surface-2) 70%, transparent), color-mix(in oklab, var(--background) 80%, transparent))",
          }}
        >
          <div aria-hidden className="hairline-grid pointer-events-none absolute inset-0 opacity-40 [background-size:32px_32px] [mask-image:radial-gradient(120%_90%_at_50%_50%,black,transparent)]" />
          <svg
            ref={svgRef}
            viewBox={layout.viewBox}
            role={full ? "group" : undefined}
            aria-label={full ? "Architecture diagram. Tab through the components to highlight their connections." : undefined}
            aria-describedby={full ? altId : undefined}
            className="relative block h-auto w-full"
          >
            <defs>
              <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3.2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              {architecture.groups.map((g, gi) => (
                <linearGradient key={g.id} id={plateId(gi)} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: `color-mix(in oklab, ${groupColor(gi)} 16%, var(--surface-2))` }} />
                  <stop offset="55%" style={{ stopColor: "color-mix(in oklab, var(--surface) 92%, var(--foreground))" }} />
                  <stop offset="100%" style={{ stopColor: "var(--background)" }} />
                </linearGradient>
              ))}
            </defs>

            {/* Group lanes */}
            <g aria-hidden="true">
              {layout.lanes.map((lane) => (
                <LaneRegion key={lane.groupId} lane={lane} color={groupColor(lane.groupIndex)} drawn={drawn} reduce={reduce} />
              ))}
            </g>

            {/* Edges */}
            <g aria-hidden="true">
              {layout.edges.map((e, i) => {
                const highlighted = lit?.edges.has(e.key) ?? false;
                const dimmed = lit !== null && !highlighted;
                return (
                  <DiagramEdge
                    key={e.key}
                    route={e}
                    index={i}
                    highlighted={highlighted}
                    dimmed={dimmed}
                    drawn={drawn}
                    reduce={reduce}
                    glowId={glowId}
                  />
                );
              })}
            </g>

            {/* Nodes */}
            <g>
              {layout.nodes.map((box) => (
                <DiagramNode
                  key={box.node.id}
                  box={box}
                  color={groupColor(box.groupIndex)}
                  plate={`url(#${plateId(box.groupIndex)})`}
                  glowId={glowId}
                  interactive={full}
                  ariaLabel={`${box.node.label}${box.node.sub ? `, ${box.node.sub}` : ""}. Group: ${groupLabel(box.node.group)}.`}
                  describedBy={connId(box.node.id)}
                  active={lit?.focus.has(box.node.id) ?? false}
                  focused={focusId === box.node.id}
                  dimmed={lit !== null && !lit.nodes.has(box.node.id)}
                  related={lit !== null && lit.nodes.has(box.node.id) && !lit.focus.has(box.node.id)}
                  drawn={drawn}
                  reduce={reduce}
                  onEnter={() => setHoverId(box.node.id)}
                  onLeave={() => setHoverId((h) => (h === box.node.id ? null : h))}
                  onFocus={() => setFocusId(box.node.id)}
                  onBlur={() => setFocusId((f) => (f === box.node.id ? null : f))}
                />
              ))}
            </g>
          </svg>
        </div>
        {full ? (
          <p aria-hidden className="label-mono mt-3 text-[0.62rem] md:hidden">
            Swipe to explore →
          </p>
        ) : null}
      </div>

      {/* Text alternative: always present for assistive tech; visible in list view. */}
      {full ? (
        <div
          id={altId}
          className={cn(view === "list" ? "rounded-2xl border border-hairline bg-surface/40 p-5 md:p-8" : "sr-only")}
        >
          <p className="text-sm text-muted-foreground">
            Text description: {layout.nodes.length} components in {architecture.groups.length} groups, connected by{" "}
            {layout.edges.length} links.
          </p>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <p className="label-mono">Components</p>
              <ul className="mt-3 space-y-5">
                {architecture.groups.map((g, gi) => {
                  const members = layout.nodes.filter((n) => n.node.group === g.id);
                  if (members.length === 0) return null;
                  return (
                    <li key={g.id}>
                      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <span aria-hidden className="size-2 rounded-[3px]" style={{ background: groupColor(gi) }} />
                        {g.label}
                      </p>
                      <ul className="mt-2 space-y-2 border-l border-hairline pl-4">
                        {members.map((n) => (
                          <li key={n.node.id} className="text-sm leading-relaxed text-ink-soft">
                            <span className="font-medium text-foreground">{n.node.label}</span>
                            {n.node.sub ? <span className="text-muted-foreground"> — {n.node.sub}</span> : null}
                            <span id={connId(n.node.id)} className="block text-[0.8rem] text-muted-foreground">
                              {connectionSentence(n.node.id, architecture.edges, nodeLabel)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <p className="label-mono">Connections</p>
              <ol className="mt-3 space-y-2">
                {layout.edges.map((e) => (
                  <li key={e.key} className="text-sm leading-relaxed text-ink-soft">
                    <span className="text-foreground">{nodeLabel(e.edge.from)}</span>
                    <span aria-hidden> → </span>
                    <span className="sr-only"> to </span>
                    <span className="text-foreground">{nodeLabel(e.edge.to)}</span>
                    {e.edge.label ? <span>: {e.edge.label}</span> : null}
                    <span className="text-muted-foreground"> ({KIND_LABEL[e.kind].toLowerCase()})</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function connectionSentence(id: string, edges: ArchEdge[], label: (id: string) => string): string {
  const out = edges.filter((e) => e.from === id).map((e) => `${label(e.to)}${e.label ? ` (${e.label})` : ""}`);
  const inc = edges.filter((e) => e.to === id).map((e) => `${label(e.from)}${e.label ? ` (${e.label})` : ""}`);
  const parts: string[] = [];
  if (out.length) parts.push(`Sends to ${out.join("; ")}.`);
  if (inc.length) parts.push(`Receives from ${inc.join("; ")}.`);
  return parts.length ? parts.join(" ") : "No connections.";
}

function LaneRegion({ lane, color, drawn, reduce }: { lane: Lane; color: string; drawn: boolean; reduce: boolean }) {
  const maxChars = Math.max(4, Math.floor((lane.w - 20) / (LANE_FONT * 0.75)));
  const text = lane.label.length > maxChars ? `${lane.label.slice(0, maxChars - 1).trimEnd()}…` : lane.label;
  return (
    <motion.g
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: drawn ? 1 : 0 }}
      transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
    >
      <rect
        x={lane.x}
        y={lane.y}
        width={lane.w}
        height={lane.h}
        rx={16}
        fill={`color-mix(in oklab, ${color} 7%, transparent)`}
        stroke={color}
        strokeOpacity={0.28}
        strokeDasharray="2 5"
      />
      <text
        x={lane.x + 12}
        y={lane.y + 18}
        fontSize={LANE_FONT}
        letterSpacing={1.6}
        className="font-mono uppercase"
        fill={color}
        fillOpacity={0.9}
      >
        {text}
      </text>
    </motion.g>
  );
}

function DiagramEdge({
  route: e,
  index,
  highlighted,
  dimmed,
  drawn,
  reduce,
  glowId,
}: {
  route: EdgeRoute;
  index: number;
  highlighted: boolean;
  dimmed: boolean;
  drawn: boolean;
  reduce: boolean;
  glowId: string;
}) {
  const delay = 0.15 + index * 0.07;
  const stroke = highlighted ? "var(--arch-accent)" : "var(--muted-foreground)";
  const packets = !reduce && drawn ? (e.kind === "stream" ? 3 : highlighted ? 1 : 0) : 0;
  return (
    <g data-edge={e.key} className="transition-opacity duration-300" style={{ opacity: dimmed ? 0.14 : 1 }}>
      <EdgePath
        d={e.d}
        kind={e.kind}
        stroke={stroke}
        strokeOpacity={highlighted ? 1 : 0.55}
        strokeWidth={highlighted ? 1.8 : 1.25}
        drawn={drawn}
        reduce={reduce}
        delay={delay}
      />
      {e.kind === "stream" && drawn ? (
        <motion.path
          d={e.d}
          fill="none"
          stroke="var(--arch-accent)"
          strokeWidth={highlighted ? 2.2 : 1.6}
          strokeLinecap="round"
          strokeDasharray="2 10"
          className={reduce ? undefined : "animate-dash"}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ duration: 0.6, delay: reduce ? 0 : delay + 0.8 }}
        />
      ) : null}
      {/* Data packets: negative begin offsets spread them along the edge from the first frame. */}
      {Array.from({ length: packets }, (_, k) => (
        <circle key={k} r={e.kind === "stream" ? 3.2 : 2.6} fill="var(--arch-accent)" filter={`url(#${glowId})`}>
          <animateMotion
            dur={`${e.kind === "stream" ? PACKET_DUR : PACKET_DUR * 1.3}s`}
            begin={`-${((k / Math.max(1, packets)) * PACKET_DUR + (index % 3) * 0.37).toFixed(2)}s`}
            repeatCount="indefinite"
            path={e.d}
            calcMode="spline"
            keyPoints="0;1"
            keyTimes="0;1"
            keySplines="0.45 0 0.55 1"
          />
        </circle>
      ))}
      <motion.polygon
        points={e.arrow}
        fill={highlighted ? "var(--arch-accent)" : "var(--muted-foreground)"}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: drawn ? (highlighted ? 1 : 0.8) : 0 }}
        transition={{ duration: 0.35, delay: reduce ? 0 : delay + 0.7 }}
      />
      {e.label ? (
        <motion.g
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: drawn ? 1 : 0 }}
          transition={{ duration: 0.4, delay: reduce ? 0 : delay + 0.75 }}
        >
          {e.label.leader ? (
            <line
              {...e.label.leader}
              stroke={highlighted ? "var(--arch-accent)" : "var(--muted-foreground)"}
              strokeOpacity={0.5}
              strokeWidth={1}
              strokeDasharray="1.5 2.5"
            />
          ) : null}
          <rect
            x={e.label.x}
            y={e.label.y}
            width={e.label.w}
            height={e.label.h}
            rx={9}
            fill="var(--background)"
            fillOpacity={0.94}
            stroke={highlighted ? "var(--arch-accent)" : "var(--hairline)"}
            strokeOpacity={highlighted ? 0.7 : 1}
          />
          <text
            x={e.label.tx}
            y={e.label.ty}
            textAnchor="middle"
            fontSize={FONT.edge}
            className="font-mono"
            fill={highlighted ? "var(--foreground)" : "var(--muted-foreground)"}
          >
            {e.label.text}
          </text>
        </motion.g>
      ) : null}
    </g>
  );
}

function EdgePath({
  d,
  kind,
  stroke,
  strokeOpacity,
  strokeWidth,
  drawn,
  reduce,
  delay,
}: {
  d: string;
  kind: EdgeKind;
  stroke: string;
  strokeOpacity: number;
  strokeWidth: number;
  drawn: boolean;
  reduce: boolean;
  delay: number;
}) {
  const common = {
    d,
    fill: "none",
    stroke,
    strokeOpacity,
    strokeWidth,
    strokeLinecap: "round" as const,
    style: { transition: "stroke 300ms, stroke-width 300ms, stroke-opacity 300ms" },
  };
  // Control edges are dashed, which conflicts with pathLength drawing: fade them in instead.
  if (kind === "control") {
    return (
      <motion.path
        {...common}
        strokeDasharray="4 5"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: drawn ? 1 : 0 }}
        transition={{ duration: 0.6, delay: reduce ? 0 : delay + 0.2 }}
      />
    );
  }
  if (reduce) return <path {...common} />;
  return (
    <motion.path
      {...common}
      strokeOpacity={kind === "stream" ? strokeOpacity * 0.45 : strokeOpacity}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={drawn ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
      transition={{ duration: 0.9, delay, ease: EASE_OUT_EXPO }}
    />
  );
}

function EdgeSwatch({ kind }: { kind: EdgeKind }) {
  return (
    <svg aria-hidden width="22" height="8" viewBox="0 0 22 8" className="overflow-visible">
      {kind === "stream" ? (
        <>
          <line x1="1" y1="4" x2="21" y2="4" stroke="var(--muted-foreground)" strokeOpacity="0.4" strokeWidth="1.25" />
          <circle cx="15" cy="4" r="2.4" fill="var(--arch-accent)" />
        </>
      ) : (
        <line
          x1="1"
          y1="4"
          x2="21"
          y2="4"
          stroke="var(--muted-foreground)"
          strokeWidth="1.25"
          strokeDasharray={kind === "control" ? "4 3" : undefined}
        />
      )}
    </svg>
  );
}

function DiagramNode({
  box,
  color,
  plate,
  glowId,
  interactive,
  ariaLabel,
  describedBy,
  active,
  focused,
  dimmed,
  related,
  drawn,
  reduce,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
}: {
  box: NodeBox;
  color: string;
  plate: string;
  glowId: string;
  interactive: boolean;
  ariaLabel: string;
  describedBy: string;
  active: boolean;
  focused: boolean;
  dimmed: boolean;
  related: boolean;
  drawn: boolean;
  reduce: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const tx = box.x + NODE_PAD_X;
  const emphasis = active || related;
  return (
    <motion.g
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "img" : undefined}
      aria-label={interactive ? ariaLabel : undefined}
      aria-describedby={interactive ? describedBy : undefined}
      data-node={box.node.id}
      data-active={active || undefined}
      className="cursor-default outline-none"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      // Entrance: nodes appear left → right, following the reading direction of the grid.
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: drawn ? 1 : 0 }}
      transition={{ duration: 0.6, delay: reduce ? 0 : 0.05 + (box.node.x / 100) * 0.6, ease: EASE_OUT_EXPO }}
    >
      <g className="transition-opacity duration-300" style={{ opacity: dimmed ? 0.3 : 1 }}>
        {focused ? (
          <rect
            x={box.x - 5}
            y={box.y - 5}
            width={box.w + 10}
            height={box.h + 10}
            rx={15}
            fill="none"
            stroke="var(--ring)"
            strokeWidth={2}
          />
        ) : null}
        {/* Halo behind an active plate. */}
        {active ? (
          <rect
            x={box.x - 2}
            y={box.y - 2}
            width={box.w + 4}
            height={box.h + 4}
            rx={12}
            fill="none"
            stroke="var(--arch-accent)"
            strokeOpacity={0.55}
            strokeWidth={3}
            filter={`url(#${glowId})`}
          />
        ) : null}
        {/* Plate: tinted glass over brushed metal. */}
        <rect
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          rx={10}
          fill={plate}
          stroke={active ? "var(--arch-accent)" : color}
          strokeOpacity={active ? 1 : emphasis ? 0.85 : 0.45}
          strokeWidth={active ? 1.6 : 1}
          style={{ transition: "stroke 300ms, stroke-opacity 300ms" }}
        />
        {emphasis ? (
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={10} fill="var(--arch-accent)" fillOpacity={active ? 0.1 : 0.05} />
        ) : null}
        {/* Specular top edge. */}
        <line
          x1={box.x + 10}
          x2={box.x + box.w - 10}
          y1={box.y + 0.75}
          y2={box.y + 0.75}
          stroke="var(--foreground)"
          strokeOpacity={0.22}
          strokeWidth={1}
        />
        {/* Group marker bar on the left edge. */}
        <rect x={box.x} y={box.y + 12} width={2.5} height={Math.min(22, box.h - 24)} rx={1.25} fill={color} />
        {/* Status LED. */}
        <circle
          cx={box.x + box.w - 9}
          cy={box.y + 8}
          r={2.4}
          fill={active ? "var(--arch-accent)" : color}
          fillOpacity={active ? 1 : 0.7}
          filter={active ? `url(#${glowId})` : undefined}
        />
        <text fontSize={FONT.label} className="font-sans" fill="var(--foreground)">
          {box.labelLines.map((line, i) => (
            <tspan key={i} x={tx} y={box.labelBaselines[i]} fontWeight={500}>
              {line}
            </tspan>
          ))}
        </text>
        {box.subLines.length ? (
          <text fontSize={FONT.sub} className="font-mono" fill="var(--muted-foreground)">
            {box.subLines.map((line, i) => (
              <tspan key={i} x={tx} y={box.subBaselines[i]}>
                {line}
              </tspan>
            ))}
          </text>
        ) : null}
      </g>
      {interactive ? <title>{ariaLabel}</title> : null}
    </motion.g>
  );
}

import type { ArchEdge, ArchNode, Architecture } from "@/content";

/**
 * Pure layout for `ArchitectureDiagram`: turns the 0–100 content grid into SVG geometry.
 *
 * - Node width adapts to the tightest horizontal spacing in the diagram so neighbours never
 *   overlap; labels and subtitles wrap (max two lines each) instead of overflowing.
 * - Edges are quadratic curves clipped to node borders. Each edge tries a sequence of bends and
 *   keeps the first one whose curve does not pass through another node. Edges that form a
 *   bidirectional pair (A → B and B → A) always bend, and because the bend is measured relative
 *   to the edge's own direction the two halves of the pair fall on opposite sides.
 * - Edge labels are placed along the curve at the first position that collides with neither a
 *   node nor an already placed label.
 *
 * Kept free of React so it can be unit-tested and memoised.
 */

export const VIEW_W = 1200;
const PAD_X = 70;
const PAD_Y = 40;
/** SVG units per grid unit on each axis. */
const SX = (VIEW_W - PAD_X * 2) / 100;
const SY = 6;

export const FONT = { label: 16, sub: 12, edge: 11 } as const;
/** Estimated average advance per character (Geist sans ≈ 0.52em, Geist Mono = 0.6em). */
const CHAR_W = { label: FONT.label * 0.52, sub: FONT.sub * 0.6, edge: FONT.edge * 0.6 };
export const NODE_PAD_X = 13;
const LABEL_LINE = 20;
const SUB_LINE = 15;
const NODE_MIN_W = 120;
const NODE_MAX_W = 200;
const EST_NODE_H = 84;

export type EdgeKind = NonNullable<ArchEdge["kind"]>;

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NodeBox extends Rect {
  node: ArchNode;
  cx: number;
  cy: number;
  groupIndex: number;
  labelLines: string[];
  subLines: string[];
  /** Baselines (absolute y) for each label line, then each sub line. */
  labelBaselines: number[];
  subBaselines: number[];
}

export interface EdgeRoute {
  key: string;
  edge: ArchEdge;
  kind: EdgeKind;
  /** SVG path data. */
  d: string;
  /** Arrowhead polygon points. */
  arrow: string;
  /** True when the reverse edge also exists. */
  bidirectional: boolean;
  label?: Rect & {
    text: string;
    tx: number;
    ty: number;
    /** Present when the label had to move away from its curve to stay clear of nodes. */
    leader?: { x1: number; y1: number; x2: number; y2: number };
  };
}

/** A tinted region behind the members of one group, with its label in the top padding. */
export interface Lane extends Rect {
  groupId: string;
  groupIndex: number;
  label: string;
}

export interface DiagramLayout {
  viewBox: string;
  width: number;
  height: number;
  nodes: NodeBox[];
  edges: EdgeRoute[];
  /** Group regions. Groups whose region would swallow another group's node are left out. */
  lanes: Lane[];
  byId: Map<string, NodeBox>;
}

/** Lane titles: 10px mono, uppercase, tracked (≈ 0.75em advance). */
export const LANE_FONT = 10;
export const laneLabelWidth = (label: string) => Math.ceil(label.length * LANE_FONT * 0.75) + 8;

const LANE_PAD_X = 14;
const LANE_PAD_TOP = 30;
const LANE_PAD_BOTTOM = 14;

function laneRects(arch: Architecture, nodes: NodeBox[]): Lane[] {
  const lanes: Lane[] = [];
  arch.groups.forEach((g, groupIndex) => {
    const members = nodes.filter((n) => n.node.group === g.id);
    if (members.length === 0) return;
    const x = Math.min(...members.map((n) => n.x)) - LANE_PAD_X;
    const y = Math.min(...members.map((n) => n.y)) - LANE_PAD_TOP;
    const r = Math.max(...members.map((n) => n.x + n.w)) + LANE_PAD_X;
    const b = Math.max(...members.map((n) => n.y + n.h)) + LANE_PAD_BOTTOM;
    const rect = { x, y, w: r - x, h: b - y };
    // A region that covers a node of another group would mislead; skip it.
    const swallows = nodes.some((n) => n.node.group !== g.id && inside({ x: n.cx, y: n.cy }, rect, 0));
    if (!swallows) lanes.push({ ...rect, groupId: g.id, groupIndex, label: g.label });
  });
  return lanes;
}

/** Greedy word wrap by estimated character width, capped at `maxLines` (ellipsis on overflow). */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  // Tokens remember whether they were preceded by a space, so over-long words such as
  // "/api/ai-recommendations" can break after "/", "-", "_" or "." without inventing spaces.
  const tokens: { text: string; space: boolean }[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (word.length <= maxChars) {
      tokens.push({ text: word, space: true });
      continue;
    }
    const parts = word.match(/[^/\-_.]+[/\-_.]*|[/\-_.]+/g) ?? [word];
    parts.forEach((part, i) => tokens.push({ text: part, space: i === 0 }));
  }
  const lines: string[] = [];
  let current = "";
  for (const token of tokens) {
    const candidate = current ? `${current}${token.space ? " " : ""}${token.text}` : token.text;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = token.text;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines.map((l) => clip(l, maxChars));
  const kept = lines.slice(0, maxLines);
  // Merge the overflow into the last kept line; it is then longer than maxChars and gets an ellipsis.
  kept[maxLines - 1] = `${kept[maxLines - 1]} ${lines.slice(maxLines).join(" ")}`;
  return kept.map((l) => clip(l, maxChars));
}

function clip(line: string, maxChars: number): string {
  if (line.length <= maxChars) return line;
  return `${line.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

const toX = (x: number) => PAD_X + x * SX;
const toY = (y: number) => PAD_Y + y * SY;

/** Node width that keeps horizontally adjacent nodes (on overlapping rows) apart. */
function nodeWidth(nodes: ArchNode[]): number {
  let w = NODE_MAX_W;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dy = Math.abs(toY(nodes[i].y) - toY(nodes[j].y));
      if (dy >= EST_NODE_H + 12) continue;
      const dx = Math.abs(toX(nodes[i].x) - toX(nodes[j].x));
      w = Math.min(w, dx - 18);
    }
  }
  return Math.max(NODE_MIN_W, Math.floor(w));
}

function boxNodes(arch: Architecture): NodeBox[] {
  const w = nodeWidth(arch.nodes);
  const inner = w - NODE_PAD_X * 2;
  const labelChars = Math.max(6, Math.floor(inner / CHAR_W.label));
  const subChars = Math.max(6, Math.floor(inner / CHAR_W.sub));
  const groupIndex = new Map(arch.groups.map((g, i) => [g.id, i]));

  return arch.nodes.map((node) => {
    const labelLines = wrapText(node.label, labelChars, 2);
    const subLines = node.sub ? wrapText(node.sub, subChars, 3) : [];
    // Vertical rhythm (relative to the box top).
    const firstLabel = 27;
    const labelRel = labelLines.map((_, i) => firstLabel + i * LABEL_LINE);
    const lastLabel = labelRel[labelRel.length - 1];
    const subRel = subLines.map((_, i) => lastLabel + 19 + i * SUB_LINE);
    const lastBaseline = subRel.length ? subRel[subRel.length - 1] : lastLabel;
    const h = Math.round(lastBaseline + (subRel.length ? 14 : 16));
    const cx = toX(node.x);
    const cy = toY(node.y);
    const top = cy - h / 2;
    return {
      node,
      cx,
      cy,
      w,
      h,
      x: cx - w / 2,
      y: top,
      groupIndex: groupIndex.get(node.group) ?? 0,
      labelLines,
      subLines,
      labelBaselines: labelRel.map((b) => top + b),
      subBaselines: subRel.map((b) => top + b),
    };
  });
}

/** Point where a ray from the rect centre in direction (dx, dy) leaves the (inflated) rect. */
function exitPoint(box: NodeBox, dx: number, dy: number, inflate: number): Point {
  const hw = box.w / 2 + inflate;
  const hh = box.h / 2 + inflate;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tx = ux === 0 ? Infinity : hw / Math.abs(ux);
  const ty = uy === 0 ? Infinity : hh / Math.abs(uy);
  const t = Math.min(tx, ty);
  return { x: box.cx + ux * t, y: box.cy + uy * t };
}

function quad(p0: Point, c: Point, p2: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * c.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * c.y + t * t * p2.y,
  };
}

function inside(p: Point, r: Rect, inflate: number): boolean {
  return p.x > r.x - inflate && p.x < r.x + r.w + inflate && p.y > r.y - inflate && p.y < r.y + r.h + inflate;
}

/** Overlap area of two rects, with `b` inflated by `gap` on every side (0 when apart). */
function overlapArea(a: Rect, b: Rect, gap: number): number {
  const w = Math.min(a.x + a.w, b.x + b.w + gap) - Math.max(a.x, b.x - gap);
  const h = Math.min(a.y + a.h, b.y + b.h + gap) - Math.max(a.y, b.y - gap);
  return w > 0 && h > 0 ? w * h : 0;
}

interface Curve {
  p0: Point;
  c: Point;
  p2: Point;
}

function curveFor(a: NodeBox, b: NodeBox, bend: number): Curve {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const len = Math.hypot(dx, dy) || 1;
  // Left-hand normal of the edge direction. Reversed edges get the opposite normal.
  const nx = -dy / len;
  const ny = dx / len;
  // For a quadratic curve the midpoint sits halfway to the control point, so double the bend.
  const c = { x: (a.cx + b.cx) / 2 + nx * bend * 2, y: (a.cy + b.cy) / 2 + ny * bend * 2 };
  const p0 = exitPoint(a, c.x - a.cx, c.y - a.cy, 3);
  const p2 = exitPoint(b, c.x - b.cx, c.y - b.cy, 5);
  return { p0, c, p2 };
}

function collisions(curve: Curve, nodes: NodeBox[], skip: Set<string>): number {
  let hits = 0;
  for (const n of nodes) {
    if (skip.has(n.node.id)) continue;
    for (let t = 0.06; t <= 0.94; t += 0.04) {
      if (inside(quad(curve.p0, curve.c, curve.p2, t), n, 10)) {
        hits++;
        break;
      }
    }
  }
  return hits;
}

const PAIR_BENDS = [30, 64, 100, 140];
const SINGLE_BENDS = [0, 34, -34, 68, -68, 104, -104, 144, -144];

const fmt = (n: number) => Math.round(n * 10) / 10;

export function layoutArchitecture(arch: Architecture): DiagramLayout {
  const nodes = boxNodes(arch);
  const byId = new Map(nodes.map((n) => [n.node.id, n]));
  const pairKeys = new Set(arch.edges.map((e) => `${e.from}->${e.to}`));
  const lanes = laneRects(arch, nodes);
  // Lane titles are obstacles for edge labels, so the two never print over each other.
  const placedLabels: Rect[] = lanes.map((l) => ({ x: l.x + 8, y: l.y + 6, w: laneLabelWidth(l.label), h: 16 }));
  const edges: EdgeRoute[] = [];

  arch.edges.forEach((edge, index) => {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) return; // Invalid edges are caught by the content test; never crash the page.
    const bidirectional = pairKeys.has(`${edge.to}->${edge.from}`);
    const skip = new Set([edge.from, edge.to]);

    let best: Curve | null = null;
    let bestHits = Infinity;
    for (const bend of bidirectional ? PAIR_BENDS : SINGLE_BENDS) {
      const curve = curveFor(a, b, bend);
      const hits = collisions(curve, nodes, skip);
      if (hits < bestHits) {
        best = curve;
        bestHits = hits;
      }
      if (hits === 0) break;
    }
    const { p0, c, p2 } = best ?? curveFor(a, b, 0);

    // Arrowhead aligned with the curve's end tangent.
    const tlen = Math.hypot(p2.x - c.x, p2.y - c.y) || 1;
    const ux = (p2.x - c.x) / tlen;
    const uy = (p2.y - c.y) / tlen;
    const baseX = p2.x - ux * 9;
    const baseY = p2.y - uy * 9;
    const arrow = [
      `${fmt(p2.x)},${fmt(p2.y)}`,
      `${fmt(baseX - uy * 4.5)},${fmt(baseY + ux * 4.5)}`,
      `${fmt(baseX + uy * 4.5)},${fmt(baseY - ux * 4.5)}`,
    ].join(" ");

    let label: EdgeRoute["label"];
    if (edge.label) {
      const w = edge.label.length * CHAR_W.edge + 12;
      const h = 18;
      const candidates: (Rect & { anchor: Point })[] = [];
      // Near the curve first; then progressively further above / below, which is what short
      // edges between close neighbours need (their gap is narrower than the label).
      const offsets = [0, -13, 13, -26, 26, -40, 40, -54, 54, -68, 68, -82, 82];
      for (const dy of offsets) {
        for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
          const p = quad(p0, c, p2, t);
          candidates.push({ x: p.x - w / 2, y: p.y - h / 2 + dy, w, h, anchor: p });
        }
      }
      const cost = (r: Rect) =>
        nodes.reduce((s, n) => s + overlapArea(r, n, 4) * 2, 0) +
        placedLabels.reduce((s, l) => s + overlapArea(r, l, 3), 0);
      let chosen = candidates[0];
      let chosenCost = Infinity;
      for (const r of candidates) {
        const k = cost(r);
        if (k < chosenCost) {
          chosen = r;
          chosenCost = k;
        }
        if (k === 0) break;
      }
      const { anchor, ...rect } = chosen;
      placedLabels.push(rect);
      // A leader line ties a displaced label back to its edge.
      const displaced = Math.abs(rect.y + h / 2 - anchor.y) > 14;
      label = {
        ...rect,
        text: edge.label,
        tx: rect.x + w / 2,
        ty: rect.y + h / 2 + FONT.edge * 0.36,
        leader: displaced
          ? { x1: anchor.x, y1: anchor.y, x2: anchor.x, y2: anchor.y < rect.y ? rect.y : rect.y + h }
          : undefined,
      };
    }

    edges.push({
      key: `${edge.from}->${edge.to}-${index}`,
      edge,
      kind: edge.kind ?? "data",
      d: `M ${fmt(p0.x)} ${fmt(p0.y)} Q ${fmt(c.x)} ${fmt(c.y)} ${fmt(p2.x)} ${fmt(p2.y)}`,
      arrow,
      bidirectional,
      label,
    });
  });

  // Fit the viewBox vertically to the content; keep a fixed width so text scale is consistent.
  let minX = 0;
  let maxX = VIEW_W;
  let minY = Infinity;
  let maxY = -Infinity;
  const grow = (r: Rect) => {
    minX = Math.min(minX, r.x);
    maxX = Math.max(maxX, r.x + r.w);
    minY = Math.min(minY, r.y);
    maxY = Math.max(maxY, r.y + r.h);
  };
  nodes.forEach(grow);
  lanes.forEach(grow);
  placedLabels.forEach(grow);
  for (const e of edges) {
    // Sample the curve so strongly bent edges stay inside the frame.
    const nums = e.d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    if (nums.length === 6) {
      const [x0, y0, cx, cy, x2, y2] = nums;
      for (let t = 0; t <= 1; t += 0.1) {
        const p = quad({ x: x0, y: y0 }, { x: cx, y: cy }, { x: x2, y: y2 }, t);
        grow({ x: p.x, y: p.y, w: 0, h: 0 });
      }
    }
  }
  if (!Number.isFinite(minY)) {
    minY = 0;
    maxY = 100;
  }
  const margin = 18;
  const vx = Math.floor(minX - (minX < 0 ? margin : 0));
  const vy = Math.floor(minY - margin);
  const width = Math.ceil(maxX + (maxX > VIEW_W ? margin : 0)) - vx;
  const height = Math.ceil(maxY + margin) - vy;

  return { viewBox: `${vx} ${vy} ${width} ${height}`, width, height, nodes, edges, lanes, byId };
}

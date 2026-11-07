// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MinHeap } from "@/lib/lab/heap";
import { brush, createGridRouter, DENSE_THRESHOLD, edgeCost, parseVenue } from "@/lib/lab/routing";

describe("MinHeap", () => {
  it("pops ids in ascending key order and grows past its capacity", () => {
    const heap = new MinHeap(2);
    const keys = [5, 3, 9, 1, 7, 3, 0.5, 8];
    keys.forEach((k, i) => heap.push(i, k));
    const out: number[] = [];
    while (heap.size > 0) {
      heap.pop();
      out.push(heap.lastKey);
    }
    expect(out).toEqual([...keys].sort((a, b) => a - b));
    expect(heap.pop()).toBe(-1);
  });
});

describe("edgeCost", () => {
  it("is distance × (1 + λ·risk)", () => {
    expect(edgeCost(1, 0.5, 0)).toBe(1);
    expect(edgeCost(2, 0.5, 4)).toBe(6);
    expect(edgeCost(Math.SQRT2, 1, 1)).toBeCloseTo(2 * Math.SQRT2);
  });
});

describe("grid Dijkstra", () => {
  it("finds the known shortest path around a wall (4-connected)", () => {
    // Wall in column 2 blocks rows 0–3; the only way across is row 4.
    const venue = parseVenue([
      "G.#.E", //
      "..#..",
      "..#..",
      "..#..",
      ".....",
    ]);
    const router = createGridRouter(venue, { diagonal: false });
    const risk = new Float32Array(venue.cols * venue.rows);
    const r = router.solve(risk, 0, venue.gate, venue.exit);
    expect(r.reachable).toBe(true);
    // Down 4, across 4, up 4.
    expect(r.steps).toBe(12);
    expect(r.cost).toBe(12);
    expect(r.distance).toBe(12);
    expect(r.path[0]).toBe(venue.gate);
    expect(r.path[r.path.length - 1]).toBe(venue.exit);
    // Every move is to an orthogonal, open neighbour.
    for (let i = 1; i < r.path.length; i++) {
      const a = r.path[i - 1];
      const b = r.path[i];
      const dc = Math.abs((a % venue.cols) - (b % venue.cols));
      const dr = Math.abs(Math.floor(a / venue.cols) - Math.floor(b / venue.cols));
      expect(dc + dr).toBe(1);
      expect(venue.walls[b]).toBe(0);
    }
  });

  it("uses √2 diagonal steps and never cuts a wall corner", () => {
    const open = parseVenue(["G...", "....", "....", "...E"]);
    const diag = createGridRouter(open).solve(new Float32Array(16), 0, open.gate, open.exit);
    expect(diag.steps).toBe(3);
    expect(diag.cost).toBeCloseTo(3 * Math.SQRT2);

    // A diagonal through the gap between two wall corners is not allowed.
    const corner = parseVenue(["G#", "#E"]);
    const blocked = createGridRouter(corner).solve(new Float32Array(4), 0, corner.gate, corner.exit);
    expect(blocked.reachable).toBe(false);
  });

  it("with high λ avoids a dense block when a detour exists", () => {
    const venue = parseVenue([
      ".......", //
      ".......",
      "G.....E",
      ".......",
      ".......",
    ]);
    const router = createGridRouter(venue);
    const risk = new Float32Array(venue.cols * venue.rows);
    // Dense block across the direct line: columns 2–4, rows 1–3.
    for (let r = 1; r <= 3; r++) for (let c = 2; c <= 4; c++) risk[r * venue.cols + c] = 0.9;

    const shortest = router.solve(risk, 0, venue.gate, venue.exit);
    const safe = router.solve(risk, 8, venue.gate, venue.exit);

    expect(shortest.steps).toBe(6);
    expect(shortest.denseCells).toBeGreaterThan(0);
    expect(safe.reachable).toBe(true);
    expect(safe.denseCells).toBe(0);
    expect(safe.path.every((i) => risk[i] < DENSE_THRESHOLD)).toBe(true);
    // Safety costs distance.
    expect(safe.distance).toBeGreaterThan(shortest.distance);
    expect(safe.exposure).toBeLessThan(shortest.exposure);
  });

  it("still routes through danger when it is the only way out", () => {
    const venue = parseVenue(["#####", "G...E", "#####"]);
    const risk = new Float32Array(15).fill(1);
    const r = createGridRouter(venue).solve(risk, 10, venue.gate, venue.exit);
    expect(r.reachable).toBe(true);
    expect(r.steps).toBe(4);
    expect(r.cost).toBeCloseTo(4 * 11);
  });

  it("handles an unreachable target", () => {
    const venue = parseVenue([
      "G..#.", //
      "...#.",
      "...#E",
    ]);
    const r = createGridRouter(venue).solve(new Float32Array(15), 1, venue.gate, venue.exit);
    expect(r.reachable).toBe(false);
    expect(r.path).toEqual([]);
    expect(r.cost).toBe(Infinity);
    // Out-of-range or walled endpoints are unreachable too, not a crash.
    expect(createGridRouter(venue).solve(new Float32Array(15), 1, -1, 99).reachable).toBe(false);
    expect(createGridRouter(venue).solve(new Float32Array(15), 1, venue.gate, 3).reachable).toBe(false);
  });

  it("reuses its buffers: repeated solves give identical answers", () => {
    const venue = parseVenue(["G....", ".##..", "....E"]);
    const router = createGridRouter(venue);
    const risk = new Float32Array(15);
    const a = router.solve(risk, 2, venue.gate, venue.exit);
    risk[7] = 1;
    router.solve(risk, 2, venue.gate, venue.exit);
    risk[7] = 0;
    const b = router.solve(risk, 2, venue.gate, venue.exit);
    expect(b).toEqual(a);
  });
});

describe("brush", () => {
  it("adds density with falloff, clamps to [0, 1] and skips walls", () => {
    const venue = parseVenue(["...", ".#.", "..."]);
    const density = new Float32Array(9);
    expect(brush(venue, density, 0.5, 0.5, 1.5, 2)).toBe(true);
    expect(density[0]).toBe(1);
    expect(density[4]).toBe(0); // wall
    expect(density[8]).toBe(0); // outside the radius
    brush(venue, density, 0.5, 0.5, 1.5, -5);
    expect(Array.from(density).every((v) => v === 0)).toBe(true);
  });
});

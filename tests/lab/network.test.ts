// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createActivations, createNetwork, forward, getWeight, maxAbsWeight, sigmoid } from "@/lib/lab/network";

const SIZES = [3, 5, 4, 2] as const;

describe("createNetwork", () => {
  it("is deterministic for a seed and different across seeds", () => {
    const a = createNetwork(SIZES, 7);
    const b = createNetwork(SIZES, 7);
    const c = createNetwork(SIZES, 8);
    expect(a.weights.map((w) => Array.from(w))).toEqual(b.weights.map((w) => Array.from(w)));
    expect(a.biases.map((w) => Array.from(w))).toEqual(b.biases.map((w) => Array.from(w)));
    expect(Array.from(a.weights[0])).not.toEqual(Array.from(c.weights[0]));
  });

  it("has one weight matrix and bias vector per layer transition", () => {
    const net = createNetwork(SIZES, 1);
    expect(net.weights).toHaveLength(3);
    expect(net.weights.map((w) => w.length)).toEqual([15, 20, 8]);
    expect(net.biases.map((b) => b.length)).toEqual([5, 4, 2]);
    expect(getWeight(net, 0, 2, 4)).toBe(net.weights[0][4 * 3 + 2]);
    expect(maxAbsWeight(net)).toBeGreaterThan(0);
  });

  it("mixes positive and negative weights", () => {
    const all = createNetwork(SIZES, 3).weights.flatMap((w) => Array.from(w));
    expect(all.some((w) => w > 0)).toBe(true);
    expect(all.some((w) => w < 0)).toBe(true);
  });

  it("rejects invalid shapes", () => {
    expect(() => createNetwork([3], 1)).toThrow();
    expect(() => createNetwork([3, 0, 2], 1)).toThrow();
  });
});

describe("forward", () => {
  it("returns one activation vector per layer with the right shape", () => {
    const net = createNetwork(SIZES, 7);
    const acts = forward(net, [0.5, -0.2, 0.8]);
    expect(acts.map((a) => a.length)).toEqual([...SIZES]);
    expect(Array.from(acts[0])).toEqual([0.5, -0.2, 0.8]);
  });

  it("keeps hidden activations in (−1, 1) and outputs in (0, 1)", () => {
    const net = createNetwork(SIZES, 11);
    const acts = createActivations(net);
    for (const x of [
      [1, 1, 1],
      [-1, -1, -1],
      [1, -1, 0],
      [0, 0, 0],
      [5, -5, 5],
    ]) {
      forward(net, x, acts);
      for (const h of [acts[1], acts[2]]) for (const v of h) expect(Math.abs(v)).toBeLessThan(1);
      for (const v of acts[3]) {
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(1);
      }
    }
  });

  it("matches a hand-computed pass and reuses the supplied buffers", () => {
    const net = createNetwork([2, 1], 5);
    const acts = createActivations(net);
    const out = forward(net, [0.3, -0.6], acts);
    expect(out).toBe(acts);
    const z = net.biases[0][0] + net.weights[0][0] * 0.3 + net.weights[0][1] * -0.6;
    expect(out[1][0]).toBeCloseTo(sigmoid(z));
  });

  it("throws on the wrong input width", () => {
    expect(() => forward(createNetwork(SIZES, 1), [1, 2])).toThrow();
  });
});

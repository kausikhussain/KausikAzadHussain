// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  alphaFromSlider,
  emaSeries,
  emaStep,
  meanTeacherStats,
  simulateMeanTeacher,
  sliderFromAlpha,
  timeConstant,
  totalVariation,
  uncertaintyWeight,
} from "@/lib/lab/ema";
import { gaussian, mulberry32 } from "@/lib/lab/random";

describe("EMA update", () => {
  it("is θ_t ← α·θ_t + (1 − α)·θ_s", () => {
    expect(emaStep(0, 1, 0.9)).toBeCloseTo(0.1);
    expect(emaStep(2, 2, 0.99)).toBe(2);
  });

  it("converges toward a constant student", () => {
    const student = new Float64Array(2000).fill(1);
    for (const alpha of [0.9, 0.99, 0.995]) {
      const t = emaSeries(student, alpha, 0);
      // Monotone approach with gap (α^n) shrinking geometrically.
      for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThanOrEqual(t[i - 1]);
      expect(1 - t[t.length - 1]).toBeCloseTo(Math.pow(alpha, 2000), 10);
      expect(t[t.length - 1]).toBeGreaterThan(0.99);
    }
  });

  it("higher α gives a smoother teacher on a noisy student", () => {
    const rand = mulberry32(42);
    const noisy = Float64Array.from({ length: 1000 }, () => 1 + 0.3 * gaussian(rand));
    const tv = [0.9, 0.99, 0.999].map((a) => totalVariation(emaSeries(noisy, a, 1)));
    expect(tv[0]).toBeLessThan(totalVariation(noisy));
    expect(tv[1]).toBeLessThan(tv[0]);
    expect(tv[2]).toBeLessThan(tv[1]);
  });

  it("maps the α slider on a log scale and back", () => {
    expect(alphaFromSlider(0)).toBeCloseTo(0.9);
    expect(alphaFromSlider(0.5)).toBeCloseTo(0.99);
    expect(alphaFromSlider(1)).toBeCloseTo(0.999);
    expect(sliderFromAlpha(0.995)).toBeCloseTo(0.6505, 3);
    expect(alphaFromSlider(sliderFromAlpha(0.995))).toBeCloseTo(0.995);
    expect(timeConstant(0.99)).toBeCloseTo(100);
  });
});

describe("uncertainty gate", () => {
  it("is exp(−σ²/τ): 1 at zero variance, decreasing with variance", () => {
    expect(uncertaintyWeight(0, 0.05)).toBe(1);
    expect(uncertaintyWeight(0.05, 0.05)).toBeCloseTo(Math.exp(-1));
    expect(uncertaintyWeight(0.3, 0.05)).toBeLessThan(0.01);
  });
});

describe("simulateMeanTeacher", () => {
  it("is deterministic and replays the same noise whatever α and the gate are", () => {
    const a = simulateMeanTeacher({ alpha: 0.99, gate: false, seed: 3 });
    const b = simulateMeanTeacher({ alpha: 0.9, gate: true, seed: 3 });
    expect(Array.from(a.pseudo)).toEqual(Array.from(b.pseudo));
    expect(Array.from(a.unreliable)).toEqual(Array.from(b.unreliable));
    expect(Array.from(simulateMeanTeacher({ alpha: 0.99, gate: false, seed: 3 }).teacher)).toEqual(Array.from(a.teacher));
  });

  it("teacher is smoother than the student, more so for higher α", () => {
    const lo = meanTeacherStats(simulateMeanTeacher({ alpha: 0.9, gate: true, seed: 5 }));
    const hi = meanTeacherStats(simulateMeanTeacher({ alpha: 0.99, gate: true, seed: 5 }));
    expect(lo.smoothing).toBeGreaterThan(1);
    expect(hi.smoothing).toBeGreaterThan(lo.smoothing);
    // …and slower to follow the shift.
    expect(hi.lag ?? Infinity).toBeGreaterThan(lo.lag ?? Infinity);
  });

  it("the gate suppresses unreliable targets and removes their bias", () => {
    const off = simulateMeanTeacher({ alpha: 0.99, gate: false, seed: 9 });
    const on = simulateMeanTeacher({ alpha: 0.99, gate: true, seed: 9 });
    const sOff = meanTeacherStats(off);
    const sOn = meanTeacherStats(on);
    expect(sOff.suppressed).toBe(0);
    expect(sOn.suppressed).toBe(sOn.unreliableCount);
    expect(sOn.unreliableCount).toBeGreaterThan(0);
    expect(Math.abs(sOn.teacherBias)).toBeLessThan(Math.abs(sOff.teacherBias));
    expect(sOff.teacherBias).toBeGreaterThan(0.05);
  });
});

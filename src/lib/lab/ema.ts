import { gaussian, mulberry32 } from "./random";

/**
 * Mean Teacher + uncertainty gate, as a one-parameter toy (EXP-03).
 *
 * This illustrates two update rules from the DI-UGMT manuscript and nothing more:
 *   teacher:  θ_t ← α · θ_t + (1 − α) · θ_s                (EMA of the student)
 *   gate:     w = exp(−σ² / τ)                              (down-weights uncertain targets)
 * The "model" is a single number, the pseudo-targets are synthetic, and no
 * output here is a result of the paper's model.
 */

/** One EMA step: the teacher moves a fraction (1 − α) of the way toward the student. */
export function emaStep(teacher: number, student: number, alpha: number): number {
  return alpha * teacher + (1 - alpha) * student;
}

/** EMA of a whole series, starting from `init`. */
export function emaSeries(values: ArrayLike<number>, alpha: number, init = 0, out = new Float64Array(values.length)): Float64Array {
  let t = init;
  for (let i = 0; i < values.length; i++) {
    t = emaStep(t, values[i], alpha);
    out[i] = t;
  }
  return out;
}

/** Soft uncertainty weight, the form of the manuscript's w_unc = exp(−σ²/τ). */
export function uncertaintyWeight(variance: number, tau: number): number {
  return Math.exp(-Math.max(0, variance) / tau);
}

/** Total variation Σ|x_i − x_{i−1}|: lower means smoother. */
export function totalVariation(values: ArrayLike<number>, from = 0, to = values.length): number {
  let tv = 0;
  for (let i = Math.max(1, from + 1); i < to; i++) tv += Math.abs(values[i] - values[i - 1]);
  return tv;
}

/** Averaging horizon of an EMA in steps: 1 / (1 − α). */
export const timeConstant = (alpha: number) => 1 / (1 - alpha);

/**
 * Log-scale slider mapping so 0.9, 0.99 and 0.999 sit evenly along the track.
 * u ∈ [0, 1] ↦ α = 1 − 10^(−1 − 2u).
 */
export const alphaFromSlider = (u: number) => 1 - Math.pow(10, -1 - 2 * Math.min(1, Math.max(0, u)));
export const sliderFromAlpha = (alpha: number) => Math.min(1, Math.max(0, (-Math.log10(1 - alpha) - 1) / 2));

export interface MeanTeacherOptions {
  steps?: number;
  alpha: number;
  /** Apply the uncertainty gate to the student's updates. */
  gate: boolean;
  seed?: number;
  /** Student step size toward each pseudo-target. */
  lr?: number;
  /** Gate temperature τ. */
  tau?: number;
  /** Probability that a step's pseudo-target is unreliable. */
  unreliableRate?: number;
  /** Step at which the underlying target moves (a toy distribution shift). */
  shiftAt?: number;
  /** Target before and after the shift. */
  levels?: readonly [number, number];
}

export interface MeanTeacherRun {
  steps: number;
  shiftAt: number;
  /** True value at each step. */
  target: Float64Array;
  /** Pseudo-target the student is pulled toward. */
  pseudo: Float64Array;
  /** Reported uncertainty (variance) of each pseudo-target. */
  variance: Float64Array;
  /** 1 where the pseudo-target was drawn from the unreliable (biased, high-variance) source. */
  unreliable: Uint8Array;
  /** Weight actually applied to each update (1 when the gate is off). */
  weight: Float64Array;
  student: Float64Array;
  teacher: Float64Array;
}

/**
 * Simulates a noisy student and its EMA teacher.
 *
 * Each step draws a pseudo-target. Most are reliable (centred on the true value,
 * low variance). Some are unreliable: biased upward with high variance, standing
 * in for confident-but-wrong targets from data the labelled set never covered.
 * The student takes a step toward the pseudo-target, scaled by the gate weight
 * when the gate is on; the teacher is the EMA of the student.
 *
 * The noise sequence depends only on `seed`, so toggling the gate or changing α
 * replays exactly the same pseudo-targets: differences are caused by the rule alone.
 */
export function simulateMeanTeacher({
  steps = 400,
  alpha,
  gate,
  seed = 1,
  lr = 0.25,
  tau = 0.05,
  unreliableRate = 0.2,
  shiftAt = Math.round(steps / 2),
  levels = [1, 0.3],
}: MeanTeacherOptions): MeanTeacherRun {
  const rand = mulberry32(seed);
  const target = new Float64Array(steps);
  const pseudo = new Float64Array(steps);
  const variance = new Float64Array(steps);
  const unreliable = new Uint8Array(steps);
  const weight = new Float64Array(steps);
  const student = new Float64Array(steps);
  const teacher = new Float64Array(steps);

  let s = 0;
  let t = 0;
  for (let i = 0; i < steps; i++) {
    const y = i < shiftAt ? levels[0] : levels[1];
    // Draw every random number unconditionally so all settings share one noise sequence.
    const pick = rand();
    const g = gaussian(rand);
    const vJitter = rand();
    const bad = pick < unreliableRate;
    target[i] = y;
    unreliable[i] = bad ? 1 : 0;
    pseudo[i] = bad ? y + 0.7 + 0.45 * g : y + 0.18 * g;
    variance[i] = bad ? 0.15 + 0.35 * vJitter : 0.005 + 0.025 * vJitter;
    const w = gate ? uncertaintyWeight(variance[i], tau) : 1;
    weight[i] = w;
    s += lr * w * (pseudo[i] - s);
    t = emaStep(t, s, alpha);
    student[i] = s;
    teacher[i] = t;
  }
  return { steps, shiftAt, target, pseudo, variance, unreliable, weight, student, teacher };
}

export interface MeanTeacherStats {
  /** Student roughness ÷ teacher roughness (total variation ratio). */
  smoothing: number;
  /** Steps after the shift until the teacher covers 63 % of the gap (null if it never does). */
  lag: number | null;
  /** Mean (teacher − target) over the final quarter of the run. */
  teacherBias: number;
  /** Mean (student − target) over the final quarter of the run. */
  studentBias: number;
  /** Unreliable pseudo-targets, and how many of them the gate weighted below 0.1. */
  unreliableCount: number;
  suppressed: number;
}

export function meanTeacherStats(run: MeanTeacherRun): MeanTeacherStats {
  const { steps, shiftAt, target, teacher, student, unreliable, weight } = run;
  const tvS = totalVariation(student);
  const tvT = totalVariation(teacher);
  const smoothing = tvT > 1e-9 ? tvS / tvT : Infinity;

  let lag: number | null = null;
  if (shiftAt > 0 && shiftAt < steps) {
    const from = teacher[shiftAt - 1];
    const to = target[shiftAt];
    const goal = from + 0.632 * (to - from);
    for (let i = shiftAt; i < steps; i++) {
      if ((to < from && teacher[i] <= goal) || (to >= from && teacher[i] >= goal)) {
        lag = i - shiftAt + 1;
        break;
      }
    }
  }

  const tail = Math.max(1, Math.floor(steps / 4));
  let bt = 0;
  let bs = 0;
  for (let i = steps - tail; i < steps; i++) {
    bt += teacher[i] - target[i];
    bs += student[i] - target[i];
  }

  let unreliableCount = 0;
  let suppressed = 0;
  for (let i = 0; i < steps; i++) {
    if (!unreliable[i]) continue;
    unreliableCount++;
    if (weight[i] < 0.1) suppressed++;
  }

  return { smoothing, lag, teacherBias: bt / tail, studentBias: bs / tail, unreliableCount, suppressed };
}

import { mulberry32 } from "./random";

/**
 * A small fully connected feed-forward network (EXP-02).
 *
 * Weights are seeded random numbers (Glorot-uniform with a gain), not a trained
 * model: the experiment is about how a signal moves through layers, not about
 * what the network has learned. Hidden layers use tanh (range −1…1) and the
 * output layer uses the logistic sigmoid (range 0…1).
 */

export interface Network {
  /** Layer widths, input first, e.g. [3, 5, 4, 2]. */
  readonly sizes: readonly number[];
  /**
   * weights[l][j * sizes[l] + i] is the weight of the edge from neuron i in
   * layer l to neuron j in layer l + 1.
   */
  readonly weights: readonly Float64Array[];
  /** biases[l][j] belongs to neuron j in layer l + 1. */
  readonly biases: readonly Float64Array[];
  readonly seed: number;
}

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Default gain on the Glorot range: large enough that activations use their full range. */
export const DEFAULT_GAIN = 1.6;

export function createNetwork(sizes: readonly number[], seed: number, gain = DEFAULT_GAIN): Network {
  if (sizes.length < 2 || sizes.some((s) => !Number.isInteger(s) || s < 1)) {
    throw new Error("a network needs at least two layers of positive integer width");
  }
  const rand = mulberry32(seed);
  const weights: Float64Array[] = [];
  const biases: Float64Array[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fanIn = sizes[l];
    const fanOut = sizes[l + 1];
    const limit = gain * Math.sqrt(6 / (fanIn + fanOut));
    const w = new Float64Array(fanIn * fanOut);
    for (let k = 0; k < w.length; k++) w[k] = (rand() * 2 - 1) * limit;
    const b = new Float64Array(fanOut);
    for (let k = 0; k < b.length; k++) b[k] = (rand() * 2 - 1) * 0.2;
    weights.push(w);
    biases.push(b);
  }
  return { sizes: [...sizes], weights, biases, seed };
}

/** One buffer per layer, input layer included. Reuse it across forward passes. */
export function createActivations(net: Network): Float64Array[] {
  return net.sizes.map((s) => new Float64Array(s));
}

export function getWeight(net: Network, layer: number, from: number, to: number): number {
  return net.weights[layer][to * net.sizes[layer] + from];
}

/** Largest |w| in the network, for normalising edge thickness. */
export function maxAbsWeight(net: Network): number {
  let m = 0;
  for (const w of net.weights) for (let k = 0; k < w.length; k++) m = Math.max(m, Math.abs(w[k]));
  return m;
}

/**
 * Forward pass. Writes every layer's activations into `acts` (allocated if not
 * given) and returns it. No allocations when `acts` is supplied.
 */
export function forward(net: Network, input: ArrayLike<number>, acts: Float64Array[] = createActivations(net)): Float64Array[] {
  const { sizes, weights, biases } = net;
  if (input.length !== sizes[0]) throw new Error(`expected ${sizes[0]} inputs, got ${input.length}`);
  const a0 = acts[0];
  for (let i = 0; i < sizes[0]; i++) a0[i] = input[i];
  const last = sizes.length - 2;
  for (let l = 0; l <= last; l++) {
    const inA = acts[l];
    const outA = acts[l + 1];
    const w = weights[l];
    const b = biases[l];
    const nIn = sizes[l];
    for (let j = 0; j < sizes[l + 1]; j++) {
      let z = b[j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i++) z += w[row + i] * inA[i];
      outA[j] = l === last ? sigmoid(z) : Math.tanh(z);
    }
  }
  return acts;
}

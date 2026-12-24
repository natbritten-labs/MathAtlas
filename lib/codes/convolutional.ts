/**
 * Rate-1/2 convolutional codes and the Viterbi algorithm. The register holds the last K − 1 bits; each
 * new bit produces two output bits, the parities picked out by two generator masks. The newest bit is
 * the mask's most significant.
 */
import { fromDb, qFunction } from './channel';
import { parity } from './linear';

export interface ConvCode {
  name: string;
  /** Constraint length: how many input bits each output depends on. */
  K: number;
  generators: readonly [number, number];
}

/** Four states, small enough to draw. Generators 7 and 5 in octal. */
export const SMALL_CODE: ConvCode = { name: 'four-state', K: 3, generators: [0o7, 0o5] };
/** Sixty-four states: the code flown on Voyager and adopted as a standard. Generators 171 and 133 in octal. */
export const NASA_CODE: ConvCode = { name: '64-state', K: 7, generators: [0o171, 0o133] };

/** Output pair and next state for an input bit. */
export function transition(code: ConvCode, state: number, bit: number): { out: [number, number]; next: number } {
  const window = (bit << (code.K - 1)) | state;
  return { out: [parity(window & code.generators[0]), parity(window & code.generators[1])], next: window >> 1 };
}

/** Encode, adding K − 1 zeros so the path ends back at state 0. */
export function convEncode(code: ConvCode, bits: readonly number[]): number[] {
  const out: number[] = [];
  let state = 0;
  for (const b of [...bits, ...new Array<number>(code.K - 1).fill(0)]) {
    const t = transition(code, state, b);
    out.push(...t.out);
    state = t.next;
  }
  return out;
}

export interface ViterbiTrace {
  /** cost[t][s]: cheapest cost of reaching state s after t steps; Infinity when unreachable. */
  cost: number[][];
  /** from[t][s]: the state the survivor came from, for t ≥ 1. */
  from: number[][];
}

/**
 * The forward pass. `values` holds two numbers per step: received voltages (0 sent as +1, 1 as −1), or
 * hard bits already turned into ±1. The cost of a branch is the sum, over its outputs, of how strongly
 * the received value disagrees: 0 for a hard match and 1 for a hard mismatch.
 */
export function viterbiTrace(code: ConvCode, values: readonly number[]): ViterbiTrace {
  const states = 1 << (code.K - 1);
  const steps = values.length / 2;
  const branches = Array.from({ length: states }, (_, s) => [transition(code, s, 0), transition(code, s, 1)]);
  let now = new Array<number>(states).fill(Infinity);
  now[0] = 0;
  const cost = [now];
  const from: number[][] = [new Array<number>(states).fill(-1)];
  for (let t = 0; t < steps; t++) {
    const next = new Array<number>(states).fill(Infinity);
    const back = new Array<number>(states).fill(-1);
    // Disagreement with an output of 0 is (1 − v)/2, with an output of 1 is (1 + v)/2.
    const a = values[2 * t];
    const b = values[2 * t + 1];
    for (let s = 0; s < states; s++) {
      if (now[s] === Infinity) continue;
      for (const { out, next: to } of branches[s]) {
        const c = now[s] + (1 - (out[0] ? -a : a)) / 2 + (1 - (out[1] ? -b : b)) / 2;
        if (c < next[to] - 1e-12) {
          next[to] = c;
          back[to] = s;
        }
      }
    }
    cost.push(next);
    from.push(back);
    now = next;
  }
  return { cost, from };
}

/** Follow the survivors back from a state (0 by default, where a finished message ends). */
export function traceBack(code: ConvCode, trace: ViterbiTrace, steps = trace.cost.length - 1, end = 0): { bits: number[]; states: number[] } {
  const states = [end];
  for (let t = steps; t > 0; t--) states.unshift(trace.from[t][states[0]]);
  // Entering state s, the newest bit is its top bit.
  return { states, bits: states.slice(1).map((s) => s >> (code.K - 2)) };
}

/** Decode a terminated message to its data bits. */
export function viterbi(code: ConvCode, values: readonly number[]): number[] {
  return traceBack(code, viterbiTrace(code, values)).bits.slice(0, values.length / 2 - (code.K - 1));
}

export const hardValues = (values: readonly number[]): number[] => values.map((v) => (v < 0 ? -1 : 1));

/**
 * Detours from the all-zero path, by weight: how many message bits, summed over all detours of weight d
 * that leave state 0 and first return to it, are ones.
 */
export function detourBits(code: ConvCode, most: number): number[] {
  const states = 1 << (code.K - 1);
  const total = new Array<number>(most + 1).fill(0);
  // paths[s][d] = [number of detours now at s with weight d, their message ones]
  let paths = Array.from({ length: states }, () => Array.from({ length: most + 1 }, () => [0, 0]));
  const first = transition(code, 0, 1);
  paths[first.next][first.out[0] + first.out[1]] = [1, 1];
  for (let alive = true; alive;) {
    alive = false;
    const next = Array.from({ length: states }, () => Array.from({ length: most + 1 }, () => [0, 0]));
    paths.forEach((row, s) => row.forEach(([n, ones], d) => {
      if (n === 0) return;
      for (const bit of [0, 1]) {
        const { out, next: to } = transition(code, s, bit);
        const w = d + out[0] + out[1];
        if (w > most) continue;
        if (to === 0) total[w] += ones;
        else {
          next[to][w][0] += n;
          next[to][w][1] += ones + bit * n;
          alive = true;
        }
      }
    }));
    paths = next;
  }
  return total;
}

/** Union bound on the bit error rate with soft decisions on the Gaussian channel: close to the truth once errors are rare. */
export function convBound(bits: readonly number[], ebN0Db: number): number {
  return bits.reduce((sum, b, d) => (b ? sum + b * qFunction(Math.sqrt(d * fromDb(ebN0Db))) : sum), 0);
}

/**
 * Small exact quantum codes. The three-qubit code is run as a real state vector; Shor's nine-qubit code
 * is tracked through its Pauli errors, which is exact for Pauli noise.
 */

/** Eight real amplitudes of three qubits holding a|000⟩ + b|111⟩. Qubit 0 is the leftmost. */
export const threeQubitState = (a: number, b: number): number[] => [a, 0, 0, 0, 0, 0, 0, b];

const bitOf = (index: number, qubit: number) => (index >> (2 - qubit)) & 1;

/** A partial flip: cos θ · (leave alone) + sin θ · (flip), kept real for display. θ = 90° is a full flip. */
export function partialFlip(state: readonly number[], qubit: number, theta: number): number[] {
  const mask = 1 << (2 - qubit);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  // The physical operation is cos θ − i sin θ X. Leaving out the −i keeps the amplitudes real. That is
  // harmless here because each measurement outcome then holds a single pattern of flips, so the phase is
  // common to the whole branch and has no effect. It needs at most two qubits partly flipped.
  return state.map((_, i) => c * state[i] + s * state[i ^ mask]);
}

export interface SyndromeBranch {
  /** Parity of qubits 1 and 2, and of qubits 2 and 3. */
  syndrome: [number, number];
  chance: number;
  /** State after the measurement, renormalised. */
  state: number[];
  /** Qubit to flip back, or null. */
  fix: number | null;
  repaired: number[];
}

/** The four outcomes of asking "do neighbours agree?", with their chances and the repair each calls for. */
export function measureSyndrome(state: readonly number[]): SyndromeBranch[] {
  const total = state.reduce((s, v) => s + v * v, 0);
  return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => {
    const kept = state.map((v, i) => ((bitOf(i, 0) ^ bitOf(i, 1)) === x && (bitOf(i, 1) ^ bitOf(i, 2)) === y ? v : 0));
    const norm = kept.reduce((s, v) => s + v * v, 0);
    const scaled = norm > 1e-15 ? kept.map((v) => v / Math.sqrt(norm)) : kept;
    const fix = x ? (y ? 1 : 0) : y ? 2 : null;
    return { syndrome: [x, y] as [number, number], chance: norm / total, state: scaled, fix, repaired: fix === null ? scaled : partialFlip(scaled, fix, Math.PI / 2) };
  });
}

/** Overlap squared with the state we started from. */
export const fidelity = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i], 0) ** 2;

/** Chance that majority voting over n copies (n odd) fails when each flips with probability p. */
export function majorityFailure(n: number, p: number): number {
  let sum = 0;
  let c = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) c = (c * (n - k + 1)) / k;
    if (2 * k > n) sum += c * p ** k * (1 - p) ** (n - k);
  }
  return sum;
}

/* Shor's code: qubits 0–8 in three blocks of three. */

export type Pauli = 'I' | 'X' | 'Y' | 'Z';

export interface ShorReading {
  /** Z-type checks: neighbours within each block agree on their bit (six of them). */
  bitChecks: number[];
  /** X-type checks: neighbouring blocks agree on their sign (two of them). */
  signChecks: number[];
  /** What the standard decoder does: one bit flip per block and one sign flip. */
  bitFix: (number | null)[];
  signFix: number | null;
  /** Logical damage left after the repair: none, or a flip of the bit, the sign or both. */
  left: Pauli;
}

/** Position 0, 1 or 2 pointed at by two neighbour checks, or null. */
const pointed = (a: number, b: number): number | null => (a ? (b ? 1 : 0) : b ? 2 : null);

export function shorReading(errors: readonly Pauli[]): ShorReading {
  const x = errors.map((e) => (e === 'X' || e === 'Y' ? 1 : 0));
  const z = errors.map((e) => (e === 'Z' || e === 'Y' ? 1 : 0));
  const bitChecks: number[] = [];
  const bitFix: (number | null)[] = [];
  const blockFlipped: number[] = [];
  const blockSign: number[] = [];
  for (let b = 0; b < 3; b++) {
    const [p, q, r] = x.slice(3 * b, 3 * b + 3);
    bitChecks.push(p ^ q, q ^ r);
    const at = pointed(p ^ q, q ^ r);
    bitFix.push(at === null ? null : 3 * b + at);
    // After the fix a block is either right or entirely flipped.
    blockFlipped.push((p + q + r + (at === null ? 0 : 1)) % 2);
    blockSign.push(z[3 * b] ^ z[3 * b + 1] ^ z[3 * b + 2]);
  }
  const signChecks = [blockSign[0] ^ blockSign[1], blockSign[1] ^ blockSign[2]];
  const signFix = pointed(signChecks[0], signChecks[1]);
  // All three qubits of a block flipping is a logical sign operator of the block code; an odd number of them
  // acts on the encoded qubit, as does a sign error on every block.
  const signLeft = (blockSign[0] + blockSign[1] + blockSign[2] + (signFix === null ? 0 : 1)) % 2;
  const flipLeft = (blockFlipped[0] + blockFlipped[1] + blockFlipped[2]) % 2;
  return { bitChecks, signChecks, bitFix, signFix, left: flipLeft ? (signLeft ? 'Y' : 'Z') : signLeft ? 'X' : 'I' };
}

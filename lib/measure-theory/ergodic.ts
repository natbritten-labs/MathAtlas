import { seeded } from './random';

/** Maps that keep area, applied again and again: exact shuffles of a square picture, and long orbits on a circle. */

export type Shuffle = 'cat' | 'baker' | 'shift' | 'shear';

/** Where each cell of an N × N picture goes, cells numbered row by row. N must be even for the baker. */
export function shuffle(kind: Shuffle, N: number): Uint32Array {
  const to = new Uint32Array(N * N);
  const half = N / 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let [u, v] = [x, y];
    if (kind === 'cat') [u, v] = [(x + y) % N, (x + 2 * y) % N];
    else if (kind === 'shear') u = (x + y) % N;
    else if (kind === 'shift') [u, v] = [(x + Math.round(N * 0.382)) % N, (y + Math.round(N * 0.236)) % N];
    else [u, v] = [2 * (x % half) + (y % 2), Math.floor(y / 2) + (x < half ? 0 : half)];
    to[y * N + x] = v * N + u;
  }
  return to;
}
export function cycleLengths(to: Uint32Array): Map<number, number> {
  const seen = new Uint8Array(to.length);
  const out = new Map<number, number>();
  for (let i = 0; i < to.length; i++) {
    if (seen[i]) continue;
    let n = 0;
    for (let j = i; !seen[j]; j = to[j]) {
      seen[j] = 1;
      n++;
    }
    out.set(n, (out.get(n) ?? 0) + 1);
  }
  return out;
}
/** Steps until every cell is home again: the least common multiple of the cycle lengths. */
export function order(to: Uint32Array): bigint {
  const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
  let l = BigInt(1);
  for (const n of cycleLengths(to).keys()) l = (l / gcd(l, BigInt(n))) * BigInt(n);
  return l;
}
/** The shuffle done n times over, by repeated squaring; `where[i]` is the place cell i has reached. */
export function power(to: Uint32Array, n: number): Uint32Array {
  let result = Uint32Array.from(to, (_, i) => i);
  let step = to;
  for (let k = n; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) result = result.map((v) => step[v]);
    step = step.map((v) => step[v]);
  }
  return result;
}
/** Share of the picture that starts in A and is in B after the moves in `where`. */
export function meeting(where: Uint32Array, A: Uint8Array, B: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < where.length; i++) if (A[i] && B[where[i]]) n++;
  return n / where.length;
}

/**
 * First return times to A. Their average over A is the number of cells on cycles that meet A, over the
 * number of cells in A: Kac's lemma, exact for a finite shuffle.
 */
export function returns(to: Uint32Array, A: Uint8Array): { times: Map<number, number>; mean: number; reached: number; size: number } {
  const times = new Map<number, number>();
  let [total, size] = [0, 0];
  for (let i = 0; i < to.length; i++) {
    if (!A[i]) continue;
    size++;
    let [j, n] = [to[i], 1];
    while (!A[j]) {
      j = to[j];
      n++;
    }
    times.set(n, (times.get(n) ?? 0) + 1);
    total += n;
  }
  return { times, mean: size ? total / size : 0, reached: total, size };
}

export type Orbit = 'turn' | 'double';
/**
 * n points of an orbit on the circle [0, 1). Doubling drops a binary digit at every step, so it is run on
 * a long random string of digits; on ordinary computer numbers it would reach 0 after 53 steps.
 */
export function circleOrbit(kind: Orbit, angle: number, n: number, seed: number): Float64Array {
  const rand = seeded(seed);
  const out = new Float64Array(n);
  if (kind === 'turn') {
    const start = rand();
    for (let i = 0; i < n; i++) out[i] = (start + i * angle) % 1;
    return out;
  }
  const digits = Uint8Array.from({ length: n + 40 }, () => (rand() < 0.5 ? 0 : 1));
  let x = 0;
  for (let k = 0; k < 40; k++) x += digits[k] * 2 ** -(k + 1);
  for (let i = 0; i < n; i++) {
    out[i] = x;
    x = 2 * x - digits[i] + digits[i + 40] * 2 ** -40;
  }
  return out;
}
export const inArc = (x: number, from: number, width: number) => (((x - from) % 1) + 1) % 1 < width;

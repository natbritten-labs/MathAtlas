/**
 * Generalised Collatz maps: on the residue class r mod d, send n to (a_r·n + b_r)/d.
 *
 * The 3n + 1 map is the case d = 2 with n ↦ (1·n + 0)/2 on even n and (6n + 2)/2 on odd n; its
 * shortcut T uses (3n + 1)/2 on odd n. Conway (1972) showed that maps of this shape can simulate any
 * computation, so no algorithm decides, for every such map, whether its orbits reach 1. The lessons
 * use these maps for 5n + 1, 3n − 1, qn + 1, negative starts, rational cycles and cycle searches.
 *
 * Each branch must send its whole residue class to integers: a_r·r + b_r ≡ 0 (mod d). Orbits are
 * run with two safety caps, a number of steps and a size, because many of these maps have orbits that
 * appear to grow for ever. A start is then classified as reaching a cycle (found exactly), passing the
 * size cap ("escaped": it may or may not come back), or running out of steps.
 *
 * The project targets ES2017, so BigInt literals are not available.
 */

import { ONE, ZERO, bitLength } from './core';

export interface Branch {
  /** Multiplier a_r. */
  a: number;
  /** Constant b_r. */
  b: number;
}

export interface GeneralisedMap {
  /** Modulus d ≥ 2. */
  d: number;
  /** One branch per residue 0..d−1. */
  branches: Branch[];
  /** A short label, such as "3n + 1". */
  label: string;
}

/** Check a map: modulus, one branch per residue, and integer outputs on every residue class. */
export function validateMap(map: GeneralisedMap): string | null {
  const { d, branches } = map;
  if (!Number.isInteger(d) || d < 2 || d > 1000) return 'the modulus must be a whole number from 2 to 1000';
  if (branches.length !== d) return `give one rule for each residue 0 to ${d - 1}`;
  for (let r = 0; r < d; r++) {
    const { a, b } = branches[r];
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return 'coefficients must be whole numbers';
    if (Math.abs(a) > 1e6 || Math.abs(b) > 1e6) return 'coefficients are limited to a million here';
    if ((((a * r + b) % d) + d) % d !== 0) return `the rule for n ≡ ${r} (mod ${d}) does not give whole numbers`;
  }
  return null;
}

/**
 * The map n ↦ n/2 on even n and qn + c on odd n (q, c odd), or its shortcut with (qn + c)/2 on odd n.
 */
export function qnPlusC(q: number, c: number, shortcut = true): GeneralisedMap {
  const sign = c < 0 ? '−' : '+';
  const label = `${q === 1 ? '' : q}n ${sign} ${Math.abs(c)}`;
  return {
    d: 2,
    branches: [
      { a: 1, b: 0 },
      shortcut ? { a: q, b: c } : { a: 2 * q, b: 2 * c },
    ],
    label: shortcut ? `(${label})/2` : label,
  };
}

/** The residue of n mod d in 0..d−1, for any integer n. */
function residueBig(n: bigint, d: bigint): number {
  const r = n % d;
  return Number(r < ZERO ? r + d : r);
}

/** One step of the map, exactly, for any integer. */
export function stepBig(map: GeneralisedMap, n: bigint): bigint {
  const d = BigInt(map.d);
  const { a, b } = map.branches[residueBig(n, d)];
  return (BigInt(a) * n + BigInt(b)) / d;
}

/** One step with Numbers; exact while |a·n + b| < 2⁵³. */
export function stepNumber(map: GeneralisedMap, n: number): number {
  const r = ((n % map.d) + map.d) % map.d;
  const { a, b } = map.branches[r];
  return (a * n + b) / map.d;
}

export interface Cycle {
  /** The cycle, starting from its smallest element. */
  values: bigint[];
  /** Its smallest element, which identifies it. */
  min: bigint;
}

/** Rotate a cycle so it starts at its smallest element. */
export function canonicalCycle(values: readonly bigint[]): Cycle {
  let k = 0;
  for (let i = 1; i < values.length; i++) if (values[i] < values[k]) k = i;
  const rotated = [...values.slice(k), ...values.slice(0, k)];
  return { values: rotated, min: rotated[0] };
}

export type OrbitOutcome = 'cycle' | 'escaped' | 'capped';

export interface GeneralisedOrbit {
  /** The values visited, starting with n (the cycle is included once). */
  values: bigint[];
  outcome: OrbitOutcome;
  /** For outcome "cycle": the index in `values` where the cycle starts. */
  cycleStart: number;
  /** For outcome "cycle": the cycle reached. */
  cycle: Cycle | null;
  /** Largest absolute value seen. */
  peak: bigint;
}

/**
 * Run an orbit until it repeats a value (a cycle, found exactly), passes `maxBits` binary digits
 * ("escaped"), or takes `maxSteps` steps ("capped").
 */
export function runOrbit(map: GeneralisedMap, n: bigint, { maxSteps = 10_000, maxBits = 2000 }: { maxSteps?: number; maxBits?: number } = {}): GeneralisedOrbit {
  const seen = new Map<string, number>();
  const values: bigint[] = [];
  let x = n;
  let peak = n < ZERO ? -n : n;
  for (let k = 0; k <= maxSteps; k++) {
    const key = x.toString();
    const at = seen.get(key);
    if (at !== undefined) {
      return { values, outcome: 'cycle', cycleStart: at, cycle: canonicalCycle(values.slice(at)), peak };
    }
    seen.set(key, k);
    values.push(x);
    const abs = x < ZERO ? -x : x;
    if (abs > peak) peak = abs;
    if (bitLength(abs) > maxBits) return { values, outcome: 'escaped', cycleStart: -1, cycle: null, peak };
    if (k === maxSteps) break;
    x = stepBig(map, x);
  }
  return { values, outcome: 'capped', cycleStart: -1, cycle: null, peak };
}

/** Number of odd elements of a cycle (the steps that use the multiplier for d = 2 maps). */
export function oddCount(cycle: Cycle): number {
  return cycle.values.filter((v) => (v & ONE) === ONE).length;
}

/**
 * A census of where the starts in [from, to] go: which cycle each reaches, or whether it escaped or
 * ran out of steps. Runs in chunks (see advanceCensus) with Numbers and a memo of values already
 * resolved, so thousands of starts take milliseconds. Values are kept below `maxValue` (at most
 * 2⁴⁵ / max|a|, so every step is exact); passing it counts as escaping.
 */
export interface Census {
  map: GeneralisedMap;
  from: number;
  to: number;
  next: number;
  maxSteps: number;
  maxValue: number;
  /** Cycles found, in order of discovery. */
  cycles: Cycle[];
  /** Starts that reached each cycle. */
  counts: number[];
  escaped: number;
  capped: number;
  /** Outcome per start (index start − from): cycle index ≥ 0, −1 escaped, −2 capped. */
  outcome: Int32Array;
  /** Steps until the start entered its cycle, or until it escaped (−1 if capped). */
  steps: Int32Array;
  /** value → cycle index, or −1 escaped, for values already resolved. */
  memo: Map<number, number>;
  /** value → steps from it to its cycle (or to escaping). */
  memoSteps: Map<number, number>;
}

export const ESCAPED = -1;
export const CAPPED = -2;
export const MAX_CENSUS = 200_000;

export function startCensus(
  map: GeneralisedMap,
  from: number,
  to: number,
  { maxSteps = 5000, maxValue = 1e12 }: { maxSteps?: number; maxValue?: number } = {},
): Census {
  const lo = Math.ceil(Math.min(from, to));
  const hi = Math.floor(Math.max(from, to));
  const size = Math.max(0, Math.min(MAX_CENSUS, hi - lo + 1));
  const maxA = Math.max(...map.branches.map((br) => Math.abs(br.a) + Math.abs(br.b)), 1);
  const safeCap = Math.floor(2 ** 45 / maxA);
  return {
    map,
    from: lo,
    to: lo + size - 1,
    next: lo,
    maxSteps,
    maxValue: Math.max(10, Math.min(maxValue, safeCap)),
    cycles: [],
    counts: [],
    escaped: 0,
    capped: 0,
    outcome: new Int32Array(size),
    steps: new Int32Array(size),
    memo: new Map(),
    memoSteps: new Map(),
  };
}

export const censusRunning = (c: Census) => c.next <= c.to;

/** Classify up to `budget` more starts (mutates and returns the census for speed). */
export function advanceCensus(c: Census, budget = 2000): Census {
  const end = Math.min(c.to, c.next + budget - 1);
  const memoLimit = 4 * Math.max(Math.abs(c.from), Math.abs(c.to), 1000);
  for (let n = c.next; n <= end; n++) {
    const path: number[] = [];
    const index = new Map<number, number>();
    let x = n;
    let result = CAPPED;
    let stepsTo = -1;
    for (let k = 0; ; k++) {
      const known = c.memo.get(x);
      if (known !== undefined) {
        result = known;
        stepsTo = k + (c.memoSteps.get(x) ?? 0);
        break;
      }
      const seenAt = index.get(x);
      if (seenAt !== undefined) {
        const cycle = canonicalCycle(path.slice(seenAt).map((v) => BigInt(v)));
        result = c.cycles.length;
        c.cycles.push(cycle);
        c.counts.push(0);
        for (const v of path.slice(seenAt)) {
          c.memo.set(v, result);
          c.memoSteps.set(v, 0);
        }
        stepsTo = seenAt;
        break;
      }
      if (Math.abs(x) > c.maxValue) {
        result = ESCAPED;
        stepsTo = k;
        break;
      }
      if (k >= c.maxSteps) break;
      index.set(x, k);
      path.push(x);
      x = stepNumber(c.map, x);
    }
    if (result !== CAPPED) {
      for (let i = 0; i < path.length; i++) {
        const v = path[i];
        if (Math.abs(v) <= memoLimit && !c.memo.has(v)) {
          c.memo.set(v, result);
          c.memoSteps.set(v, stepsTo - i);
        }
      }
    }
    const i = n - c.from;
    c.outcome[i] = result;
    c.steps[i] = stepsTo;
    if (result >= 0) c.counts[result]++;
    else if (result === ESCAPED) c.escaped++;
    else c.capped++;
  }
  c.next = end + 1;
  return c;
}

/** Run a census to the end in one go (for tests and small ranges). */
export function runCensus(map: GeneralisedMap, from: number, to: number, options?: { maxSteps?: number; maxValue?: number }): Census {
  const c = startCensus(map, from, to, options);
  while (censusRunning(c)) advanceCensus(c, 10_000);
  return c;
}

/** A small seeded pseudorandom generator (mulberry32), for reproducible samples. */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Average change in ln n per odd step of the map n ↦ (qn + 1)/2ᵛ (all halvings taken at once), over
 * the odd steps of real orbits: starts are odd numbers drawn from [lo, 2·lo), each run for `steps` odd
 * steps or until it drops below 2 or passes 2⁹⁰. The coin-flip model predicts ln(q/4).
 */
export function measuredDrift(q: number, { starts = 200, steps = 60, lo = 1e6, seed = 1 }: { starts?: number; steps?: number; lo?: number; seed?: number } = {}): { mean: number; samples: number } {
  const rand = mulberry32(seed);
  const Q = BigInt(q);
  const cap = ONE << BigInt(90);
  let sum = 0;
  let samples = 0;
  for (let s = 0; s < starts; s++) {
    let x = BigInt(Math.floor(lo + rand() * lo)) | ONE;
    for (let k = 0; k < steps; k++) {
      const before = x;
      x = Q * x + ONE;
      while ((x & ONE) === ZERO) x >>= ONE;
      sum += Math.log(Number(x) / Number(before));
      samples++;
      if (x < BigInt(2) || x > cap) break;
    }
  }
  return { mean: samples ? sum / samples : 0, samples };
}

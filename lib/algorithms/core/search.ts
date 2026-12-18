/**
 * Searching a sorted array: linear search, binary search and three classic broken binary searches,
 * and interpolation search. Every search returns its probes, so a demo can replay it, and gives up
 * after a cap so a broken search that loops for ever still returns.
 */

export interface Probe {
  lo: number;
  hi: number;
  mid: number;
  /** Sign of (a[mid] − target): −1 too small, 0 found, 1 too big. */
  cmp: -1 | 0 | 1;
}

export interface SearchResult {
  /** Index found, or −1. */
  index: number;
  probes: Probe[];
  /** 'loop' if the search was still going at the cap (it would never stop). */
  outcome: 'found' | 'absent' | 'loop';
}

const sign = (v: number): -1 | 0 | 1 => (v < 0 ? -1 : v > 0 ? 1 : 0);

export function linearSearch(a: readonly number[], target: number): SearchResult {
  const probes: Probe[] = [];
  for (let i = 0; i < a.length; i++) {
    const cmp = sign(a[i] - target);
    probes.push({ lo: i, hi: a.length - 1, mid: i, cmp });
    if (cmp === 0) return { index: i, probes, outcome: 'found' };
  }
  return { index: -1, probes, outcome: 'absent' };
}

export type BinaryVariant = 'correct' | 'hi-equals-mid' | 'lo-equals-mid' | 'strict-loop';

export const BINARY_VARIANTS: readonly { value: BinaryVariant; label: string; code: string[] }[] = [
  {
    value: 'correct',
    label: 'Correct',
    code: ['lo ← 0; hi ← n − 1', 'while lo ≤ hi:', '  mid ← ⌊(lo + hi)/2⌋', '  if a[mid] = t: return mid', '  if a[mid] < t: lo ← mid + 1', '  else: hi ← mid − 1', 'return not found'],
  },
  {
    value: 'hi-equals-mid',
    label: 'hi ← mid',
    code: ['lo ← 0; hi ← n − 1', 'while lo ≤ hi:', '  mid ← ⌊(lo + hi)/2⌋', '  if a[mid] = t: return mid', '  if a[mid] < t: lo ← mid + 1', '  else: hi ← mid', 'return not found'],
  },
  {
    value: 'lo-equals-mid',
    label: 'lo ← mid',
    code: ['lo ← 0; hi ← n − 1', 'while lo ≤ hi:', '  mid ← ⌊(lo + hi)/2⌋', '  if a[mid] = t: return mid', '  if a[mid] < t: lo ← mid', '  else: hi ← mid − 1', 'return not found'],
  },
  {
    value: 'strict-loop',
    label: 'while lo < hi',
    code: ['lo ← 0; hi ← n − 1', 'while lo < hi:', '  mid ← ⌊(lo + hi)/2⌋', '  if a[mid] = t: return mid', '  if a[mid] < t: lo ← mid + 1', '  else: hi ← mid − 1', 'return not found'],
  },
];

/** Binary search on a sorted array, correct or with one of the classic bugs. */
export function binarySearch(a: readonly number[], target: number, variant: BinaryVariant = 'correct', cap = 4 * Math.ceil(Math.log2(a.length + 2)) + 8): SearchResult {
  const probes: Probe[] = [];
  let lo = 0;
  let hi = a.length - 1;
  while (variant === 'strict-loop' ? lo < hi : lo <= hi) {
    if (probes.length >= cap) return { index: -1, probes, outcome: 'loop' };
    const mid = Math.floor((lo + hi) / 2);
    const cmp = sign(a[mid] - target);
    probes.push({ lo, hi, mid, cmp });
    if (cmp === 0) return { index: mid, probes, outcome: 'found' };
    if (cmp < 0) lo = variant === 'lo-equals-mid' ? mid : mid + 1;
    else hi = variant === 'hi-equals-mid' ? mid : mid - 1;
  }
  return { index: -1, probes, outcome: 'absent' };
}

export interface VariantReport {
  /** Targets present in the array that the search failed to find. */
  missed: number[];
  /** Targets (present or absent) on which the search never stopped. */
  looped: number[];
  /** Targets on which it reported a wrong position. */
  wrong: number[];
  /** Total targets tried. */
  tried: number;
}

/**
 * Try a variant on every value in the array and on every gap between and around them (as
 * half-integers), and report how it went wrong.
 */
export function auditVariant(a: readonly number[], variant: BinaryVariant): VariantReport {
  const targets = new Set<number>();
  for (const v of a) {
    targets.add(v);
    targets.add(v - 0.5);
    targets.add(v + 0.5);
  }
  const report: VariantReport = { missed: [], looped: [], wrong: [], tried: targets.size };
  const present = new Set(a);
  for (const t of [...targets].sort((x, y) => x - y)) {
    const r = binarySearch(a, t, variant);
    if (r.outcome === 'loop') report.looped.push(t);
    else if (r.outcome === 'found' && a[r.index] !== t) report.wrong.push(t);
    else if (r.outcome === 'absent' && present.has(t)) report.missed.push(t);
  }
  return report;
}

/**
 * Interpolation search (Peterson, 1957): guess the position from where the target falls between the
 * end values, as you would open a dictionary near the back for a word starting with "w".
 */
export function interpolationSearch(a: readonly number[], target: number, cap = a.length + 2): SearchResult {
  const probes: Probe[] = [];
  let lo = 0;
  let hi = a.length - 1;
  while (lo <= hi && target >= a[lo] && target <= a[hi]) {
    if (probes.length >= cap) return { index: -1, probes, outcome: 'loop' };
    const span = a[hi] - a[lo];
    const mid = span === 0 ? lo : Math.min(hi, lo + Math.floor(((target - a[lo]) * (hi - lo)) / span));
    const cmp = sign(a[mid] - target);
    probes.push({ lo, hi, mid, cmp });
    if (cmp === 0) return { index: mid, probes, outcome: 'found' };
    if (cmp < 0) lo = mid + 1;
    else hi = mid - 1;
  }
  return { index: -1, probes, outcome: 'absent' };
}

/** A sorted array of n integers drawn from a distribution, for the interpolation race. */
export function sortedKeys(n: number, kind: 'uniform' | 'squares' | 'exponential', rng: () => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = rng();
    if (kind === 'uniform') out.push(Math.floor(u * n * 100));
    else if (kind === 'squares') out.push(Math.floor(u * u * n * 100));
    else out.push(Math.floor(Math.exp(u * 30)));
  }
  return out.sort((x, y) => x - y);
}

/**
 * Cached computations shared by the three demos of "Triangles, Curves and a Prize".
 * Everything here calls the tested library in lib/bsd/congruent.ts.
 */
import {
  congruentLData,
  scaleTriangle,
  searchTriangle,
  squarefreePart,
  tunnellCounts,
  tunnellVerdict,
  type FoundTriangle,
  type Triangle,
} from '@/lib/bsd/congruent';
import { formatQ, q, toNumber, type Q } from '@/lib/bsd/rational';
import type { LData } from '@/lib/langlands/lfunction';

export const DEFAULT_LIMIT = 120;

const searchCache = new Map<string, FoundTriangle | null>();

/** searchTriangle, remembered. */
export function cachedSearch(n: number, limit: number): FoundTriangle | null {
  const key = `${n}:${limit}`;
  if (!searchCache.has(key)) searchCache.set(key, searchTriangle(n, limit));
  return searchCache.get(key) ?? null;
}

const lCache = new Map<number, LData>();

/** L-series data for E_n, remembered (the L-function code caches its samples per object). */
export function cachedLData(n: number): LData {
  let data = lCache.get(n);
  if (!data) {
    data = congruentLData(n);
    lCache.set(n, data);
  }
  return data;
}

export type Status = 'found' | 'not-congruent' | 'predicted';

export interface NumberReport {
  n: number;
  /** n = core · k² with core squarefree. */
  core: number;
  k: number;
  A: number;
  B: number;
  status: Status;
  /** A triangle of area n (scaled up from the one for the core when k > 1), or null. */
  triangle: Triangle | null;
  /** The search result for the core. */
  found: FoundTriangle | null;
}

/** Everything the first demo shows about one whole number n ≥ 1. */
export function reportFor(n: number, limit: number): NumberReport {
  const { core, k } = squarefreePart(n);
  const { A, B } = tunnellCounts(core) as { A: number; B: number };
  const verdict = tunnellVerdict(n);
  const found = verdict === 'not-congruent' ? null : cachedSearch(core, limit);
  const triangle = found ? (k === 1 ? found.triangle : scaleTriangle(found.triangle, q(k))) : null;
  const status: Status = verdict === 'not-congruent' ? 'not-congruent' : found ? 'found' : 'predicted';
  return { n, core, k, A, B, status, triangle, found };
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A short decimal for a label: 4 significant figures, or "1.20 × 10⁵" when very large or small. */
export function shortNumber(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  const sgn = x < 0 ? '−' : '';
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) {
    const e = Math.floor(Math.log10(a));
    const m = a / 10 ** e;
    const exp = (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');
    return `${sgn}${m.toFixed(2)} × 10${exp}`;
  }
  let s = a.toPrecision(4);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return sgn + s;
}

/** A side for a canvas label: the exact fraction if it is short, otherwise a decimal. */
export function sideLabel(v: Q): string {
  const exact = formatQ(v);
  return exact.length <= 12 ? exact : `≈ ${shortNumber(toNumber(v))}`;
}

/** Total digits in the numerator and denominator of a fraction. */
export function digitsOf(v: Q): number {
  const s = (n: bigint) => (n < BigInt(0) ? -n : n).toString().length;
  return s(v.num) + s(v.den);
}

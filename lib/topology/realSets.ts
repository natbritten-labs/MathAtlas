/**
 * Subsets of the real line built from finitely many intervals and points, with their interior,
 * closure and boundary in the usual topology. One extra kind of set, the rational numbers in an
 * interval, is handled separately: its interior is empty and its closure is the whole interval.
 */

export interface Interval {
  lo: number;
  hi: number;
  /** Whether each endpoint belongs to the interval. A point is lo = hi with both closed. */
  loClosed: boolean;
  hiClosed: boolean;
}

export type RealSet =
  | { kind: 'intervals'; parts: Interval[] }
  /** The rationals in [lo, hi]. */
  | { kind: 'rationals'; lo: number; hi: number };

const isEmpty = (i: Interval) => i.lo > i.hi || (i.lo === i.hi && !(i.loClosed && i.hiClosed));

/** Sort and merge overlapping or touching intervals into a disjoint union. */
export function normalise(parts: Interval[]): Interval[] {
  const sorted = parts.filter((i) => !isEmpty(i)).map((i) => ({ ...i })).sort((a, b) => a.lo - b.lo || Number(b.loClosed) - Number(a.loClosed));
  const out: Interval[] = [];
  for (const i of sorted) {
    const last = out[out.length - 1];
    // Merge when they overlap, or touch at a point that one of them contains.
    if (last && (i.lo < last.hi || (i.lo === last.hi && (last.hiClosed || i.loClosed)))) {
      if (i.hi > last.hi) {
        last.hi = i.hi;
        last.hiClosed = i.hiClosed;
      } else if (i.hi === last.hi) last.hiClosed = last.hiClosed || i.hiClosed;
      if (i.lo === last.lo) last.loClosed = last.loClosed || i.loClosed;
    } else out.push(i);
  }
  return out;
}

export function interior(set: RealSet): Interval[] {
  if (set.kind === 'rationals') return [];
  return normalise(set.parts)
    .filter((i) => i.lo < i.hi)
    .map((i) => ({ lo: i.lo, hi: i.hi, loClosed: false, hiClosed: false }));
}

export function closure(set: RealSet): Interval[] {
  if (set.kind === 'rationals') return set.lo <= set.hi ? [{ lo: set.lo, hi: set.hi, loClosed: true, hiClosed: true }] : [];
  return normalise(set.parts.filter((i) => !isEmpty(i)).map((i) => ({ lo: i.lo, hi: i.hi, loClosed: true, hiClosed: true })));
}

/** Boundary: closure minus interior. Returned as intervals (for a finite union these are points). */
export function boundary(set: RealSet): Interval[] {
  const cl = closure(set);
  if (set.kind === 'rationals') return cl;
  const int = interior(set);
  // For a finite union of intervals and points the boundary is a finite set of endpoints: those in
  // the closure but not in the interior.
  const points = new Set<number>();
  for (const c of set.parts) {
    for (const x of [c.lo, c.hi]) if (contains(cl, x) && !contains(int, x)) points.add(x);
  }
  return [...points].sort((a, b) => a - b).map((x) => ({ lo: x, hi: x, loClosed: true, hiClosed: true }));
}

export function contains(parts: Interval[], x: number): boolean {
  return parts.some((i) => (i.lo < x || (i.lo === x && i.loClosed)) && (x < i.hi || (x === i.hi && i.hiClosed)));
}

export const isOpen = (set: RealSet) => set.kind === 'intervals' && sameSet(normalise(set.parts), interior(set));
export const isClosed = (set: RealSet) => set.kind === 'intervals' && sameSet(normalise(set.parts), closure(set));

function sameSet(a: Interval[], b: Interval[]): boolean {
  const x = normalise(a);
  const y = normalise(b);
  return x.length === y.length && x.every((i, k) => i.lo === y[k].lo && i.hi === y[k].hi && i.loClosed === y[k].loClosed && i.hiClosed === y[k].hiClosed);
}

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''));

/** "[0, 1) ∪ {2}" */
export function describe(parts: Interval[]): string {
  const n = normalise(parts);
  if (!n.length) return '∅';
  return n.map((i) => (i.lo === i.hi ? `{${fmt(i.lo)}}` : `${i.loClosed ? '[' : '('}${fmt(i.lo)}, ${fmt(i.hi)}${i.hiClosed ? ']' : ')'}`)).join(' ∪ ');
}

export function describeSet(set: RealSet): string {
  return set.kind === 'rationals' ? `ℚ ∩ [${fmt(set.lo)}, ${fmt(set.hi)}]` : describe(set.parts);
}

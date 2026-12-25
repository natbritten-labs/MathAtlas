import { useMemo } from 'react';
import { CurveError, traceTopology, type CurveTopology, type SpecialKind } from '@/lib/algebraic-geometry/curve';
import { degree, type Poly } from '@/lib/algebraic-geometry/poly';
import { listing, words } from './kit';

/** Traces a curve, turning a refusal into a message instead of a crash. */
export function traceOrSay(p: Poly): { c: CurveTopology | null; message: string | null } {
  try {
    return { c: traceTopology(p), message: null };
  } catch (e) {
    if (e instanceof CurveError) return { c: null, message: e.message };
    throw e;
  }
}
/** A square such as (x − y)² has the same points as x − y, so repeated factors are followed once. */
export const REPEATED = 'The equation has a repeated factor. It is drawn and counted once.';
export const hasRepeats = (p: Poly, c: CurveTopology | null) => !!c && degree(c.reduced) < degree(p);
export const useCurve = (p: Poly) => useMemo(() => traceOrSay(p), [p]);

/** "one closed loop and two pieces that run off to infinity" */
export function pieceText(c: Pick<CurveTopology, 'closed' | 'unbounded' | 'isolated'>): string {
  const parts = [
    ...(c.closed ? [words(c.closed, 'closed loop')] : []),
    ...(c.unbounded ? [c.unbounded === 1 ? 'one piece that runs off to infinity' : words(c.unbounded, 'piece', 'pieces that run off to infinity')] : []),
    ...(c.isolated ? [words(c.isolated, 'isolated point')] : []),
  ];
  return parts.length ? listing(parts) : 'no real points at all';
}
const NAMES: Record<SpecialKind, [string, string]> = {
  node: ['crossing', 'crossings'],
  isolated: ['isolated point', 'isolated points'],
  cusp: ['cusp', 'cusps'],
  tacnode: ['place where two branches touch', 'places where two branches touch'],
  other: ['singular point of a less simple kind', 'singular points of a less simple kind'],
};
export const kindText = (k: SpecialKind, n: number) => words(n, ...NAMES[k]);
export function singularText(c: CurveTopology): string {
  const kinds = (Object.keys(NAMES) as SpecialKind[]).map((k) => [k, c.singular.filter((s) => s.kind === k).length] as const).filter(([, n]) => n);
  return listing(kinds.map(([k, n]) => kindText(k, n)));
}

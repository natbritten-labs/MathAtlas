/**
 * A coast of lamps: the rational points of an elliptic curve, found from one another by chords and tangents.
 *
 * The shoreline is the real curve in coordinates that make it symmetric: with Y = y + (a₁x + a₃)/2 the equation
 * becomes Y² = x³ + (b₂/4)x² + (b₄/2)x + b₆/4, and −P is the mirror image of P across the line Y = 0. A lamp is a
 * rational point, kept as exact fractions. Every lamp here is either a stored generator, a torsion point, or the
 * result of a beam between two lamps that were lit before it; nothing is placed by hand.
 */

import { addPoints, combination, invariants, negate, type Curve, type RPoint } from './curve';
import { getEntry } from './catalogue';
import { chordThird, type ChordStep } from './group-law';
import { add, mul, naiveHeight, q, toNumber, type Q } from './rational';
import { torsionPoints } from './torsion';

/** A rational point that is not the one at infinity */
export type Place = NonNullable<RPoint>;

/** The height Y = y + (a₁x + a₃)/2 of a point over the middle line, exactly */
export function overMiddle(E: Curve, P: Place): Q {
  return add(P.y, mul(q(1, 2), add(mul(q(E.a1), P.x), q(E.a3))));
}

/** Where a lamp stands on the symmetric curve, in decimals for drawing */
export function standsAt(E: Curve, P: Place): { x: number; y: number } {
  return { x: toNumber(P.x), y: toNumber(overMiddle(E, P)) };
}

/** x³ + (b₂/4)x² + (b₄/2)x + b₆/4, which is Y² on the shoreline, positive on land and negative at sea where Y = 0 */
export function shoreCubic(E: Curve): [number, number, number, number] {
  const { b2, b4, b6 } = invariants(E);
  return [1, b2 / 4, b4 / 2, b6 / 4];
}

/** A name for a place that no other place has */
export const keyOf = (P: Place) => `${P.x.num}/${P.x.den} ${P.y.num}/${P.y.den}`;

export interface Found {
  at: Place;
  /** The two lamps whose beam found it, or null for a lamp to start from */
  from: [Place, Place] | null;
}

/** Every rational point but the one at infinity, for a curve of rank 0: a theorem, not a search */
export function allLamps(label: string): Place[] {
  const entry = getEntry(label);
  if (entry.rank !== 0) throw new Error(`${label} has endless lamps`);
  return torsionPoints(entry.curve).flatMap(({ point }) => (point ? [point] : []));
}

const nameOf = (v: readonly number[]) => v.join();
const turned = (v: readonly number[]) => v.map((n) => (n ? -n : 0));
/** One of v and −v, always the same one */
const upright = (v: readonly number[]) => ((v.find((n) => n !== 0) ?? 1) < 0 ? turned(v) : [...v]);

/**
 * The lamps that beams light one after another, `many` of them, on a curve of rank 1 or more without torsion. A lamp and its mirror image
 * count as one, since each is found with the other. `start` gives the first lamps as combinations of the generators.
 * Lamps with short fractions come first. For each, the beam is sent between two lit lamps as near as can be.
 */
export function chainOfLamps(label: string, many: number, start?: number[][]): Found[] {
  const { curve: E, generators, rank } = getEntry(label);
  if (rank === 0) throw new Error(`${label} has only a few lamps`);
  const first = start ?? generators.map((_, i) => generators.map((__, j) => (i === j ? 1 : 0)));
  // All combinations with coefficients up to `wide`, each from its neighbour by one addition
  const wide = Math.ceil(((2 * many + 3 * first.length + 3) ** (1 / rank) + (rank === 1 ? 1 : 2)) / 2);
  const points = new Map<string, { v: number[]; at: Place; size: number; x: number }>();
  const along = (v: number[], P: RPoint) => {
    const i = v.length;
    if (i === rank) {
      if (P && nameOf(upright(v)) === nameOf(v)) points.set(nameOf(v), { v, at: P, size: naiveHeight(P.x), x: toNumber(P.x) });
      return;
    }
    let R = addPoints(E, P, combination(E, [-wide], [generators[i]]));
    for (let n = -wide; n <= wide; n++) {
      if (i > 0 || n >= 0) along([...v, n], R);
      R = addPoints(E, R, generators[i]);
    }
  };
  along([], null);
  const pointOf = (v: readonly number[]): Place => {
    const up = upright(v);
    const P = points.get(nameOf(up))!.at;
    return nameOf(up) === nameOf(v) ? P : negate(E, P)!;
  };
  const lit = new Map<string, number[]>();
  const found: Found[] = first.map((v) => { lit.set(nameOf(upright(v)), upright(v)); return { at: pointOf(v), from: null }; });
  const waiting = [...points.values()].filter(({ v }) => !lit.has(nameOf(v))).sort((a, b) => a.size - b.size);
  while (found.length < many) {
    let best: { a: number[]; b: number[]; far: number } | null = null;
    let which = -1;
    for (let k = 0; k < waiting.length && !best; k++) {
      const { v } = waiting[k];
      for (const up of lit.values()) {
        for (const a of [up, turned(up)]) {
          const b = v.map((n, i) => n - a[i]);
          const other = nameOf(upright(b));
          if (!lit.has(other)) continue;
          const tangent = nameOf(a) === nameOf(b);
          const far = Math.max(points.get(nameOf(up))!.x, points.get(other)!.x) + (tangent ? 1e6 : 0);
          if (!best || far < best.far) { best = { a, b, far }; which = k; }
        }
      }
    }
    if (!best) break;
    const [{ v, at }] = waiting.splice(which, 1);
    lit.set(nameOf(v), v);
    found.push({ at, from: [pointOf(best.a), pointOf(best.b)] });
  }
  return found;
}

/** Send a beam from one lamp through another, or along the shore's own direction where both are the same lamp */
export function sendBeam(label: string, from: Place, through: Place): ChordStep {
  return chordThird(getEntry(label).curve, from, through);
}

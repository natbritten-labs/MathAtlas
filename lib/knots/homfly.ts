/**
 * The HOMFLY-PT polynomial, from the skein relation
 *
 *     v⁻¹·P(L₊) − v·P(L₋) = z·P(L₀),     P(unknot) = 1,
 *
 * which is KnotInfo's convention (the right-handed trefoil has P = 2v² − v⁴ + v²z²).
 *
 * The algorithm is the classical one that proves P is well defined. Choose a starting point on each
 * component and walk the components in order. If every crossing is first met on its over-strand, the
 * diagram is "descending": each component lies above the later ones and above itself further along,
 * so it is an unlink of c components, with P = ((v⁻¹ − v)/z)^(c−1). Otherwise, at the first crossing
 * met from below, the skein relation trades the diagram for the one with that crossing switched (one
 * step nearer descending) and the one with it smoothed (one crossing fewer). Kinks are removed first,
 * since P does not change under the first Reidemeister move. The cost grows like 2ⁿ in the worst case,
 * so the function refuses diagrams over `MAX_HOMFLY_CROSSINGS`.
 */
import { type Diagram, components, edgeEnds, overInPos, switchCrossings } from './diagram';
import { r1Remove, r1Sites, smooth } from './moves';
import { type Laurent2, add2, l2, monomial2, mul2 } from './poly';

export const MAX_HOMFLY_CROSSINGS = 16;

/** δ = (v⁻¹ − v)/z, the value of a two-component unlink. Exponent pairs are [v, z]. */
const DELTA: Laurent2 = l2([
  [-1, -1, 1],
  [1, -1, -1],
]);

function unlink(c: number): Laurent2 {
  let p: Laurent2 = monomial2(0, 0);
  for (let i = 1; i < c; i++) p = mul2(p, DELTA);
  return p;
}

/** The first crossing met from below when walking the components in order, or −1 if descending. */
function firstBadCrossing(d: Diagram): number {
  const { head } = edgeEnds(d);
  const seen = new Set<number>();
  for (const comp of components(d)) {
    for (const e of comp) {
      const [i, p] = head.get(e)!;
      if (seen.has(i)) continue;
      seen.add(i);
      if (p !== overInPos(d.sign[i])) return i;
    }
  }
  return -1;
}

/**
 * `fresh` diagrams (the input, and smoothings) may be tidied, which relabels them; a switched diagram
 * must keep its labels so the walk, and so the progress towards descending, is unchanged.
 */
function homflyRec(d: Diagram, depth: number, fresh: boolean): Laurent2 {
  let cur = d;
  if (fresh) for (let k = r1Sites(cur); k.length; k = r1Sites(cur)) cur = r1Remove(cur, k[0]);
  const bad = firstBadCrossing(cur);
  if (bad < 0) return unlink(components(cur).length + cur.loops);
  if (depth > 2 * MAX_HOMFLY_CROSSINGS + 2) throw new Error('HOMFLY recursion did not terminate.');
  const switched = homflyRec(switchCrossings(cur, [bad]), depth + 1, false);
  const smoothed = homflyRec(smooth(cur, bad), depth + 1, true);
  // L+ : P(L+) = v²·P(L−) + v·z·P(L0).   L− : P(L−) = v⁻²·P(L+) − v⁻¹·z·P(L0).
  return cur.sign[bad] === 1
    ? add2(mul2(monomial2(2, 0), switched), mul2(monomial2(1, 1), smoothed))
    : add2(mul2(monomial2(-2, 0), switched), mul2(monomial2(-1, 1, -1), smoothed));
}

/** HOMFLY-PT polynomial in v and z (exponent pairs [v, z]). */
export function homfly(d: Diagram): Laurent2 {
  if (d.x.length > MAX_HOMFLY_CROSSINGS) throw new Error(`HOMFLY-PT is computed for up to ${MAX_HOMFLY_CROSSINGS} crossings.`);
  return homflyRec(d, 0, true);
}

/**
 * Parses KnotInfo's HOMFLY vector [zmin/2, zmax/2, [vmin/2, vmax/2, coeffs…], …]: entry k is the
 * coefficient of z^(2(zmin/2 + k)), a polynomial in v² listed from v^(2·vmin/2).
 */
export function parseKnotInfoHomfly(text: string): Laurent2 {
  const v = JSON.parse(text) as (number | number[])[];
  const zmin = v[0] as number;
  const terms: [number, number, number][] = [];
  v.slice(2).forEach((entry, k) => {
    const e = entry as number[];
    const vmin = e[0];
    e.slice(2).forEach((c, j) => {
      if (c !== 0) terms.push([2 * (vmin + j), 2 * (zmin + k), c]);
    });
  });
  return l2(terms);
}

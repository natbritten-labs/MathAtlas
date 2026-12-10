/**
 * The HOMFLY-PT polynomial contains the Jones and Conway polynomials. In KnotInfo's convention
 * (v⁻¹P(L₊) − vP(L₋) = zP(L₀), see ./homfly):
 *
 *  - v = t, z = t^½ − t^−½ turns the relation into t⁻¹V(L₊) − tV(L₋) = (t^½ − t^−½)V(L₀), Jones's;
 *  - v = 1 turns it into ∇(L₊) − ∇(L₋) = z∇(L₀), Conway's.
 *
 * Both have the same value on the unknot, so the substitutions give V and ∇. The tests check this for
 * every knot in the table.
 */
import { type Laurent, type Laurent2, ZERO, add, divideExponents, lp, mono, mul, terms2 } from './poly';

/** P(v = t, z = t^½ − t^−½): the Jones polynomial (in t; in t^½ first, then halved). */
export function homflyToJones(P: Laurent2): Laurent {
  // Work in s = t^½: v = s², z = s − s⁻¹.
  const zs = lp(-1, [-1, 0, 1]);
  let out = ZERO;
  for (const [a, b, c] of terms2(P)) {
    let term = mono(2 * a, c);
    if (b >= 0) for (let k = 0; k < b; k++) term = mul(term, zs);
    else throw new Error('Negative powers of z do not occur for knots.');
    out = add(out, term);
  }
  return divideExponents(out, 2);
}

/** P(v = 1, z): Conway's polynomial, coefficients of z⁰, z¹, z², …. */
export function homflyToConway(P: Laurent2): number[] {
  const c: number[] = [];
  for (const [, b, k] of terms2(P)) {
    if (b < 0) throw new Error('Negative powers of z do not occur for knots.');
    while (c.length <= b) c.push(0);
    c[b] += k;
  }
  while (c.length > 1 && c[c.length - 1] === 0) c.pop();
  return c.length ? c : [0];
}


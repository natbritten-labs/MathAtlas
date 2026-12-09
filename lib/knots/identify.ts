/**
 * Naming the knot on screen: compute its invariants from the diagram and look them up in the table.
 *
 * The Jones and Alexander polynomials together separate every prime knot up to 12 crossings from
 * every other except for a few mutant-like coincidences, and the mirror image is matched by
 * replacing t with 1/t in the Jones polynomial. A match is evidence, not proof: a knot with more than
 * 12 crossings, or a composite knot, can share these invariants with a table knot. The answer says so.
 */
import { alexanderPolynomial } from './alexander';
import { jones } from './bracket';
import { type Diagram, componentCount } from './diagram';
import { type Laurent, equals, substitutePower } from './poly';
import type { KnotRecord } from './table';

export interface Identification {
  jones: Laurent;
  alexander: number[];
  /** Table knots matching both invariants, with whether the match is to the mirror image. */
  matches: { knot: KnotRecord; mirror: boolean }[];
  unknotCandidate: boolean;
}

export function identify(d: Diagram, table: readonly KnotRecord[]): Identification {
  if (componentCount(d) !== 1) throw new Error('Identification works for knots (one component).');
  const J = jones(d);
  const A = alexanderPolynomial(d);
  const Jm = substitutePower(J, -1);
  const matches: { knot: KnotRecord; mirror: boolean }[] = [];
  for (const k of table) {
    if (k.alexander.length !== A.length || k.alexander.some((c, i) => c !== A[i])) continue;
    if (equals(k.jones, J)) matches.push({ knot: k, mirror: false });
    else if (equals(k.jones, Jm)) matches.push({ knot: k, mirror: true });
  }
  return { jones: J, alexander: A, matches, unknotCandidate: J.c.length === 1 && J.low === 0 && J.c[0] === 1 };
}

/** A short description of an identification, e.g. "5₂ (mirror image)". */
export function describeMatch(m: { knot: KnotRecord; mirror: boolean }, pretty: (name: string) => string): string {
  const amph = m.knot.symmetry.includes('amphicheiral');
  return m.mirror && !amph ? `the mirror image of ${pretty(m.knot.name)}` : pretty(m.knot.name);
}

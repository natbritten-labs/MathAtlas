import type { Poly } from './poly';
import { polyDivide, polyMul } from './poly';

/** Dice as polynomials: a face with v spots is the term z^v, and throwing two dice multiplies them. */

/** The polynomial that divides z^n − 1 and no smaller one of its kind. */
export function cyclotomic(n: number): bigint[] {
  let p: bigint[] = Array.from({ length: n + 1 }, (_, i) => BigInt(i === 0 ? -1 : i === n ? 1 : 0));
  for (let d = 1; d < n; d++) if (n % d === 0) p = polyDivide(p, cyclotomic(d))!;
  return p;
}

/** The factors of an ordinary die with n sides, z + z² + … + zⁿ: z itself, and one for every divisor of n above 1. */
export const dieFactors = (sides: number): bigint[][] => [
  [BigInt(0), BigInt(1)],
  ...Array.from({ length: sides - 1 }, (_, i) => i + 2).filter((d) => sides % d === 0).map(cyclotomic),
];

export const product = (factors: readonly Poly[]): bigint[] => factors.reduce<bigint[]>((p, f) => polyMul(p, f), [BigInt(1)]);

export type Die = { ok: true; faces: number[] } | { ok: false; why: 'negative' | 'sides'; sides: number };

/** The faces of the die that a polynomial describes, if it describes one with this many sides. */
export function readDie(p: Poly, sides: number): Die {
  const total = Number(p.reduce((s, c) => s + c, BigInt(0)));
  if (total !== sides) return { ok: false, why: 'sides', sides: total };
  if (p.some((c) => c < BigInt(0))) return { ok: false, why: 'negative', sides: total };
  return { ok: true, faces: p.flatMap((c, v) => new Array<number>(Number(c)).fill(v)) };
}

/** Every pair of dice with this many sides, and at least one spot on each face, whose sums behave like two ordinary dice. */
export function lookalikes(sides: number): [number[], number[]][] {
  const factors = dieFactors(sides);
  const out = new Map<string, [number[], number[]]>();
  // Each factor occurs twice in the product; choose how many of them the first die takes.
  const go = (i: number, mine: Poly[], theirs: Poly[]) => {
    if (i === factors.length) {
      const [a, b] = [readDie(product(mine), sides), readDie(product(theirs), sides)];
      if (!a.ok || !b.ok || a.faces[0] < 1 || b.faces[0] < 1) return;
      const pair = [a.faces, b.faces].sort((x, y) => x[sides - 1] - y[sides - 1] || x.join().localeCompare(y.join())) as [number[], number[]];
      out.set(pair.join('|'), pair);
      return;
    }
    for (let k = 0; k <= 2; k++) go(i + 1, [...mine, ...new Array<Poly>(k).fill(factors[i])], [...theirs, ...new Array<Poly>(2 - k).fill(factors[i])]);
  };
  go(0, [], []);
  return [...out.values()];
}

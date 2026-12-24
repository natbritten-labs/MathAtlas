/**
 * The graphs of Heule and Przybocki, "From two heptagrams to a 449-vertex 5-chromatic unit-distance graph"
 * (arXiv:2611.28518, November 2026), grown here from their published rule. No vertex data is copied.
 *
 * Points are complex numbers (c0 + c1 ξ + … + c11 ξ¹¹)/7 with whole c's and ξ = e^(iπ/21), so a pair is one
 * apart exactly when d · conj(d) = 49 for the difference d of their numerators.
 */
import { nearUnitPairs, type PlaneGraph } from './graph';

const DEGREE = 12;
const ORDER = 42;
export type Cyc = readonly number[];

/** ξ^12 = −ξ^11 + ξ^9 + ξ^8 − ξ^6 + ξ^4 + ξ^3 − ξ − 1, because Φ₄₂(ξ) = 0. */
const REDUCE = [-1, -1, 0, 1, 1, 0, -1, 0, 1, 1, 0, -1];

const POWERS: number[][] = (() => {
  const out = [[1, ...Array<number>(DEGREE - 1).fill(0)]];
  for (let k = 1; k < ORDER; k++) {
    const p = out[k - 1];
    const top = p[DEGREE - 1];
    out.push(REDUCE.map((r, i) => (i ? p[i - 1] : 0) + top * r));
  }
  return out;
})();

const combine = (terms: readonly (readonly [number, number])[]): number[] => {
  const out = Array<number>(DEGREE).fill(0);
  for (const [k, c] of terms) {
    const p = POWERS[((k % ORDER) + ORDER) % ORDER];
    for (let i = 0; i < DEGREE; i++) out[i] += c * p[i];
  }
  return out;
};
const plus = (a: Cyc, b: Cyc): number[] => a.map((x, i) => x + b[i]);
const minus = (a: Cyc, b: Cyc): number[] => a.map((x, i) => x - b[i]);
const conj = (a: Cyc): number[] => combine(a.map((c, i) => [-i, c] as const));
const turn = (a: Cyc, k: number): number[] => combine(a.map((c, i) => [i + k, c] as const));
const times = (a: Cyc, b: Cyc): number[] => {
  const terms: [number, number][] = [];
  a.forEach((x, i) => x && b.forEach((y, j) => y && terms.push([i + j, x * y])));
  return combine(terms);
};
const COS = Array.from({ length: DEGREE }, (_, i) => Math.cos((Math.PI * i) / 21));
const SIN = Array.from({ length: DEGREE }, (_, i) => Math.sin((Math.PI * i) / 21));
export const realPart = (a: Cyc): number => a.reduce((s, c, i) => s + c * COS[i], 0) / 7;
export const imagPart = (a: Cyc): number => a.reduce((s, c, i) => s + c * SIN[i], 0) / 7;

/** Is the difference of two points exactly one long? */
export function exactlyUnit(a: Cyc, b: Cyc): boolean {
  const d = minus(a, b);
  return times(d, conj(d)).every((c, i) => c === (i ? 0 : 49));
}

/** 7/(1 − ω) for ω = ξ^(6m), a seventh root of unity: a whole combination of powers of ω. */
const sevenOver = (m: number): number[] => combine(Array.from({ length: 7 }, (_, j) => [6 * m * j, 6 - j] as const));

/**
 * A regular star heptagon {7/m} with unit sides about the origin, one corner at angle π·a/21.
 * A corner p satisfies p(1 − ω) = a unit vector, where ω turns by 2πm/7, so p = that vector / (1 − ω).
 */
function star(m: number, a: number): number[][] {
  // 1/(1 − ω) = e^(iπ/2 − iπm/7) / (2 sin(πm/7)), so the unit vector must be e^(i(πa/21 − π/2 + πm/7)).
  // Doubling the quarter turn keeps everything in the field: the angles used here make the exponent whole.
  const exponent = a - 10.5 + 3 * m;
  if (!Number.isInteger(exponent)) throw new Error('that corner is outside the field');
  const corner = times(combine([[exponent, 1]]), sevenOver(m));
  return Array.from({ length: 7 }, (_, j) => turn(corner, 6 * j));
}

/** Haugland's 21-point graph (arXiv:2608.04542): a unit heptagon and two unit heptagrams joined by seven triangles. */
export const heptagon = (): number[][] => star(1, 10.5);
export const heptagram2 = (): number[][] => star(2, 3.5);
export const heptagram3 = (): number[][] => star(3, 17.5);
export const haugland = (): number[][] => [...heptagon(), ...heptagram2(), ...heptagram3()];

const key = (a: Cyc): string => a.join(',');

/** The 84 directions of the edges of Haugland's graph, and their mirror images. */
export function directions(): number[][] {
  const H = haugland();
  const out = new Map<string, number[]>();
  for (const a of H)
    for (const b of H)
      if (a !== b && exactlyUnit(a, b)) {
        const d = minus(b, a);
        for (const u of [d, conj(d)]) out.set(key(u), u);
      }
  return [...out.values()];
}

/** Grow the seed: at each step add, all at once, the points that would touch the most points already there. */
export class HeptagramGrowth {
  readonly points: number[][] = [];
  readonly born: number[] = [];
  private readonly present = new Set<string>();
  private readonly touching = new Map<string, { point: number[]; count: number }>();
  private readonly D = directions();
  step = 0;

  constructor() {
    this.arrive([...heptagram2(), ...heptagram3()]);
  }

  private arrive(fresh: number[][]) {
    for (const p of fresh) {
      this.points.push(p);
      this.born.push(this.step);
      this.present.add(key(p));
      this.touching.delete(key(p));
    }
    for (const p of fresh)
      for (const d of this.D) {
        const q = plus(p, d);
        const k = key(q);
        if (this.present.has(k)) continue;
        const known = this.touching.get(k);
        if (known) known.count++;
        else this.touching.set(k, { point: q, count: 1 });
      }
  }

  /** Returns how many old points each newcomer touches. */
  grow(): number {
    let most = 0;
    for (const { count } of this.touching.values()) most = Math.max(most, count);
    this.step++;
    this.arrive([...this.touching.values()].filter((c) => c.count === most).map((c) => c.point));
    return most;
  }
}

export function graphOfCyc(points: readonly Cyc[]): PlaneGraph {
  const xs = Float64Array.from(points, realPart);
  const ys = Float64Array.from(points, imagPart);
  return { n: points.length, xs, ys, edges: nearUnitPairs(xs, ys).filter(([a, b]) => exactlyUnit(points[a], points[b])) };
}

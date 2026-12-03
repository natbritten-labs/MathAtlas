/**
 * Dehn surgery on knots in S³: drill out a thickened knot and glue the solid torus back so that its
 * meridian disc has its rim on the curve p μ + q λ of the boundary torus.
 *
 * Conventions.
 *   - μ, the meridian, is a small loop round the knot, oriented so that it links the knot +1 times
 *     (right-hand rule about the knot’s direction). λ, the longitude, runs once along the knot and
 *     links it 0 times (it bounds a surface in the complement).
 *   - p/q surgery kills p μ + q λ, so π₁ of the result is π₁(complement) / ⟨⟨μᵖ λ^q⟩⟩, and H₁ is ℤ/|p|
 *     for every knot, because μ generates H₁ of the complement and λ is zero there.
 *   - 1/0 surgery (p = ±1, q = 0) glues the solid torus straight back: S³ again.
 *
 * The unknot. Its complement is a solid torus in which λ bounds a disc and μ runs along the core, so
 * π₁ = ⟨x⟩ with μ = x and λ = 1, and p/q surgery gives ⟨x | xᵖ⟩. In the gluing convention of
 * `lens.ts` (meridian to p·longitude + q·meridian of the complementary solid torus) this is L(p, q).
 * (Keeping track of orientation, some books get L(p, −q), the mirror image; unoriented, they agree.)
 *
 * Torus knots T(r, s), drawn on a standard torus winding s times the long way and r times round the
 * tube, with gcd(r, s) = 1. The complement is two solid tori glued along an annulus, and van Kampen
 * gives π₁ = ⟨x, y | xʳ = yˢ⟩, where x and y are the cores (x is the core of the solid torus the knot
 * winds r times round). Derivation of the peripheral curves:
 *   - Abelianising, rX = sY in ℤ forces x ↦ s t, y ↦ r t, where t generates H₁ = ℤ and is the class
 *     of μ. Pick integers c, d with c s + d r = 1; then μ = xᶜ yᵈ (the choice of c, d does not matter:
 *     changing them multiplies by a power of xʳ y⁻ˢ = 1, using that xʳ is central).
 *   - A curve on the torus parallel to the knot (the torus framing) is a regular fibre of the Seifert
 *     fibration, homotopic to xʳ. For the positive (right-handed) torus knot it links the knot +rs
 *     times, so in homology on the boundary torus it is λ + rs μ, giving λ = xʳ μ^(−rs). It commutes
 *     with μ because xʳ is central, and it abelianises to rs − rs = 0, as a longitude must.
 *   - The mirror image (left-handed) has the same complement with orientation reversed: μ ↦ μ⁻¹, λ ↦ λ.
 * Tests check the drawn knots against this (the torus push-off links the right-handed trefoil +6
 * times), and check the computed groups against known facts: +1 surgery on the right-handed trefoil
 * gives a group of order 120 (the Poincaré homology sphere), −1 surgery an infinite group (the
 * Brieskorn sphere Σ(2, 3, 7)), and rs ± 1 surgery a lens space (L. Moser, 1971).
 */
import { abelianise, enumerateCosets, reduce, type AbelianGroup, type Presentation, type Word } from './groups';
import { gcd, gluedName, mod } from './lens';

export type KnotId = 'unknot' | 'trefoil-right' | 'trefoil-left' | 'cinquefoil';

export interface Knot {
  id: KnotId;
  name: string;
  presentation: Presentation;
  meridian: Word;
  longitude: Word;
  /** [r, s] for a torus knot (r times round the tube, s times the long way); null for the unknot. */
  torus: [number, number] | null;
  /** +1 right-handed, −1 left-handed, 0 for the unknot. */
  handedness: 1 | -1 | 0;
}

const power = (w: readonly number[], n: number): Word => {
  const base = n >= 0 ? w : reduce([...w].reverse().map((x) => -x));
  const out: number[] = [];
  for (let i = 0; i < Math.abs(n); i++) out.push(...base);
  return reduce(out);
};

/** Integers c, d with c s + d r = 1 (extended Euclid), for gcd(r, s) = 1. */
function bezout(s: number, r: number): [number, number] {
  let [r0, r1] = [s, r];
  let [c0, c1] = [1, 0];
  let [d0, d1] = [0, 1];
  while (r1) {
    const t = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - t * r1];
    [c0, c1] = [c1, c0 - t * c1];
    [d0, d1] = [d1, d0 - t * d1];
  }
  return r0 < 0 ? [-c0, -d0] : [c0, d0];
}

/** The torus knot T(r, s) with its group ⟨x, y | xʳ = yˢ⟩, meridian and longitude. */
function torusKnot(r: number, s: number, handedness: 1 | -1, id: KnotId, name: string): Knot {
  const [c, d] = bezout(s, r);
  const x = [1];
  const y = [2];
  const mu = reduce([...power(x, c), ...power(y, d)]);
  const lambda = reduce([...power(x, r), ...power(mu, -r * s)]);
  return {
    id,
    name,
    presentation: { generators: ['x', 'y'], relators: [reduce([...power(x, r), ...power(y, -s)])] },
    meridian: handedness === 1 ? mu : power(mu, -1),
    longitude: lambda,
    torus: [r, s],
    handedness,
  };
}

export const KNOTS: Record<KnotId, Knot> = {
  unknot: { id: 'unknot', name: 'unknot', presentation: { generators: ['x'], relators: [] }, meridian: [1], longitude: [], torus: null, handedness: 0 },
  'trefoil-right': torusKnot(2, 3, 1, 'trefoil-right', 'right-handed trefoil'),
  'trefoil-left': torusKnot(2, 3, -1, 'trefoil-left', 'left-handed trefoil'),
  cinquefoil: torusKnot(2, 5, 1, 'cinquefoil', '(2, 5) torus knot'),
};

/** Whether p/q is a surgery coefficient: integers, not both zero, no common factor. */
export function isSlope(p: number, q: number): boolean {
  return Number.isInteger(p) && Number.isInteger(q) && (p !== 0 || q !== 0) && gcd(p, q) === 1;
}

/** π₁ of p/q surgery on the knot: the knot group with μᵖ λ^q added. Null for an invalid slope. */
export function surgeryPresentation(k: Knot, p: number, q: number): Presentation | null {
  if (!isSlope(p, q)) return null;
  const rel = reduce([...power(k.meridian, p), ...power(k.longitude, q)]);
  return { generators: [...k.presentation.generators], relators: [...k.presentation.relators, rel] };
}

/** H₁ of p/q surgery (always ℤ/|p|; ℤ for p = 0). Null for an invalid slope. */
export function surgeryHomology(k: Knot, p: number, q: number): AbelianGroup | null {
  const pres = surgeryPresentation(k, p, q);
  return pres ? abelianise(pres) : null;
}

/**
 * The order of π₁ of p/q surgery by coset enumeration, or null if it gave up after `maxCosets`
 * cosets (an infinite group, or a finite one too big for the cap), or for an invalid slope.
 */
export function surgeryOrder(k: Knot, p: number, q: number, maxCosets = 60_000): number | null {
  const pres = surgeryPresentation(k, p, q);
  if (!pres) return null;
  if (p === 0) return null; // H₁ = ℤ, so π₁ is infinite
  return enumerateCosets(pres, [], maxCosets).index;
}

/** A name for the result when one is known, else null. `order` is the computed order of π₁ (or null). */
export function surgeryName(k: Knot, p: number, q: number, order: number | null): string | null {
  if (!isSlope(p, q)) return null;
  if (q === 0) return 'S³ again: the solid torus goes straight back';
  if (k.torus === null) {
    const name = gluedName(p, q);
    return name === 'S³' ? 'S³' : name === 'S² × S¹' ? 'S² × S¹' : `the lens space ${name}`;
  }
  const [r, s] = k.torus;
  const slope = k.handedness * r * s; // the torus framing, the slope of the Seifert fibre
  if (p === 0) return 'H₁ = ℤ: not a homology sphere';
  if (q === 1 && p === slope) return `two lens spaces joined: L(${r}, ${mod(s, r)}) # L(${s}, ${mod(r, s)})`;
  if (Math.abs(p) === 1 && q === 1 && k.torus[0] === 2 && k.torus[1] === 3) {
    return order === 120 ? 'the Poincaré homology sphere' : 'the Brieskorn homology sphere Σ(2, 3, 7)';
  }
  if (order !== null && order === Math.abs(p)) return `a lens space with π₁ = ℤ/${Math.abs(p)}`;
  if (Math.abs(p) === 1) return 'a homology sphere';
  return null;
}

// ---------------------------------------------------------------------------------------------
// Geometry: the knots as space curves, and curves on the boundary of their tubes

export type Point3 = [number, number, number];

const TORUS_R = 1.6;
const TORUS_A = 0.7;

/** The knot at parameter t ∈ [0, 1), with the unit normal used to frame its tube. */
function knotFrame(k: Knot, t: number): { point: Point3; tangent: Point3; normal: Point3 } {
  const T = 2 * Math.PI * t;
  if (!k.torus) {
    const R = 1.7;
    return {
      point: [R * Math.cos(T), R * Math.sin(T), 0],
      tangent: [-Math.sin(T), Math.cos(T), 0],
      normal: [Math.cos(T), Math.sin(T), 0],
    };
  }
  const [r, s] = k.torus;
  const h = k.handedness;
  // θ = s T the long way, φ = r T round the tube. With z = +a sin φ this curve has torus framing −rs
  // (a negative knot), so the right-handed knot is drawn with z = −a sin φ and the left-handed one with +.
  const th = s * T;
  const ph = r * T;
  const rho = TORUS_R + TORUS_A * Math.cos(ph);
  const point: Point3 = [rho * Math.cos(th), rho * Math.sin(th), -h * TORUS_A * Math.sin(ph)];
  const dRho = -TORUS_A * r * Math.sin(ph);
  const tan: Point3 = [dRho * Math.cos(th) - rho * s * Math.sin(th), dRho * Math.sin(th) + rho * s * Math.cos(th), -h * TORUS_A * r * Math.cos(ph)];
  const normal: Point3 = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), -h * Math.sin(ph)];
  const len = Math.hypot(...tan);
  return { point, tangent: [tan[0] / len, tan[1] / len, tan[2] / len], normal };
}

/** The knot as a closed polyline of n + 1 points. */
export function knotPoints(k: Knot, n = 600): Point3[] {
  return Array.from({ length: n + 1 }, (_, i) => knotFrame(k, (i % n) / n).point);
}

/** The torus framing of the drawn knot (the linking of the knot with its push-off along `normal`). */
export function drawnFraming(k: Knot): number {
  return k.torus ? k.handedness * k.torus[0] * k.torus[1] : 0;
}

/**
 * The curve a μ + b λ on the boundary of the tube of radius `radius` round the knot, sampled at n + 1
 * points, oriented with μ linking the knot +1 and λ linking it 0 times. It is drawn by turning the
 * torus push-off back by the framing as it goes round, so that λ has linking number 0. `offset` turns
 * the whole curve round the tube. Empty for a = b = 0.
 */
export function tubeCurve(k: Knot, a: number, b: number, radius: number, n = 800, offset = 0): Point3[] {
  if (a === 0 && b === 0) return [];
  const f = drawnFraming(k);
  const out: Point3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    // b times along the knot; a times round it. Along the knot the torus push-off is turned back f times.
    const t = b !== 0 ? b * u : 0;
    const along = b !== 0 ? t : 0;
    const angle = offset + 2 * Math.PI * (a * u - f * along);
    out.push(tubePoint(k, mod(t, 1), angle, radius));
  }
  return out;
}

/** The point on the tube of radius `radius` at knot parameter t and angle `angle` from the normal. */
export function tubePoint(k: Knot, t: number, angle: number, radius: number): Point3 {
  const { point, tangent, normal } = knotFrame(k, t);
  const bin: Point3 = [
    tangent[1] * normal[2] - tangent[2] * normal[1],
    tangent[2] * normal[0] - tangent[0] * normal[2],
    tangent[0] * normal[1] - tangent[1] * normal[0],
  ];
  // Re-orthogonalise the normal against the tangent (it is exactly perpendicular only for the unknot).
  const nn: Point3 = [bin[1] * tangent[2] - bin[2] * tangent[1], bin[2] * tangent[0] - bin[0] * tangent[2], bin[0] * tangent[1] - bin[1] * tangent[0]];
  const ln = Math.hypot(...nn) || 1;
  const lb = Math.hypot(...bin) || 1;
  const c = Math.cos(angle) * radius;
  const s = Math.sin(angle) * radius;
  return [0, 1, 2].map((i) => point[i] + (c * nn[i]) / ln + (s * bin[i]) / lb) as Point3;
}

/**
 * The Gauss linking number of two closed polylines (first point repeated at the end or not), summed
 * exactly segment by segment with the solid-angle formula of Klenin and Langowski (2000).
 */
export function linkingNumber(a: readonly Point3[], b: readonly Point3[]): number {
  const close = (c: readonly Point3[]) => (c.length > 1 && c[0].every((x, i) => x === c[c.length - 1][i]) ? c.slice(0, -1) : c.slice());
  const A = close(a);
  const B = close(b);
  if (A.length < 3 || B.length < 3) return 0;
  const sub = (u: Point3, v: Point3): Point3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const cross = (u: Point3, v: Point3): Point3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u: Point3, v: Point3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const unit = (u: Point3): Point3 | null => {
    const l = Math.hypot(...u);
    return l > 1e-15 ? [u[0] / l, u[1] / l, u[2] / l] : null;
  };
  const asin = (x: number) => Math.asin(Math.max(-1, Math.min(1, x)));
  let total = 0;
  for (let i = 0; i < A.length; i++) {
    const p1 = A[i];
    const p2 = A[(i + 1) % A.length];
    for (let j = 0; j < B.length; j++) {
      const p3 = B[j];
      const p4 = B[(j + 1) % B.length];
      const r13 = sub(p3, p1);
      const r14 = sub(p4, p1);
      const r23 = sub(p3, p2);
      const r24 = sub(p4, p2);
      const n1 = unit(cross(r13, r14));
      const n2 = unit(cross(r14, r24));
      const n3 = unit(cross(r24, r23));
      const n4 = unit(cross(r23, r13));
      if (!n1 || !n2 || !n3 || !n4) continue;
      const omega = asin(dot(n1, n2)) + asin(dot(n2, n3)) + asin(dot(n3, n4)) + asin(dot(n4, n1));
      const sign = Math.sign(dot(cross(sub(p4, p3), sub(p2, p1)), r13));
      total += omega * sign;
    }
  }
  return total / (4 * Math.PI);
}

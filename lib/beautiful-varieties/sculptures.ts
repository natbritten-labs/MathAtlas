/**
 * The surfaces in the gallery that opens the module. Each is one equation F(x, y, z) = level, and at one special
 * level it pinches to points (nodes). The equations are written once, for polynomials in t, so that the same
 * lines give the value at a point and, exactly, the polynomial met along any straight line.
 */
export type Vec3 = [number, number, number];
/** Coefficients, constant first */
export type Poly = number[];

const PHI = (1 + Math.sqrt(5)) / 2;
const S = Math.SQRT2;
/** Kummer's μ², and the λ that then gives sixteen nodes */
export const KUMMER_MU2 = 1.5;
const LAMBDA = (3 * KUMMER_MU2 - 1) / (3 - KUMMER_MU2);

const add = (...ps: Poly[]): Poly => Array.from({ length: Math.max(...ps.map((p) => p.length)) }, (_, i) => ps.reduce((s, p) => s + (p[i] ?? 0), 0));
const mul = (...ps: Poly[]): Poly => ps.reduce((a, b) => {
  const out: Poly = new Array(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => { out[i + j] += u * v; }));
  return out;
});
const times = (k: number, p: Poly): Poly => p.map((v) => k * v);
const square = (p: Poly) => mul(p, p);

export interface Sculpture {
  id: 'cubic' | 'kummer' | 'barth' | 'endrass';
  degree: number;
  /** Nodes in complex projective space, which is how the records are counted */
  nodes: number;
  /** The level at which it pinches */
  level: number;
  /** The gallery shows the part inside a ball of this radius */
  radius: number;
  /** F, for coordinates that are polynomials in t. The stone fills F < level. */
  form(x: Poly, y: Poly, z: Poly): Poly;
  /** The nodes that are real and not at infinity */
  points: Vec3[];
}

const signs = (x: number, y: number, z: number): Vec3[] => {
  const each = (v: number) => (v ? [v, -v] : [0]);
  return each(x).flatMap((a) => each(y).flatMap((b) => each(z).map((c): Vec3 => [a, b, c])));
};
const cyclic = (ps: Vec3[]): Vec3[] => ps.flatMap(([a, b, c]): Vec3[] => [[a, b, c], [b, c, a], [c, a, b]]);

/** Kummer: four nodes off the tetrahedron's planes, and twelve where two of its planes meet the sphere */
function kummerPoints(): Vec3[] {
  const z = (1 - KUMMER_MU2) / 2;
  const x = Math.sqrt(KUMMER_MU2 - z * z - LAMBDA * (1 + z) ** 2);
  const e = Math.sqrt(KUMMER_MU2 - 1);
  // The planes 1 ∓ z = √2 x and 1 ± z = √2 y meet in six lines: two through the poles' tangent planes, four slanted
  const slanted = [1, -1].flatMap((a) => [1, -1].flatMap((b) => [1, -1].map((s): Vec3 => {
    const t = s * Math.sqrt((KUMMER_MU2 - 1) / 2);
    return [(a * (1 - t)) / S, (b * (1 + t)) / S, t];
  })));
  return [[x, 0, z], [-x, 0, z], [0, x, -z], [0, -x, -z], [0, e, 1], [0, -e, 1], [e, 0, -1], [-e, 0, -1], ...slanted];
}

/** Endraß: rings of eight, at (squared distance from the axis, height, whether turned by 22.5°) */
const RINGS: [number, number, boolean][] = [
  [1 / 2, 0, false], [2 - S, (S - 1) / 2, true], [2 * S - 2, 1 / 2, false], [4 - 2 * S, 1 / 2, true], [4 - 2 * S, S - 1 / 2, true],
  [1 + S / 2, 0, true], [2, 1 / 2, false], [2, 3 / 2, false], [4 + 2 * S, 3 / 2, true], [4 + 2 * S, S + 3 / 2, true],
];
const ring = ([r2, z, turned]: (typeof RINGS)[number]): Vec3[] => Array.from({ length: 8 }, (_, k) => (Math.PI / 4) * (k + (turned ? 0.5 : 0)))
  .flatMap((a) => (z ? [z, -z] : [0]).map((h): Vec3 => [Math.sqrt(r2) * Math.cos(a), Math.sqrt(r2) * Math.sin(a), h]));

export const SCULPTURES: Sculpture[] = [
  {
    // Clebsch's cubic at level 5 and Cayley's at level 1
    id: 'cubic', degree: 3, nodes: 4, level: 1, radius: 3,
    form: (x, y, z) => add(square(x), square(y), square(z), times(2, mul(x, y, z))),
    points: signs(1, 1, 1).filter(([a, b, c]) => a * b * c < 0),
  },
  {
    id: 'kummer', degree: 4, nodes: 16, level: 0, radius: 2.3,
    form: (x, y, z) => add(
      square(add(square(x), square(y), square(z), [-KUMMER_MU2])),
      times(-LAMBDA, mul(add(square(add([1], times(-1, z))), times(-2, square(x))), add(square(add([1], z)), times(-2, square(y))))),
    ),
    points: kummerPoints(),
  },
  {
    id: 'barth', degree: 6, nodes: 65, level: 0, radius: 2.05,
    form: (x, y, z) => {
      const cone = (a: Poly, b: Poly) => add(times(PHI * PHI, square(a)), times(-1, square(b)));
      return add(times(1 + 2 * PHI, square(add(square(x), square(y), square(z), [-1]))), times(-4, mul(cone(x, y), cone(y, z), cone(z, x))));
    },
    points: [
      ...signs(1, 1, 1), ...cyclic(signs(0, 1 / PHI, PHI)),
      ...cyclic(signs(1, 0, 0)), ...cyclic(signs(1 / 2, PHI / 2, 1 / (2 * PHI))),
    ],
  },
  {
    id: 'endrass', degree: 8, nodes: 168, level: 0, radius: 2.15,
    form: (x, y, z) => {
      const [x2, y2, z2] = [square(x), square(y), square(z)];
      const r2 = add(x2, y2);
      const q = add(
        times(-4 * (1 + S), square(r2)), mul(add(times(8 * (2 + S), z2), [2 * (2 + 7 * S)]), r2),
        times(-16, square(z2)), times(8 * (1 - 2 * S), z2), [-(1 + 12 * S)],
      );
      const planes = mul(add(x2, [-1]), add(y2, [-1]), add(square(add(x, y)), [-2]), add(square(add(x, times(-1, y))), [-2]));
      return add(square(q), times(-64, planes));
    },
    points: RINGS.flatMap(ring),
  },
];

/** The polynomial in t met along the line at + t·dir */
export const alongLine = (s: Pick<Sculpture, 'form'>, at: Vec3, dir: Vec3): Poly => s.form([at[0], dir[0]], [at[1], dir[1]], [at[2], dir[2]]);
export const valueAt = (s: Pick<Sculpture, 'form'>, at: Vec3): number => alongLine(s, at, [0, 0, 0])[0];

/**
 * All the real roots of a polynomial in an interval, in order. Between two neighbouring roots of its derivative a
 * polynomial only rises or only falls, so each such piece holds one root or none, and bisection cannot miss it.
 */
export function realRoots(p: Poly, from: number, to: number): number[] {
  let n = p.length - 1;
  while (n > 0 && p[n] === 0) n--;
  if (n < 1) return [];
  const at = (t: number) => { let v = 0; for (let i = n; i >= 0; i--) v = v * t + p[i]; return v; };
  const stops = [from, ...realRoots(p.slice(1, n + 1).map((c, i) => c * (i + 1)), from, to), to];
  const roots: number[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    let [a, b] = [stops[i], stops[i + 1]];
    const up = at(b) > 0;
    if (at(a) > 0 === up) continue;
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2;
      if (at(m) > 0 === up) b = m; else a = m;
    }
    roots.push((a + b) / 2);
  }
  return roots;
}

/**
 * The straight lines on x² + y² + z² + 2xyz = c that are not at infinity, for c ≥ 1: 24 of the 27, all of them real.
 * On the plane x = a the equation reads y² + z² + 2ayz = c − a², which splits into two lines when a² = c, and
 * also when a = ±1. The last three lie in the plane at infinity, where the equation is xyz = 0.
 */
export function cubicLines(c: number): { at: Vec3; dir: Vec3 }[] {
  const lines: { at: Vec3; dir: Vec3 }[] = [];
  const [root, wide, shift] = [Math.sqrt(c), Math.sqrt(Math.max(0, c - 1)), Math.sqrt(Math.max(0, c - 1)) / 2];
  for (let axis = 0; axis < 3; axis++) {
    const place = (a: number, b: number, d: number): Vec3 => { const v: Vec3 = [0, 0, 0]; v[axis] = a; v[(axis + 1) % 3] = b; v[(axis + 2) % 3] = d; return v; };
    for (const s of [1, -1]) for (const t of [1, -1]) {
      const slope = -s * root + t * wide;
      const l = Math.hypot(1, slope);
      lines.push({ at: place(s * root, 0, 0), dir: place(0, 1 / l, slope / l) });
      lines.push({ at: place(s, t * shift, s * t * shift), dir: place(0, 1 / S, -s / S) });
    }
  }
  return lines;
}

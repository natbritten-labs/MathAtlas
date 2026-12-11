/**
 * Gluing a square (or a disc) into a surface in space, step by step.
 *
 * Each shape is a map from the parameter square [0, 1]² into space that depends on a gluing
 * parameter t in [0, 1]. At t = 0 the square lies flat; at t = 1 the edges named in its word have
 * met. Where the final surface cannot sit in space without crossing itself (the Klein bottle and the
 * projective plane), the t = 1 shape is an immersion: a standard picture that crosses itself.
 *
 *  - torus (aba⁻¹b⁻¹): roll the square into a tube (glues a), then bend the tube round (glues b);
 *  - Möbius band (abcb): bend a strip round with a half twist, so the ends meet reversed;
 *  - Klein bottle (abab⁻¹): roll the square into a tube whose cross-section is a figure eight, then
 *    bend it round with a half twist (the figure-eight immersion);
 *  - projective plane (aa): spread a disc into Boy's surface, in the parametrisation of Bryant and
 *    Kusner, where opposite points of the rim meet.
 */

export type Vec3 = readonly [number, number, number];
export type SurfaceMap = (u: number, v: number) => Vec3;

export type GluedKind = 'torus' | 'mobius' | 'klein' | 'projective';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Bend a straight segment of length `length`, parametrised by s in [−length/2, length/2], into an arc
 * of the circle of radius `radius / amount`. Returns the point and the unit normal (pointing away from
 * the centre). amount = 0 is the straight segment; amount = 1 closes it into a full circle when
 * length = 2π·radius.
 */
function bend(s: number, radius: number, amount: number): { x: number; y: number; nx: number; ny: number } {
  if (amount < 1e-6) return { x: s, y: 0, nx: 0, ny: -1 };
  const rho = radius / amount;
  const theta = s / rho;
  // Centre of curvature at (0, rho); the arc passes through the origin.
  return { x: rho * Math.sin(theta), y: rho * (1 - Math.cos(theta)) - radius * amount, nx: Math.sin(theta), ny: -Math.cos(theta) };
}

/** The torus: roll, then bend. */
function torus(t: number): SurfaceMap {
  const R = 0.8;
  const r = 0.3;
  const roll = clamp01(2 * t);
  const curl = clamp01(2 * t - 1);
  const scale = 0.62 + 0.38 * curl;
  return (u, v) => {
    // Cross-section: v runs across the square, rolled into a circle of radius r.
    const cs = bend((v - 0.5) * 2 * Math.PI * r, r, roll);
    const p = cs.x; // sideways
    const q = cs.y; // out of the sheet
    // The long axis: u runs along the square, bent into a circle of radius R.
    const ax = bend((u - 0.5) * 2 * Math.PI * R, R, curl);
    return [scale * (ax.x + q * ax.nx), scale * (ax.y + q * ax.ny), scale * p];
  };
}

/** The Möbius band: a strip bent round with a half twist. */
function mobius(t: number): SurfaceMap {
  const R = 0.75;
  const w = 0.55;
  const s = clamp01(t);
  const scale = 0.65 + 0.35 * s;
  return (u, v) => {
    const ax = bend((u - 0.5) * 2 * Math.PI * R, R, s);
    const twist = s * Math.PI * (u - 0.5);
    const off = (v - 0.5) * w;
    // Cross-section direction turns from the bending normal towards z.
    const dn = Math.cos(twist);
    const dz = Math.sin(twist);
    return [scale * (ax.x + off * dn * ax.nx), scale * (ax.y + off * dn * ax.ny), scale * off * dz];
  };
}

/** The figure-eight Klein bottle: a tube with figure-eight cross-section, bent round with a half twist. */
function klein(t: number): SurfaceMap {
  const R = 0.85;
  const a = 0.28;
  const roll = clamp01(2 * t);
  const curl = clamp01(2 * t - 1);
  const scale = 0.62 + 0.38 * curl;
  // Length of the figure-eight curve (sin φ, sin 2φ)·a, so the flat sheet has the right width.
  const width = 2 * Math.PI * a * 1.2;
  return (u, v) => {
    const phi = 2 * Math.PI * v;
    // Flat: (width·(v − ½), 0). Rolled: the figure eight a·(sin φ, sin 2φ), traced from φ = 0.
    const flatP = width * (v - 0.5);
    const p = (1 - roll) * flatP + roll * a * Math.sin(phi);
    const q = roll * a * Math.sin(2 * phi);
    const ax = bend((u - 0.5) * 2 * Math.PI * R, R, curl);
    const twist = curl * Math.PI * (u - 0.5);
    // Rotate the cross-section (p, q) in the plane spanned by the bending normal and z.
    const cn = Math.cos(twist);
    const sn = Math.sin(twist);
    const along = p * cn - q * sn;
    const up = p * sn + q * cn;
    return [scale * (ax.x + along * ax.nx), scale * (ax.y + along * ax.ny), scale * up];
  };
}

/** Complex arithmetic for Boy's surface. */
type C = [number, number];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const cpow = (a: C, n: number): C => {
  let r: C = [1, 0];
  for (let i = 0; i < n; i++) r = cmul(r, a);
  return r;
};

/**
 * Boy's surface, Bryant–Kusner parametrisation, for w in the closed unit disc. Points w and −w on
 * the unit circle land on the same point, so the disc's rim is glued to itself antipodally: the
 * word aa. Centred and scaled to about unit size.
 */
export function boy(w: C): Vec3 {
  const w3 = cpow(w, 3);
  const w4 = cpow(w, 4);
  const w6 = cpow(w, 6);
  const den: C = [w6[0] + Math.sqrt(5) * w3[0] - 1, w6[1] + Math.sqrt(5) * w3[1]];
  const g1 = -1.5 * cdiv(cmul(w, [1 - w4[0], -w4[1]]), den)[1];
  const g2 = -1.5 * cdiv(cmul(w, [1 + w4[0], w4[1]]), den)[0];
  const g3 = cdiv([1 + w6[0], w6[1]], den)[1] - 0.5;
  const g = g1 * g1 + g2 * g2 + g3 * g3;
  return [g1 / g, g2 / g, g3 / g];
}

/** Centre and scale of Boy's surface over the disc, measured once. */
const BOY_FRAME = (() => {
  let lo = [Infinity, Infinity, Infinity];
  let hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 40; i++) {
    for (let j = 0; j <= 80; j++) {
      const rho = i / 40;
      const phi = (2 * Math.PI * j) / 80;
      const p = boy([rho * Math.cos(phi), rho * Math.sin(phi)]);
      lo = lo.map((x, k) => Math.min(x, p[k]));
      hi = hi.map((x, k) => Math.max(x, p[k]));
    }
  }
  const centre = lo.map((x, k) => (x + hi[k]) / 2);
  const size = Math.max(...hi.map((x, k) => x - lo[k]));
  return { centre, scale: 2 / size };
})();

function projective(t: number): SurfaceMap {
  const s = clamp01(t);
  // Ease so the disc lifts gradually and settles at the end.
  const e = s * s * (3 - 2 * s);
  return (u, v) => {
    const rho = u;
    const phi = 2 * Math.PI * v;
    const flat: Vec3 = [0.95 * rho * Math.cos(phi), 0.95 * rho * Math.sin(phi), 0];
    if (e === 0) return flat;
    const b = boy([rho * Math.cos(phi), rho * Math.sin(phi)]);
    const bb = b.map((x, k) => (x - BOY_FRAME.centre[k]) * BOY_FRAME.scale);
    return [(1 - e) * flat[0] + e * bb[0], (1 - e) * flat[1] + e * bb[1], (1 - e) * flat[2] + e * bb[2]];
  };
}

export function gluedSurface(kind: GluedKind, t: number): SurfaceMap {
  switch (kind) {
    case 'torus':
      return torus(t);
    case 'mobius':
      return mobius(t);
    case 'klein':
      return klein(t);
    case 'projective':
      return projective(t);
  }
}

/** The square's edges as curves in the parameter square, labelled by their letter. */
export interface SeamCurve {
  letter: string;
  /** Points of the parameter square along the edge, in the direction of its arrow. */
  uv: [number, number][];
}

const line = (from: [number, number], to: [number, number], n = 48): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]);

/**
 * The edges that get glued, for drawing. u runs left to right and v bottom to top in the square
 * pictures; the arrows follow the words in the lesson.
 */
export function seams(kind: GluedKind): SeamCurve[] {
  switch (kind) {
    case 'torus':
      // aba⁻¹b⁻¹ read from the bottom-left corner: bottom a →, right b ↑, top a →, left b ↑.
      return [
        { letter: 'a', uv: line([0, 0], [1, 0]) },
        { letter: 'a', uv: line([0, 1], [1, 1]) },
        { letter: 'b', uv: line([1, 0], [1, 1]) },
        { letter: 'b', uv: line([0, 0], [0, 1]) },
      ];
    case 'mobius':
      // abcb: right b ↑ and left b ↓; a and c stay free.
      return [
        { letter: 'b', uv: line([1, 0], [1, 1]) },
        { letter: 'b', uv: line([0, 1], [0, 0]) },
      ];
    case 'klein':
      // aba⁻¹b (the Klein bottle word abab⁻¹ relabelled): bottom a →, top a →, right b ↑, left b ↓.
      return [
        { letter: 'a', uv: line([0, 0], [1, 0]) },
        { letter: 'a', uv: line([0, 1], [1, 1]) },
        { letter: 'b', uv: line([1, 0], [1, 1]) },
        { letter: 'b', uv: line([0, 1], [0, 0]) },
      ];
    case 'projective':
      // aa on the disc: the rim in two halves, each from angle θ to θ + π.
      return [
        { letter: 'a', uv: line([1, 0], [1, 0.5]) },
        { letter: 'a', uv: line([1, 0.5], [1, 1]) },
      ];
  }
}

/**
 * Where each point (s, t) of the unit square sits in space while the square is glued up, for the
 * four classic gluings of a square. `progress` runs from 0 (flat) through 1 (the first pair glued)
 * to 2 (done). Scenes are z-up.
 *
 *  - torus  aba⁻¹b⁻¹: roll the square into a tube (the a edges meet), then bend the tube round
 *    until its ends meet (the b edges): a real torus.
 *  - Klein bottle abab⁻¹: roll into a tube (b edges), then bend it round while the cross-section
 *    turns into a figure eight and makes half a turn, so the ends meet flipped. This is the
 *    “figure-eight” immersion: it passes through itself, as any Klein bottle in ℝ³ must.
 *  - projective plane abab: bend and give half a twist (b edges) — a Möbius band. Its edge is one
 *    circle that would have to be glued to itself, opposite points together, and that last gluing
 *    cannot be done in ℝ³ without passing through itself; the demo stops there.
 *  - sphere abb⁻¹a⁻¹: fold along the diagonal so that a meets a and b meets b, then inflate.
 */

export type SquarePreset = 'torus' | 'klein' | 'projective' | 'sphere';

type V3 = [number, number, number];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Bend a strip about a line: coordinate u across a strip of width `len`, curled through angle φ. */
function roll(u: number, len: number, phi: number): [number, number] {
  if (phi < 1e-4) return [u, 0];
  const rho = len / phi;
  const th = u / rho;
  return [rho * Math.sin(th), rho * (1 - Math.cos(th))];
}

/**
 * Bend the y-axis (a strip lying along y, with offsets r along x and z up) into an arc of angle φ
 * curving towards −x, keeping the length `len` of the axis. v is the position along the axis.
 */
function bend(v: number, r: number, z: number, len: number, phi: number): V3 {
  if (phi < 1e-4) return [r, v, z];
  const R = len / phi;
  const a = v / R;
  return [-R + (R + r) * Math.cos(a), (R + r) * Math.sin(a), z];
}

const TUBE_LEN = 2;

export function squarePoint(kind: SquarePreset, s: number, t: number, progress: number): V3 {
  const w1 = ease(progress);
  const w2 = ease(progress - 1);
  switch (kind) {
    case 'torus': {
      // the circle runs along t, the tube along s (a quarter turn of the square)
      const c = t;
      const a = 1 - s;
      const [r, z] = roll(2 * c - 1, TUBE_LEN, 2 * Math.PI * w1);
      const len = TUBE_LEN + w2 * (2 * Math.PI * 1.05 - TUBE_LEN);
      return bend((2 * a - 1) * (len / 2), r, z, len, 2 * Math.PI * w2);
    }
    case 'klein': {
      const c = s;
      const a = t;
      const [r0, z0] = roll(2 * c - 1, TUBE_LEN, 2 * Math.PI * w1);
      // once the tube is closed (w1 = 1) its centre is at height 1/π
      const rho = TUBE_LEN / (2 * Math.PI);
      const amp = 0.45;
      const u = 2 * Math.PI * c;
      const beta = Math.PI * a * w2;
      const bx = amp * Math.sin(u);
      const bz = amp * Math.sin(2 * u);
      const fx = Math.cos(beta) * bx - Math.sin(beta) * bz;
      const fz = Math.sin(beta) * bx + Math.cos(beta) * bz;
      const r = r0 * (1 - w2) + fx * w2;
      const z = z0 * (1 - w2) + (rho + fz) * w2;
      const len = TUBE_LEN + w2 * (2 * Math.PI * 1.25 - TUBE_LEN);
      return bend((2 * a - 1) * (len / 2), r, z, len, 2 * Math.PI * w2);
    }
    case 'projective': {
      // the band runs along s, its width along t (a quarter turn of the square)
      const half = 1 - 0.45 * w1;
      const h = (1 - 2 * t) * half;
      const g = Math.PI * w1 * (s - 0.5);
      const len = TUBE_LEN + w1 * (2 * Math.PI * 1.2 - TUBE_LEN);
      return bend((2 * s - 1) * (len / 2), h * Math.cos(g), h * Math.sin(g), len, 2 * Math.PI * w1);
    }
    case 'sphere': {
      const d = s + t - 1;
      const e = s - t;
      const th = (Math.PI / 2) * w1;
      const fold: V3 = [d + e * Math.cos(th), d - e * Math.cos(th), Math.abs(e) * Math.SQRT2 * Math.sin(th)];
      if (w2 <= 0) return fold;
      const r = 1.05;
      const zc = 0.75;
      const phi = (Math.PI * (d + 1)) / 2;
      const half = 1 - Math.abs(d);
      const lam = half < 1e-9 ? 0 : (Math.PI * e) / half;
      const A = -Math.cos(phi) / Math.SQRT2;
      const U = (Math.sin(phi) * Math.sin(lam)) / Math.SQRT2;
      const sph: V3 = [r * (A + U), r * (A - U), zc - r * Math.sin(phi) * Math.cos(lam)];
      return [fold[0] + (sph[0] - fold[0]) * w2, fold[1] + (sph[1] - fold[1]) * w2, fold[2] + (sph[2] - fold[2]) * w2];
    }
  }
}

/**
 * The turn about the vertical axis that shows each preset’s flat square the same way up as the flat
 * picture beside it (s to the right, t away from the viewer).
 */
export const SQUARE_TURN: Record<SquarePreset, number> = { torus: Math.PI / 2, klein: 0, projective: -Math.PI / 2, sphere: 0 };

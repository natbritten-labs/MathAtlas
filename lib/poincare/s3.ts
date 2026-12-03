/**
 * The 3-sphere S³ and quaternions, for the Poincaré Conjecture demos.
 *
 * S³ is the set of points (w, x, y, z) in ℝ⁴ at distance 1 from the origin, which is the same as the
 * unit quaternions q = w + xi + yj + zk. Quaternion multiplication makes S³ a group, which gives an
 * easy way to move around it (multiply by a unit quaternion: a rotation of S³) and a source of finite
 * subgroups: the binary icosahedral group, 120 unit quaternions whose quotient S³/G is Poincaré's
 * homology sphere. To see S³ we project it stereographically from the point −1 = (−1, 0, 0, 0) into
 * ordinary space: the point 1 lands at the origin and −1 goes off to infinity, and round 2-spheres
 * in S³ land on round spheres or planes.
 */

/** A quaternion w + xi + yj + zk as [w, x, y, z]. */
export type Quat = readonly [number, number, number, number];

export const Q_ONE: Quat = [1, 0, 0, 0];

export function qmul(a: Quat, b: Quat): Quat {
  const [a0, a1, a2, a3] = a;
  const [b0, b1, b2, b3] = b;
  return [
    a0 * b0 - a1 * b1 - a2 * b2 - a3 * b3,
    a0 * b1 + a1 * b0 + a2 * b3 - a3 * b2,
    a0 * b2 - a1 * b3 + a2 * b0 + a3 * b1,
    a0 * b3 + a1 * b2 - a2 * b1 + a3 * b0,
  ];
}

export const qconj = (q: Quat): Quat => [q[0], -q[1], -q[2], -q[3]];
export const qnorm = (q: Quat): number => Math.hypot(q[0], q[1], q[2], q[3]);

/** q/|q|, or null for the zero quaternion. */
export function qnormalize(q: Quat): Quat | null {
  const n = qnorm(q);
  if (!(n > 1e-15)) return null;
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

export function qdistance(a: Quat, b: Quat): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
}

/** The great-circle distance on S³ between two unit quaternions (an angle in [0, π]). */
export function sphereAngle(a: Quat, b: Quat): number {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  return Math.acos(Math.max(-1, Math.min(1, d)));
}

/**
 * Stereographic projection of a unit quaternion from −1 into ℝ³: (x, y, z)/(1 + w). Points near −1
 * go far away; returns null within `eps` of −1.
 */
export function stereographic(q: Quat, eps = 1e-9): [number, number, number] | null {
  const d = 1 + q[0];
  if (d < eps) return null;
  return [q[1] / d, q[2] / d, q[3] / d];
}

/** The inverse projection: a point of ℝ³ back to S³. */
export function inverseStereographic(p: readonly [number, number, number]): Quat {
  const r2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
  const d = 1 + r2;
  return [(1 - r2) / d, (2 * p[0]) / d, (2 * p[1]) / d, (2 * p[2]) / d];
}

/** exp of a pure quaternion θ·u (u a unit 3-vector): cos θ + u sin θ, a unit quaternion. */
export function qexp(theta: number, axis: readonly [number, number, number]): Quat {
  const n = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const s = Math.sin(theta) / n;
  return [Math.cos(theta), axis[0] * s, axis[1] * s, axis[2] * s];
}

/** The Hopf map S³ → S²: q ↦ q i q̄, as a point (x, y, z) on the unit sphere. */
export function hopf(q: Quat): [number, number, number] {
  const r = qmul(qmul(q, [0, 1, 0, 0]), qconj(q));
  return [r[1], r[2], r[3]];
}

const PHI = (1 + Math.sqrt(5)) / 2;

/** Even permutations of four positions. */
function evenPermutations(): number[][] {
  const out: number[][] = [];
  const perm = (a: number[], k: number) => {
    if (k === a.length) {
      let inv = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++;
      if (inv % 2 === 0) out.push(a.slice());
      return;
    }
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      perm(a, k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  perm([0, 1, 2, 3], 0);
  return out;
}

/**
 * The binary icosahedral group: 120 unit quaternions (the vertices of the 600-cell). They are the 8
 * quaternions ±1, ±i, ±j, ±k; the 16 quaternions (±1 ± i ± j ± k)/2; and the 96 quaternions
 * ½(0, ±1, ±φ⁻¹, ±φ) with coordinates in every even permutation.
 */
export function binaryIcosahedral(): Quat[] {
  const out: Quat[] = [];
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1]) {
      const q = [0, 0, 0, 0];
      q[i] = s;
      out.push(q as unknown as Quat);
    }
  for (let m = 0; m < 16; m++) out.push([m & 1 ? -0.5 : 0.5, m & 2 ? -0.5 : 0.5, m & 4 ? -0.5 : 0.5, m & 8 ? -0.5 : 0.5]);
  const base = [0, 1, 1 / PHI, PHI];
  for (const p of evenPermutations())
    for (let m = 0; m < 8; m++) {
      const v = [0, 0, 0, 0];
      const signs = [1, m & 1 ? -1 : 1, m & 2 ? -1 : 1, m & 4 ? -1 : 1];
      for (let i = 0; i < 4; i++) v[p[i]] = (base[i] * signs[i]) / 2;
      out.push(v as unknown as Quat);
    }
  return out;
}

/** The order of a unit quaternion as a group element (smallest n with qⁿ = 1), up to `max`; null if larger. */
export function quatOrder(q: Quat, max = 200, tol = 1e-9): number | null {
  let p: Quat = q;
  for (let n = 1; n <= max; n++) {
    if (qdistance(p, Q_ONE) < tol) return n;
    p = qmul(p, q);
  }
  return null;
}

/** Index of the element of `group` closest to q (for snapping products back onto the list). */
export function nearestIndex(group: readonly Quat[], q: Quat): number {
  let best = 0;
  let bestD = Infinity;
  group.forEach((g, i) => {
    const d = qdistance(g, q);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

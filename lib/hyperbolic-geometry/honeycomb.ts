/**
 * The honeycomb {5,3,4}: hyperbolic space filled with right-angled dodecahedra, four around every edge.
 *
 * Points are vectors (x, y, z, w) with x² + y² + z² − w² = −1 and w > 0, the hyperboloid model. A mirror is
 * a vector n with x² + y² + z² − w² = 1, and reflecting in it sends v to v − 2⟨v, n⟩n. Four mirrors generate
 * every symmetry of the honeycomb: the first three fix the middle of the home cell, (0, 0, 0, 1), and the
 * last is one of its walls.
 */
export type Vec4 = [number, number, number, number];

export const mdot = (a: Vec4, b: Vec4) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] - a[3] * b[3];
export const mix = (a: Vec4, s: number, b: Vec4, t: number) => a.map((v, i) => v * s + b[i] * t) as Vec4;
export const reflect = (v: Vec4, mirror: Vec4) => mix(v, 1, mirror, -2 * mdot(v, mirror));
/** Scale a timelike vector onto the hyperboloid, or a spacelike one to length 1 */
export const unit = (v: Vec4): Vec4 => mix(v, 1 / Math.sqrt(Math.abs(mdot(v, v))), v, 0);
/** The part of v that is tangent to the space at p */
export const tangent = (v: Vec4, p: Vec4) => mix(v, 1, p, mdot(v, p));

export const HOME: Vec4 = [0, 0, 0, 1];

export const MIRRORS: Vec4[] = (() => {
  const a: Vec4 = [1, 0, 0, 0];
  const b: Vec4 = [-Math.cos(Math.PI / 5), Math.sin(Math.PI / 5), 0, 0];
  const cy = -Math.cos(Math.PI / 3) / b[1];
  const c: Vec4 = [0, cy, Math.sqrt(1 - cy * cy), 0];
  const dz = -Math.cos(Math.PI / 4) / c[2];
  return [a, b, c, [0, 0, dz, -Math.sqrt(dz * dz - 1)]];
})();

/** The twelve walls of the home cell. ⟨p, wall⟩ is positive inside. */
export const WALLS: Vec4[] = (() => {
  const walls = [MIRRORS[3]];
  for (const wall of walls) {
    for (const mirror of MIRRORS.slice(0, 3)) {
      const image = reflect(wall, mirror);
      if (!walls.some((w) => w.every((v, i) => Math.abs(v - image[i]) < 1e-9))) walls.push(image);
    }
  }
  return walls;
})();

/** The middle of a wall: the foot of the perpendicular from the middle of the cell */
export const wallCentre = (wall: Vec4): Vec4 => unit(mix(HOME, 1, wall, -mdot(HOME, wall)));

/** Two perpendicular unit mirrors that meet along an edge of the honeycomb */
export const EDGE: [Vec4, Vec4] = [MIRRORS[3], unit(mix(MIRRORS[2], 1, MIRRORS[3], -mdot(MIRRORS[2], MIRRORS[3])))];

/** A corner of the home cell: the point on the mirrors b, c and d */
export const CORNER: Vec4 = (() => {
  const [, b, c, d] = MIRRORS;
  // It has ⟨corner, n⟩ = 0 for all three. Choose z = 1 and solve in turn.
  const y = -c[2] / c[1];
  return unit([(-b[1] * y) / b[0], y, 1, d[2] / d[3]]);
})();

/** The wall that the straight line from p, in the direction v, reaches first */
export function wallAhead(p: Vec4, v: Vec4): number {
  let best = -1;
  let nearest = Infinity;
  WALLS.forEach((wall, i) => {
    // p cosh t + v sinh t meets the wall where tanh t = −⟨p, wall⟩ / ⟨v, wall⟩
    const reach = -mdot(p, wall) / mdot(v, wall);
    if (reach > 1e-6 && reach < nearest) { nearest = reach; best = i; }
  });
  return best;
}

/** The wall straight across the cell from another */
export const across = (wall: number): number =>
  WALLS.reduce((best, w, i) => (mdot(w, WALLS[wall]) < mdot(WALLS[best], WALLS[wall]) ? i : best), 0);

/**
 * A continuous family of surfaces from a coffee mug (t = 0) to a round doughnut (t = 1), every one
 * of them an embedded torus.
 *
 * Construction. Fix the core circle of radius R in the xz-plane, centred on the origin, so the
 * hole is along the y-axis. A point of the torus has coordinates (u, v): u picks the half-plane
 * through the y-axis at angle u, v picks a direction within that half-plane from the core point.
 * The surface point is
 *
 *     P(u, v) = C(u) + ρ(u, v) · (cos v · ŝ(u) + sin v · ŷ),
 *
 * with C(u) = R ŝ(u) and ŝ(u) = (cos u, 0, sin u). For any continuous ρ > 0 with R + ρ cos v > 0
 * this is an embedding of the torus: different half-planes meet only on the y-axis, which the
 * surface never reaches, and within one half-plane the cross-section is a closed curve that is
 * star-shaped about the core point. So every surface in the family is a torus by construction.
 *
 * The mug: ρ is the distance from the core point to the boundary of the union of a thin tube (the
 * handle, radius r) and a solid vertical cylinder (the body). The cylinder's axis passes through
 * the core point at u = π and its height is chosen so that the core circle leaves it exactly at the
 * two right-hand corners of the rim and the base; then every half-plane that meets the cylinder
 * meets it in a convex region containing the core point, the union is star-shaped, and the handle
 * comes out of the rim and the base like a mug's. A soft maximum rounds the joins.
 *
 * The cavity is then pressed into the top by a vertical shear z ↦ z − D·d(x, y)·w(z), which moves
 * each vertical line within itself monotonically, so it is a bijection of space and keeps the
 * surface embedded. The family first lowers D to 0 (the cup fills in), then shrinks the body into
 * the handle while the handle thickens to the doughnut's tube.
 */

export type Vec3 = readonly [number, number, number];

export const CORE_RADIUS = 1;
const BODY_RADIUS = 0.62;
const HANDLE_TUBE = 0.14;
const DOUGHNUT_TUBE = 0.4;
/** How deep the cavity is, as a fraction of the body's height. */
const CAVITY_FRACTION = 0.78;
/** Where in t the cavity has filled and the body starts to shrink. */
export const FILLED_AT = 0.35;
const SOFTNESS = 6;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface MugShape {
  /** Radius of the body (0 once it has shrunk away). */
  bodyRadius: number;
  /** Half the body's height, fixed by the body radius so the core leaves at the rim's corner. */
  bodyHalfHeight: number;
  /** Radius of the tube around the core circle. */
  tube: number;
  /** Depth of the cavity pressed into the top. */
  cavity: number;
  /** Shift along x that keeps the picture centred. */
  shift: number;
}

/** The parameters of the surface at time t in [0, 1]. */
export function mugShape(t: number): MugShape {
  const tt = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  const fill = smoothstep(0, FILLED_AT, tt);
  const shrink = smoothstep(FILLED_AT, 1, tt);
  const bodyRadius = BODY_RADIUS * (1 - shrink);
  const R = CORE_RADIUS;
  const bodyHalfHeight = Math.sqrt(Math.max(0, R * R - (R - bodyRadius) ** 2));
  return {
    bodyRadius,
    bodyHalfHeight,
    tube: HANDLE_TUBE + (DOUGHNUT_TUBE - HANDLE_TUBE) * shrink,
    cavity: CAVITY_FRACTION * 2 * bodyHalfHeight * (1 - fill),
    shift: 0.4 * (1 - shrink),
  };
}

/** Largest λ ≥ 0 with C + λ·dir inside the body cylinder, or 0 if C is outside it. */
function cylinderReach(c: Vec3, dir: Vec3, shape: MugShape): number {
  const { bodyRadius: rb, bodyHalfHeight: hb } = shape;
  if (rb <= 1e-9) return 0;
  const ox = c[0] + CORE_RADIUS; // the axis is the vertical line x = −R, y = 0
  const oy = c[1];
  const cc = ox * ox + oy * oy - rb * rb;
  if (cc > 1e-12 || Math.abs(c[2]) > hb + 1e-12) return 0;
  const a = dir[0] * dir[0] + dir[1] * dir[1];
  const b = 2 * (ox * dir[0] + oy * dir[1]);
  let reach = Infinity;
  if (a > 1e-12) reach = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * cc))) / (2 * a);
  if (dir[2] > 1e-12) reach = Math.min(reach, (hb - c[2]) / dir[2]);
  else if (dir[2] < -1e-12) reach = Math.min(reach, (-hb - c[2]) / dir[2]);
  return Number.isFinite(reach) ? Math.max(0, reach) : 0;
}

/** The radial function ρ(u, v) of the solid before the cavity is pressed in. */
export function radius(u: number, v: number, shape: MugShape): number {
  const s: Vec3 = [Math.cos(u), 0, Math.sin(u)];
  const c: Vec3 = [CORE_RADIUS * s[0], 0, CORE_RADIUS * s[2]];
  const dir: Vec3 = [Math.cos(v) * s[0], Math.sin(v), Math.cos(v) * s[2]];
  const reach = cylinderReach(c, dir, shape);
  return (reach ** SOFTNESS + shape.tube ** SOFTNESS) ** (1 / SOFTNESS);
}

/** How strongly the shear presses at horizontal position (x, y): 1 inside the cup, 0 in the wall. */
function cavityProfile(x: number, y: number, shape: MugShape): number {
  const q = Math.hypot(x + CORE_RADIUS, y);
  const inner = shape.bodyRadius - 0.16;
  // A wide transition makes a bowl-shaped cavity, which the mesh can follow smoothly.
  return 1 - smoothstep(inner - 0.26, inner, q);
}

/** The vertical weight: 0 at the base, rising to 1 at the rim, falling back to 0 just above it. */
function heightWeight(z: number, shape: MugShape): number {
  const hb = shape.bodyHalfHeight;
  if (hb <= 0) return 0;
  if (z <= hb) return Math.min(1, Math.max(0, (z + hb) / (2 * hb)));
  return 1 - smoothstep(hb, hb + 0.18, z);
}

/** The cavity shear, a bijection of space that moves points only vertically. */
export function shear(p: Vec3, shape: MugShape): Vec3 {
  if (shape.cavity <= 0) return p;
  const dz = shape.cavity * cavityProfile(p[0], p[1], shape) * heightWeight(p[2], shape);
  return [p[0], p[1], p[2] - dz];
}

/**
 * The steepest the shear's vertical map gets: the map z ↦ z − D·d·w(z) is increasing, hence a
 * bijection of each vertical line, exactly when D·d·w′(z) < 1 everywhere. Returns max D·w′.
 */
export function shearSlope(shape: MugShape): number {
  return shape.bodyHalfHeight > 0 ? shape.cavity / (2 * shape.bodyHalfHeight) : 0;
}

/** The surface at time t, as a map from the parameter square [0, 1]² (both sides periodic). */
export function mugSurface(t: number): (a: number, b: number) => Vec3 {
  const shape = mugShape(t);
  return (a: number, b: number) => {
    const u = 2 * Math.PI * a;
    const v = 2 * Math.PI * b;
    const rho = radius(u, v, shape);
    const s = [Math.cos(u), Math.sin(u)];
    const radial = CORE_RADIUS + rho * Math.cos(v);
    const p: Vec3 = [radial * s[0], rho * Math.sin(v), radial * s[1]];
    const q = shear(p, shape);
    // Stand the picture up: z (the mug's axis) is up on screen, which is three.js's y.
    return [q[0] + shape.shift, q[2], q[1]];
  };
}

/** The core circle at time t, carried along by the same shear (the loop through the handle). */
export function mugCore(t: number, samples = 128): Vec3[] {
  const shape = mugShape(t);
  return Array.from({ length: samples + 1 }, (_, i) => {
    const u = (2 * Math.PI * i) / samples;
    const q = shear([CORE_RADIUS * Math.cos(u), 0, CORE_RADIUS * Math.sin(u)], shape);
    return [q[0] + shape.shift, q[2], q[1]] as Vec3;
  });
}

/** A short description of the stage, for the demo. */
export function mugStage(t: number): 'mug' | 'filling' | 'shrinking' | 'doughnut' {
  if (t <= 0.02) return 'mug';
  if (t < FILLED_AT) return 'filling';
  if (t < 0.98) return 'shrinking';
  return 'doughnut';
}

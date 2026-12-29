/** Lorenz's equations, for the chaos room. The shader steps every speck with the same Runge–Kutta rule. */
export type Vec3 = [number, number, number];
export const SIGMA = 10;
export const RHO = 28;
export const BETA = 8 / 3;
export const STEP = 0.005;
/** How far apart the specks of a new cloud are at most. The whole butterfly is about 40 wide. */
export const CLOUD = 0.01;

const flow = ([x, y, z]: Vec3): Vec3 => [SIGMA * (y - x), x * (RHO - z) - y, x * y - BETA * z];
const move = (p: Vec3, v: Vec3, h: number): Vec3 => [p[0] + h * v[0], p[1] + h * v[1], p[2] + h * v[2]];

export function step(p: Vec3, h = STEP): Vec3 {
  const a = flow(p);
  const b = flow(move(p, a, h / 2));
  const c = flow(move(p, b, h / 2));
  const d = flow(move(p, c, h));
  return [0, 1, 2].map((i) => p[i] + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) as Vec3;
}

/** One long path on the attractor, as x, y, z, x, y, z … */
export function longPath(count: number, start: Vec3 = [-4, -6, 21]): Float32Array {
  let p = start;
  for (let i = 0; i < 4000; i++) p = step(p);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    out.set(p, i * 3);
    p = step(p);
  }
  return out;
}

/**
 * The direction in which specks near p will be pulled apart the most over the next `time` units.
 * It is found from the small changes M of the flow: the direction v that makes |Mv| largest.
 */
export function stretchDirection(p: Vec3, time = 4): Vec3 {
  const steps = Math.round(time / STEP);
  let centre = p;
  const columns: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let i = 0; i < steps; i++) {
    const next = step(centre);
    // How a small arrow is carried along: the flow's derivative, stepped with the centre
    columns.forEach((arrow, k) => {
      const e = 1e-6 / Math.max(1e-12, Math.hypot(...arrow));
      const [up, down] = [step(move(centre, arrow, e)), step(move(centre, arrow, -e))];
      columns[k] = up.map((v, j) => (v - down[j]) / (2 * e)) as Vec3;
    });
    centre = next;
  }
  // Power iteration on MᵀM
  let v: Vec3 = [0.6, 0.64, 0.48];
  for (let i = 0; i < 60; i++) {
    const image = [0, 1, 2].map((j) => columns.reduce((sum, c, k) => sum + c[j] * v[k], 0));
    v = columns.map((c) => c.reduce((sum, x, j) => sum + x * image[j], 0)) as Vec3;
    const size = Math.hypot(...v);
    v = v.map((x) => x / size) as Vec3;
  }
  return v;
}

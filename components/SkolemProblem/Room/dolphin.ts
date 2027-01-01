import * as THREE from 'three';

/**
 * A bottlenose dolphin, 2.5 m from beak to flukes, built from tables of its outline. x runs to the beak, y up, z to its right.
 * `aCo` holds how far along the body a point lies (0 at the beak, 1 at the flukes), how high round it (−1 belly, 1 back), and the part.
 */
const LENGTH = 2.5;
const PART = { body: 0, dorsal: 1, flipper: 2, fluke: 3, eye: 4 };

/** Distance from the beak, top, bottom, half width, and how far the middle line drops */
const OUTLINE: [number, number, number, number, number][] = [
  [0.000, 0.004, 0.004, 0.006, -0.050],
  [0.004, 0.016, 0.014, 0.020, -0.050],
  [0.016, 0.024, 0.023, 0.032, -0.050],
  [0.040, 0.028, 0.029, 0.041, -0.049],
  [0.066, 0.034, 0.035, 0.050, -0.047],
  [0.080, 0.044, 0.040, 0.058, -0.045],
  [0.092, 0.073, 0.047, 0.070, -0.042],
  [0.106, 0.103, 0.056, 0.084, -0.038],
  [0.130, 0.133, 0.076, 0.107, -0.032],
  [0.165, 0.157, 0.106, 0.133, -0.024],
  [0.210, 0.176, 0.139, 0.158, -0.014],
  [0.270, 0.193, 0.172, 0.181, -0.005],
  [0.340, 0.207, 0.198, 0.197, 0.000],
  [0.410, 0.213, 0.211, 0.202, 0.000],
  [0.490, 0.207, 0.207, 0.194, 0.000],
  [0.570, 0.190, 0.187, 0.171, 0.000],
  [0.650, 0.163, 0.155, 0.137, 0.002],
  [0.730, 0.131, 0.117, 0.098, 0.004],
  [0.810, 0.099, 0.081, 0.062, 0.006],
  [0.880, 0.071, 0.053, 0.038, 0.006],
  [0.935, 0.047, 0.034, 0.025, 0.004],
  [0.975, 0.026, 0.020, 0.018, 0.000],
  [0.995, 0.008, 0.008, 0.012, 0.000],
];

/** A smooth curve through the table that never overshoots it */
function outline(t: number, column: number): number {
  const T = OUTLINE;
  let i = 0;
  while (i < T.length - 2 && T[i + 1][0] < t) i++;
  const slope = (j: number) => (j < 0 || j >= T.length - 1 ? 0 : (T[j + 1][column] - T[j][column]) / (T[j + 1][0] - T[j][0]));
  const tangent = (j: number) => {
    const [a, b] = [slope(j - 1), slope(j)];
    if (j === 0) return b;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = T[i + 1][0] - T[i][0];
  const u = Math.min(1, Math.max(0, (t - T[i][0]) / h));
  const [u2, u3] = [u * u, u * u * u];
  return T[i][column] * (2 * u3 - 3 * u2 + 1) + tangent(i) * h * (u3 - 2 * u2 + u) + T[i + 1][column] * (3 * u2 - 2 * u3) + tangent(i + 1) * h * (u3 - u2);
}

type Point = [number, number, number];
const along = (t: number) => LENGTH * (0.5 - t);
const skin = (t: number, a: number): Point => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const drop = outline(t, 4);
  // The back is a little ridged towards the tail, and the sides are fuller than an ellipse in front
  const full = 1 + 0.10 * Math.max(0, 1 - Math.abs(t - 0.33) * 3.2);
  return [along(t), drop + outline(t, s > 0 ? 1 : 2) * s, outline(t, 3) * Math.sign(c) * Math.abs(c) ** (1 / full)];
};

/** A wing section: `u` runs from root to tip, `v` once round it from the trailing edge over the top */
function foil(lead: Point, trail: Point, normal: Point, thick: number, v: number): Point {
  const a = v * 2 * Math.PI;
  const x = 0.5 - 0.5 * Math.cos(a);           // 0 at the trailing edge, 1 in front
  const y = Math.sin(a) * thick * (0.35 + 0.9 * x) * (1 - 0.35 * x * x);
  return [0, 1, 2].map((i) => trail[i] + (lead[i] - trail[i]) * x + normal[i] * y) as Point;
}

const flare = (u: number) => Math.exp(-u / 0.09);

function dorsal(u: number, v: number): Point {
  const y = 0.165 + 0.275 * u;
  const lead = 0.185 - 0.05 * u - 0.315 * u ** 1.9 + 0.11 * flare(u);
  const trail = -0.165 + 0.085 * Math.sin(Math.PI * Math.min(1, u * 1.05) ** 0.75) - 0.045 * u - 0.07 * flare(u);
  const tip = Math.sqrt(Math.max(0, 1 - u ** 7));
  const mid = (lead + trail) / 2;
  return foil([mid + (lead - mid) * tip, y, 0], [mid + (trail - mid) * tip, y, 0], [0, 0, 1], (0.030 * (1 - 0.72 * u) + 0.045 * flare(u)) * tip, v);
}

function flipper(side: number) {
  return (u: number, v: number): Point => {
    const out = 0.43 * u;
    const base: Point = [0.575, -0.092, side * 0.118];
    const way: Point = [-0.50, -0.50, side * 0.70];
    const lead = 0.085 + 0.055 * Math.sin(Math.PI * u) - 0.12 * u ** 2.2 + 0.05 * flare(u);
    const trail = -0.080 - 0.005 * u + 0.05 * u ** 1.5 - 0.03 * flare(u);
    const tip = Math.sqrt(Math.max(0, 1 - u ** 5));
    const mid = (lead + trail) / 2;
    const at = (w: number): Point => [base[0] + way[0] * out + w * 0.95, base[1] + way[1] * out - w * 0.18, base[2] + way[2] * out - side * w * 0.12];
    return foil(at(mid + (lead - mid) * tip), at(mid + (trail - mid) * tip), [0.05, 0.80, side * 0.60], (0.024 * (1 - 0.7 * u) + 0.022 * flare(u)) * tip, v);
  };
}

/** Both flukes in one: u runs from the left tip to the right one */
function flukes(u: number, v: number): Point {
  const s = 2 * u - 1;
  const w = Math.abs(s);
  const lead = -1.095 - 0.20 * w ** 1.45 + 0.09 * Math.exp(-w / 0.10);
  const trail = -1.235 - 0.055 * Math.sin(Math.PI * Math.min(1, w * 1.15)) ** 0.8 - 0.075 * w ** 2 + 0.028 * Math.exp(-w / 0.05);
  const tip = Math.sqrt(Math.max(0, 1 - w ** 9));
  const mid = lead + (trail - lead) * 0.62;
  const y = 0.002 - 0.030 * w * w;
  return foil([mid + (lead - mid) * tip, y, s * 0.335], [mid + (trail - mid) * tip, y, s * 0.335], [0, 1, 0], (0.014 * (1 - 0.6 * w) + 0.022 * Math.exp(-w / 0.09)) * tip, v);
}

/** How many pieces along and round the body, and along and round each fin */
export type Detail = [number, number, number, number];

export function dolphin([rings, sides, spans, chords]: Detail): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const co: number[] = [];
  const index: number[] = [];
  const sheet = (f: (u: number, v: number) => Point, nu: number, nv: number, part: number, label: (u: number, v: number) => [number, number], flip: boolean) => {
    const start = position.length / 3;
    const e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [u, v] = [i / nu, j / nv];
      const p = f(u, v);
      const [a, b] = [f(Math.max(0, u - e), v), f(Math.min(1, u + e), v)];
      const [c, d] = [f(u, v - e), f(u, v + e)];
      const du = b.map((x, k) => x - a[k]);
      const dv = d.map((x, k) => x - c[k]);
      let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
      const size = Math.hypot(...n);
      n = size > 1e-12 ? n.map((x) => (flip ? -x : x) / size) : [part === PART.body ? (u < 0.5 ? 1 : -1) : 0, part === PART.dorsal ? 1 : 0, 0];
      position.push(...p);
      normal.push(...n);
      co.push(...label(u, v), part);
      if (i < nu && j < nv) {
        const o = start + i * (nv + 1) + j;
        const [q, r, s, t] = [o, o + 1, o + nv + 1, o + nv + 2];
        index.push(...(flip ? [q, r, s, r, t, s] : [q, s, r, r, s, t]));
      }
    }
  };
  // More rings in the head, where the shape changes fast
  const spread = (u: number) => 0.995 * (0.42 * u + 0.58 * u ** 2.1);
  sheet((u, v) => skin(spread(Math.min(1, Math.max(0, u))), v * 2 * Math.PI), rings, sides, PART.body, (u, v) => [spread(u), Math.sin(v * 2 * Math.PI)], true);
  const t = (f: (u: number, v: number) => Point) => (u: number, v: number): [number, number] => [0.5 - f(u, v)[0] / LENGTH, u];
  const [left, right] = [flipper(-1), flipper(1)];
  sheet(dorsal, spans, chords, PART.dorsal, t(dorsal), true);
  sheet(left, spans, chords, PART.flipper, t(left), true);
  sheet(right, spans, chords, PART.flipper, t(right), false);
  sheet(flukes, spans * 2, chords, PART.fluke, (u, v) => [0.5 - flukes(u, v)[0] / LENGTH, Math.abs(2 * u - 1)], false);
  if (rings > 40) {
    for (const side of [-1, 1]) {
      const [cx, cy, cz] = skin(0.137, side > 0 ? -0.10 : Math.PI + 0.10);
      const ball = (u: number, v: number): Point => {
        const [a, b] = [u * Math.PI, v * 2 * Math.PI];
        return [cx + 0.017 * Math.cos(a), cy + 0.013 * Math.sin(a) * Math.cos(b), cz - side * 0.005 + 0.013 * Math.sin(a) * Math.sin(b)];
      };
      sheet(ball, 8, 10, PART.eye, () => [0.137, 0], false);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('aCo', new THREE.Float32BufferAttribute(co, 3));
  g.setIndex(index);
  return g;
}

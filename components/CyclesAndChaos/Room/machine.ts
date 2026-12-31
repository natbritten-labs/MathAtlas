import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Valve } from '@/lib/cycles-and-chaos/phillips-room';

/** Where everything stands. x runs along the bench, y up from it, z towards you. */

/** The volume of one unit of the model's water, the same everywhere in the machine */
export const UNIT = 0.006;
/** Seconds that a year takes */
export const YEAR = 1.4;
/** Gravity, for a machine this size about as tall as a person */
export const GRAVITY = 25;
const PLINTH = 0.3;

export interface TankSpec {
  at: [number, number, number];
  /** outside and inside radius, height, thickness of the glass base */
  outer: number;
  inner: number;
  height: number;
  base: number;
}
export type TankId = 'income' | 'bank' | 'treasury' | 'foreign' | 'bowl' | 'basin';

/** How deep `units` of water stand in a tank */
export const depth = (tank: TankSpec, units: number) => (units * UNIT) / (Math.PI * tank.inner ** 2);

export type P3 = [number, number, number];
export interface PipeSpec {
  flow: Valve | 'consumption';
  radius: number;
  points: P3[];
}
/** Where words stand in the scene, and which part of them is there: 0 the left or top edge, 1 the right or bottom one */
export interface Label { at: P3; ax: number; ay: number }
type Shot = [seconds: number, x: number, y: number, z: number, yaw: number, pitch: number, away: number];

export interface Layout {
  tanks: Record<TankId, TankSpec>;
  nozzles: Record<Valve | 'consumption', P3>;
  pipes: PipeSpec[];
  /** The middle of each hand wheel */
  wheels: Record<Valve, P3>;
  labels: Record<Valve, Label>;
  /** The drum of paper, the column it stands on, and the rail beside it on which the pens slide */
  drum: { x: number; radius: number; height: number; post: number };
  rail: [number, number];
  float: [number, number];
  /** Zero on the drum and in the income tank, so that the pen stands as high as the water */
  zero: number;
  /** How high the cord from the float runs */
  cord: number;
  /** How far to each side the two columns under the income tank stand */
  posts: number;
  /** The left and right ends of the wood it all stands on */
  ends: [number, number];
  /** The opening: close on the falling water, down past the valves, and out to the whole machine */
  shots: Shot[];
}

interface Frame {
  bankAt: number; treasuryAt: number; foreignAt: number;
  reservoir: Omit<TankSpec, 'at'>;
  income: Omit<TankSpec, 'at'> & { y: number };
  bowlAt: number;
  /** The arms that carry water to the lower tanks, and the pipes that bring it back over the top */
  arm: number; over: [number, number, number];
  consumptionAt: number; investmentAt: number;
}

function pipework(f: Frame): Pick<Layout, 'tanks' | 'nozzles' | 'pipes' | 'zero' | 'cord'> {
  const { arm, over: [low, mid, high] } = f;
  const { y, ...income } = f.income;
  const foot = PLINTH + 0.06;
  const mouth = y + income.height + 0.04;
  const nozzles: Layout['nozzles'] = {
    consumption: [0.03, mouth, -0.06], investment: [-0.27, mouth, -0.1], government: [0.29, mouth, 0.02], exports: [0.12, mouth, 0.24],
    saving: [f.bankAt, arm - 0.1, 0], taxes: [f.treasuryAt, arm - 0.1, 0], imports: [f.foreignAt, arm - 0.1, 0],
  };
  /** Out of the back of a tank, up behind it, and over to the income tank */
  const riser = (flow: Valve, from: number, x: number, top: number, radius: number): PipeSpec => {
    const [nx, , nz] = nozzles[flow];
    const back = -f.reservoir.outer - 0.2;
    const run: P3[] = [[from, 0.6, -f.reservoir.outer + 0.06], [from, 0.6, back]];
    if (x !== from) run.push([x, 0.6, back]);
    return { flow, radius, points: [...run, [x, top, -0.5], [nx, top, nz], nozzles[flow]] };
  };
  return {
    zero: y + income.base,
    cord: mouth + 0.16,
    nozzles,
    tanks: {
      income: { at: [0, y, 0], ...income },
      bank: { at: [f.bankAt, foot, 0], ...f.reservoir },
      treasury: { at: [f.treasuryAt, foot, 0], ...f.reservoir },
      foreign: { at: [f.foreignAt, foot, 0], ...f.reservoir },
      bowl: { at: [0, f.bowlAt, 0], outer: 0.27, inner: 0.24, height: 0.27, base: 0.05 },
      basin: { at: [0, foot, 0], outer: 0.5, inner: 0.46, height: 0.44, base: 0.07 },
    },
    pipes: [
      { flow: 'consumption', radius: 0.135, points: [[0.3 * Math.sign(f.consumptionAt), 0.58, -0.38], [f.consumptionAt, 0.58, -0.42], [f.consumptionAt, low, -0.3], [0.03, low, -0.06], nozzles.consumption] },
      riser('investment', f.bankAt, f.investmentAt, mid, 0.075),
      riser('government', f.treasuryAt, f.treasuryAt, mid, 0.082),
      riser('exports', f.foreignAt, f.foreignAt, high, 0.066),
      { flow: 'saving', radius: 0.07, points: [[-0.24, arm, 0], [f.bankAt, arm, 0], nozzles.saving] },
      { flow: 'taxes', radius: 0.084, points: [[0.24, arm, 0], [f.treasuryAt, arm, 0], nozzles.taxes] },
      { flow: 'imports', radius: 0.06, points: [[0.16, arm, -0.18], [0.36, arm, -0.3], [f.foreignAt - 0.18, arm, -0.3], [f.foreignAt, arm, 0], nozzles.imports] },
    ],
  };
}

/** For portrait screens: everything stacked up, and narrow */
export const TALL: Layout = {
  ...pipework({
    bankAt: -1.22, treasuryAt: 1.2, foreignAt: 2.16, arm: 2.03, over: [5.02, 5.2, 5.38], bowlAt: 1.86, consumptionAt: 0.86, investmentAt: -2.12,
    reservoir: { outer: 0.46, inner: 0.42, height: 1.5, base: 0.07 },
    income: { y: 2.5, outer: 0.49, inner: 0.445, height: 2.32, base: 0.08 },
  }),
  wheels: { saving: [-0.55, 2.03, 0.2], taxes: [0.5, 2.03, 0.2], imports: [1.7, 2.03, -0.1], investment: [-2.12, 2.65, -0.4], government: [1.2, 3.5, -0.4], exports: [2.16, 2.95, -0.4] },
  labels: {
    saving: { at: [-0.59, 1.8, 0.2], ax: 0.5, ay: 0 }, taxes: { at: [0.53, 1.8, 0.2], ax: 0.5, ay: 0 }, imports: { at: [1.68, 2.26, -0.1], ax: 0.5, ay: 1 },
    investment: { at: [-2.0, 2.24, -0.4], ax: 0, ay: 0 }, government: { at: [1.68, 3.93, -0.4], ax: 0.5, ay: 0.5 }, exports: { at: [1.9, 2.95, -0.4], ax: 1, ay: 0.5 },
  },
  drum: { x: -1.52, radius: 0.42, height: 2.1, post: -1.22 },
  rail: [-0.98, 0.34],
  float: [-0.21, 0.24],
  posts: 0.33,
  ends: [-2.55, 2.85],
  shots: [[0, 0.03, 4.02, 0, 0.42, 0.17, 4.1], [6.5, -0.1, 3.75, 0, 0.14, -0.19, 6.9], [13, 0.35, 1.9, 0, -0.22, 0.12, 8.2], [21, 0.12, 2.5, 0, 0, 0.085, 14.6]],
};

/** For wide screens: low and broad, with the drum out to one side */
export const WIDE: Layout = {
  ...pipework({
    bankAt: -1.7, treasuryAt: 1.76, foreignAt: 3.04, arm: 1.55, over: [3.88, 3.94, 4.1], bowlAt: 1.38, consumptionAt: 1.0, investmentAt: -1.7,
    reservoir: { outer: 0.58, inner: 0.54, height: 1.02, base: 0.07 },
    income: { y: 1.98, outer: 0.545, inner: 0.5, height: 1.68, base: 0.08 },
  }),
  wheels: { saving: [-0.74, 1.55, 0.2], taxes: [0.62, 1.55, 0.2], imports: [2.4, 1.55, -0.1], investment: [-1.7, 2.6, -0.4], government: [1.76, 2.75, -0.4], exports: [3.04, 2.75, -0.4] },
  labels: {
    saving: { at: [-0.76, 1.31, 0.2], ax: 0.5, ay: 0 }, taxes: { at: [0.64, 1.31, 0.2], ax: 0.5, ay: 0 }, imports: { at: [2.4, 1.79, -0.1], ax: 0.5, ay: 1 },
    investment: { at: [-1.44, 2.6, -0.4], ax: 0, ay: 0.5 }, government: { at: [2.02, 2.75, -0.4], ax: 0, ay: 0.5 }, exports: { at: [3.3, 2.75, -0.4], ax: 0, ay: 0.5 },
  },
  drum: { x: -2.98, radius: 0.5, height: 1.6, post: -2.98 },
  rail: [-2.34, 0.4],
  float: [-0.24, 0.27],
  posts: 0.5,
  ends: [-3.62, 3.76],
  shots: [[0, 0.03, 3.08, 0, 0.42, 0.17, 4.1], [6.5, -0.1, 2.9, 0, 0.14, -0.22, 6.2], [13, 0.45, 1.55, 0, -0.26, 0.13, 8.6], [21, 0.05, 2.62, 0, 0, 0.075, 14.9]],
};

export const WHEEL = 0.17;
/** The angle round the drum, from its right-hand side towards you, at which the pens touch it */
export const NIB_ANGLE = 0.62;
const nibAt = ({ drum }: Layout): [number, number] => [drum.x + drum.radius * Math.cos(NIB_ANGLE), drum.radius * Math.sin(NIB_ANGLE)];
export const PULLEY_SIZE = 0.075;
/** The two wheels that carry the cord from the float to the pens */
export const pulleysAt = ({ float, rail, cord }: Layout): P3[] => [[float[0] - PULLEY_SIZE, cord, float[1]], [rail[0] + 0.105, cord, float[1]]];
/** The scale behind the income tank, which the water magnifies */
export const RULER = { width: 0.15, x: -0.125 };
export const rulerZ = (l: Layout) => -l.tanks.income.outer - 0.1;

/** A path with its corners rounded off, as points a small step apart */
export function bent(points: P3[], round: number): THREE.Vector3[] {
  const v = points.map((p) => new THREE.Vector3(...p));
  const out: THREE.Vector3[] = [v[0]];
  const straight = (to: THREE.Vector3) => {
    const from = out[out.length - 1].clone();
    const n = Math.max(1, Math.ceil(from.distanceTo(to) / 0.12));
    for (let i = 1; i <= n; i++) out.push(from.clone().lerp(to, i / n));
  };
  for (let i = 1; i < v.length - 1; i++) {
    const back = v[i - 1].clone().sub(v[i]);
    const on = v[i + 1].clone().sub(v[i]);
    const r = Math.min(round, back.length() * 0.49, on.length() * 0.49);
    const a = v[i].clone().add(back.setLength(r));
    const b = v[i].clone().add(on.setLength(r));
    straight(a);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12;
      out.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(v[i], 2 * t * (1 - t)).addScaledVector(b, t * t));
    }
  }
  straight(v[v.length - 1]);
  return out;
}

/** A tube along a path. `aAlong` is the way along it, and `aTangent` its direction. */
export function tube(path: THREE.Vector3[], radius: number, sides = 20): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const along: number[] = [];
  const tangent: number[] = [];
  const index: number[] = [];
  const side = new THREE.Vector3();
  let far = 0;
  path.forEach((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    // Carry the last sideways direction along, so that the tube does not twist
    if (i === 0) side.crossVectors(t, Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1));
    side.addScaledVector(t, -side.dot(t)).normalize();
    const other = new THREE.Vector3().crossVectors(t, side);
    if (i) far += p.distanceTo(path[i - 1]);
    for (let k = 0; k <= sides; k++) {
      const a = (2 * Math.PI * k) / sides;
      const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      position.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
      normal.push(n.x, n.y, n.z);
      uv.push(k / sides, far);
      along.push(far);
      tangent.push(t.x, t.y, t.z);
      if (i && k) {
        const o = i * (sides + 1) + k;
        index.push(o - sides - 2, o - sides - 1, o - 1, o - sides - 1, o, o - 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  g.setAttribute('aTangent', new THREE.Float32BufferAttribute(tangent, 3));
  g.setIndex(index);
  return g;
}

type Outline = [number, number][];
/** Turned on a lathe: pairs of radius and height, with every corner kept crisp */
function lathe(outline: Outline, x: number, y: number, z: number, sides = 48): THREE.BufferGeometry {
  // Doubling the points splits the normals there
  const parts = outline.slice(1).map((b, i) => new THREE.LatheGeometry([new THREE.Vector2(...outline[i]), new THREE.Vector2(...b)], sides));
  return mergeGeometries(parts).translate(x, y, z);
}
const rod = (a: P3, b: P3, r: number) => {
  const g = tube([new THREE.Vector3(...a), new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), 0.5), new THREE.Vector3(...b)], r, 14);
  g.deleteAttribute('aAlong');
  g.deleteAttribute('aTangent');
  return g;
};
const ball = (x: number, y: number, z: number, r: number) => new THREE.SphereGeometry(r, 24, 16).translate(x, y, z);
/** A collar round a pipe, with a raised band at each end, lying along `way` */
function collar(at: P3, way: THREE.Vector3, r: number, long = 0.1): THREE.BufferGeometry {
  const h = long / 2;
  const g = lathe([[r, -h], [r * 1.42, -h], [r * 1.5, -h + 0.008], [r * 1.5, -h + 0.024], [r * 1.42, -h + 0.03], [r * 1.18, -h + 0.034],
    [r * 1.18, h - 0.034], [r * 1.42, h - 0.03], [r * 1.5, h - 0.024], [r * 1.5, h - 0.008], [r * 1.42, h], [r, h]], 0, 0, 0, 28);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way)).translate(...at);
}
const ring = (outer: number, inner: number, h: number): Outline =>
  [[inner, 0], [outer - 0.012, 0], [outer, 0.012], [outer, h - 0.012], [outer - 0.012, h], [inner, h], [inner, 0]];

/** Everything that is made of brass and does not move */
export function brasswork(l: Layout): THREE.BufferGeometry {
  const { tanks: TANKS, drum: DRUM, rail: RAIL, zero: ZERO, cord: PULLEY, wheels: WHEELS, pipes: PIPES } = l;
  const parts: THREE.BufferGeometry[] = [];
  // A turned foot under each tank on the plinth
  for (const id of ['bank', 'treasury', 'foreign', 'basin'] as const) {
    const { at: [x, , z], outer } = TANKS[id];
    parts.push(lathe([[outer + 0.09, 0], [outer + 0.09, 0.02], [outer + 0.075, 0.035], [outer + 0.035, 0.04], [outer + 0.035, 0.105], [outer + 0.022, 0.12], [outer + 0.002, 0.12]], x, PLINTH, z, 72));
  }
  // The collar that carries the income tank, on two columns behind it
  const { outer, at: [, y] } = TANKS.income;
  parts.push(lathe([[0.1, -0.03], [outer + 0.02, -0.03], [outer + 0.075, -0.012], [outer + 0.09, 0.01], [outer + 0.075, 0.034], [outer + 0.03, 0.04], [outer + 0.03, 0.12], [outer + 0.045, 0.13], [outer + 0.045, 0.15], [outer + 0.002, 0.155]], 0, y, 0, 80));
  parts.push(lathe([[0.1, 0], [0.13, -0.02], [0.115, -0.05], [0.125, -0.07], [0.115, -0.09]], 0, y - 0.03, 0, 40));
  // A crown round its rim, tied down to the collar by thin rods
  const top = y + TANKS.income.height;
  parts.push(lathe(ring(outer + 0.055, outer + 0.004, 0.05), 0, top - 0.09, 0, 80));
  for (const a of [0.25, 0.75, 1.25, 1.75].map((k) => k * Math.PI + 0.35)) {
    const [x, z] = [Math.cos(a) * (outer + 0.045), Math.sin(a) * (outer + 0.045)];
    parts.push(rod([x, y + 0.02, z], [x, top - 0.02, z], 0.011), ball(x, top, z, 0.026));
  }
  for (const side of [-1, 1]) {
    const x = side * l.posts;
    parts.push(column(x, -0.56, PLINTH, y - 0.03));
    parts.push(rod([x, y - 0.02, -0.56], [x * 0.9, y - 0.02, -0.3], 0.03));
  }
  // The bowl hangs from the arms
  const bowl = TANKS.bowl;
  parts.push(lathe(ring(bowl.outer + 0.02, bowl.outer - 0.05, 0.03), 0, bowl.at[1] - 0.03, 0, 60));
  parts.push(lathe([[0.001, -0.1], [0.02, -0.095], [0.03, -0.07], [0.02, -0.05], [0.05, -0.04], [bowl.outer - 0.05, -0.01]], 0, bowl.at[1], 0, 40));
  // The drum stands on a clockwork box, on its own column
  const box = ZERO - 0.28;
  parts.push(column(DRUM.post, -0.62, PLINTH, box), rod([DRUM.post, box - 0.02, -0.62], [DRUM.x, box - 0.02, -0.1], 0.035));
  parts.push(lathe([[0.001, 0], [0.3, 0], [0.33, 0.015], [0.33, 0.035], [0.3, 0.05], [0.28, 0.06], [0.28, 0.17], [0.31, 0.18], [0.31, 0.2], [0.05, 0.215]], DRUM.x, box, 0, 64));
  parts.push(rod([DRUM.x, box + 0.2, 0], [DRUM.x, ZERO + DRUM.height + 0.17, 0], 0.02), ball(DRUM.x, ZERO + DRUM.height + 0.19, 0, 0.035));
  // The rail the pens slide on, and the two wheels that carry the cord from the float
  parts.push(rod([RAIL[0], box + 0.06, RAIL[1]], [RAIL[0], PULLEY + 0.02, RAIL[1]], 0.013), ball(RAIL[0], PULLEY + 0.03, RAIL[1], 0.024));
  parts.push(rod([RAIL[0], box + 0.06, RAIL[1]], [DRUM.x, box + 0.03, 0], 0.016));
  // Collars where pipes begin, bend and end
  const up = new THREE.Vector3(0, 1, 0);
  for (const { points, radius } of PIPES) {
    const end = points[points.length - 1];
    parts.push(collar([end[0], end[1] + 0.045, end[2]], up, radius * 0.95, 0.12));
    points.slice(0, -1).forEach((a, i) => {
      const b = points[i + 1];
      const way = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const long = way.length();
      way.normalize();
      const put = (s: number) => parts.push(collar([a[0] + way.x * s, a[1] + way.y * s, a[2] + way.z * s], way, radius, 0.09));
      if (i === 0) put(0.05);
      if (long > 0.75) { if (i > 0) put(0.22); put(long - 0.22); }
      if (long > 3) put(long * 0.52);
    });
  }
  // Valve bodies: a ball on the pipe, and a stem out to the wheel
  for (const { radius, flow } of PIPES) {
    if (flow === 'consumption') continue;
    const [x, vy, z] = WHEELS[flow];
    // The wheel stands in front of the pipe
    const pipe = z - 0.2;
    const body = radius * 1.75;
    parts.push(ball(x, vy, pipe, body));
    const way = flow === 'saving' || flow === 'taxes' || flow === 'imports' ? new THREE.Vector3(1, 0, 0) : up;
    for (const s of [-1, 1]) parts.push(collar([x + way.x * s * body, vy + way.y * s * body, pipe], way, radius, 0.06));
    parts.push(rod([x, vy, pipe], [x, vy, z + 0.02], 0.017), collar([x, vy, pipe + body + 0.02], new THREE.Vector3(0, 0, 1), 0.026, 0.05));
  }
  // A pipe under the tanks joins the three that lend to each other
  const [first, last, out] = [TANKS.bank.at[0], TANKS.foreign.at[0], TANKS.bank.outer + 0.14];
  parts.push(rod([first, PLINTH + 0.05, out], [last, PLINTH + 0.05, out], 0.028));
  for (const x of [first, TANKS.treasury.at[0], last]) parts.push(rod([x, PLINTH + 0.05, out], [x, PLINTH + 0.05, out - 0.2], 0.028), ball(x, PLINTH + 0.05, out, 0.045));
  // Clips that hold the scale behind the income tank
  for (const h of [y + 0.12, top - 0.06]) parts.push(rod([RULER.x, h, rulerZ(l) - 0.03], [RULER.x, h, rulerZ(l) + 0.02], 0.014), ball(RULER.x, h, rulerZ(l) + 0.015, 0.022));
  return merged(parts);
}
function column(x: number, z: number, from: number, to: number): THREE.BufferGeometry {
  const h = to - from;
  return lathe([[0.1, 0], [0.1, 0.02], [0.085, 0.035], [0.055, 0.045], [0.045, 0.07], [0.052, 0.085], [0.036, 0.1], [0.036, h - 0.12],
    [0.05, h - 0.105], [0.044, h - 0.09], [0.06, h - 0.06], [0.075, h - 0.045], [0.075, h - 0.01], [0.06, h]], x, from, z, 32);
}
function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = mergeGeometries(flat);
  parts.forEach((g) => g.dispose());
  return out;
}

export function plinth({ ends: [left, right] }: Layout): THREE.BufferGeometry {
  const mid = (left + right) / 2;
  return merged([
    new RoundedBoxGeometry(right - left, 0.1, 1.85, 4, 0.03).translate(mid, 0.05, 0),
    new RoundedBoxGeometry(right - left - 0.14, 0.22, 1.7, 4, 0.03).translate(mid, 0.19, 0),
  ]);
}

/** A hand wheel, facing you, with its middle at the origin: the metal, and a coloured disc in its hub */
export function wheel(): { metal: THREE.BufferGeometry; disc: THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = [new THREE.TorusGeometry(WHEEL, 0.021, 14, 56)];
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5 + Math.PI / 2;
    parts.push(rod([0.04 * Math.cos(a), 0.04 * Math.sin(a), 0.004], [WHEEL * Math.cos(a), WHEEL * Math.sin(a), 0], 0.012));
  }
  const turn = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
  parts.push(turn(lathe([[0.001, -0.03], [0.05, -0.03], [0.062, -0.015], [0.062, 0.012], [0.055, 0.022], [0.046, 0.022], [0.046, 0.014]], 0, 0, 0, 36)));
  return { metal: merged(parts), disc: turn(lathe([[0.046, 0.014], [0.03, 0.022], [0.001, 0.025]], 0, 0, 0, 32)) };
}

/** A small grooved wheel for a cord, turning in the plane of the machine */
export function pulley(r: number): THREE.BufferGeometry {
  const g = [lathe([[0.012, -0.02], [r, -0.02], [r - 0.014, 0], [r, 0.02], [0.012, 0.02]], 0, 0, 0, 40).rotateX(Math.PI / 2)];
  g.push(rod([0, 0, -0.07], [0, 0, 0.05], 0.012), ball(0, 0, 0.05, 0.02));
  for (let i = 0; i < 3; i++) g.push(new THREE.SphereGeometry(0.012, 10, 8).translate(r * 0.55 * Math.cos(i * 2.094), r * 0.55 * Math.sin(i * 2.094), 0.02));
  return merged(g);
}

/** A pen on its slide, drawn as if the rail were at the origin */
export function pen(l: Layout): THREE.BufferGeometry {
  const nib = nibAt(l);
  const [dx, dz] = [nib[0] - l.rail[0], nib[1] - l.rail[1]];
  const long = Math.hypot(dx, dz);
  const [ux, uz] = [dx / long, dz / long];
  const at = (s: number, y = 0): P3 => [ux * s, y, uz * s];
  return merged([
    lathe([[0.014, -0.045], [0.03, -0.045], [0.036, -0.035], [0.036, 0.035], [0.03, 0.045], [0.014, 0.045]], 0, 0, 0, 28),
    rod(at(0.02), at(long - 0.06), 0.009),
    rod(at(long - 0.07), at(long - 0.004), 0.005),
    ball(...at(long - 0.07), 0.016),
  ]);
}

export function lampShade(): { metal: THREE.BufferGeometry; bulb: THREE.BufferGeometry } {
  return {
    metal: merged([lathe([[0.62, 0], [0.6, 0.012], [0.44, 0.18], [0.2, 0.3], [0.09, 0.36], [0.09, 0.5], [0.03, 0.53], [0.012, 0.56], [0.012, 6]], 0, 0, 0, 72),
      lathe([[0.085, 0.36], [0.19, 0.29], [0.43, 0.17], [0.59, 0.005], [0.62, 0]], 0, 0, 0, 72)]),
    bulb: new THREE.SphereGeometry(0.11, 24, 18).translate(0, 0.12, 0),
  };
}

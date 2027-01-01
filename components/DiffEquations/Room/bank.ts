import * as THREE from 'three';
import { makeRng, type Rng } from '@/lib/mechanics/numerics';

/** The river is the plane y = 0 and the bank lies along x, with z towards the viewer. Metres. */
interface Tree { x: number; z: number; high: number; wide: number; deep: number; clumps: number; rosettes: number; flies: number; leaf: number; roots: number }

/** Where the leaf with the two insects of the opening hangs. It is only seen close to, and the river only after it has gone dark. */
export const HERO = new THREE.Vector3(0.5, 4.3, 6.0);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

function trees(small: boolean, tall: boolean): Tree[] {
  const less = small ? 0.5 : 1;
  const great: Tree = tall
    ? { x: 0, z: 0, high: 10.4, wide: 10.4, deep: 8, clumps: 40, rosettes: 7600 * (small ? 0.55 : 1), flies: small ? 1500 : 2400, leaf: small ? 0.21 : 0.165, roots: 15 }
    : { x: 2.6, z: 0, high: 9.8, wide: 17.5, deep: 9, clumps: 60, rosettes: 10500 * less, flies: small ? 1500 : 2600, leaf: small ? 0.23 : 0.165, roots: 19 };
  const other = (x: number, z: number, high: number, wide: number): Tree => ({ x, z, high, wide, deep: wide * 0.6, clumps: 22, rosettes: 1300 * less, flies: small ? 170 : 350, leaf: 0.25 * (small ? 1.3 : 1), roots: 8 });
  const side = tall ? 1 : 0;
  return [great,
    other(-12.2 + 1.2 * side, -2.6, 6.4, 8.6), other(-22.5 + 2 * side, -7, 7.6, 10), other(-35, -13, 8.6, 12), other(-51, -22, 10, 15),
    other(18.4 - 6.2 * side, -3.4, 6.9, 8.8), other(29.5 - 7 * side, -8.5, 8.4, 11), other(43 - 6 * side, -15, 9, 13), other(62 - 4 * side, -26, 11, 17)];
}

/** Rows of the texture that tells every shader where each light is and how bright: insects first, then clumps, then whole trees */
export const LIGHT_ROW = 128;

export interface Grove {
  leaves: THREE.InstancedBufferGeometry;
  wood: THREE.BufferGeometry;
  /** Places of the insects, x, y, z in turn */
  flies: Float32Array;
  /** Which clump each insect sits in */
  clumpOf: Uint16Array;
  /** Middle of every clump, and the tree that it belongs to */
  clumps: { at: THREE.Vector3; tree: number }[];
  trees: THREE.Vector3[];
}

/** A net of tubes for trunks, roots and boughs */
class Wood {
  position: number[] = [];
  normal: number[] = [];
  along: number[] = [];
  from: number[] = []; // the clumps whose light it gets: the first, and how many
  index: number[] = [];
  tube(points: THREE.Vector3[], width: (t: number) => number, sides: number, lit: [number, number]) {
    const start = this.position.length / 3;
    const across = V(0, 0, 0), over = V(0, 0, 0), way = V(0, 0, 0);
    let long = 0;
    let side = V(1, 0, 0.13);
    points.forEach((p, i) => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      way.subVectors(b, a).normalize();
      if (i) long += p.distanceTo(points[i - 1]);
      side = side.addScaledVector(way, -side.dot(way)).normalize();
      across.copy(side);
      over.crossVectors(way, across);
      const w = width(i / (points.length - 1));
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * 2 * Math.PI;
        const n = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(over, Math.sin(angle));
        this.position.push(p.x + n.x * w, p.y + n.y * w, p.z + n.z * w);
        this.normal.push(n.x, n.y, n.z);
        this.along.push(k / sides, long, w);
        this.from.push(...lit);
        if (i && k) {
          const o = start + i * (sides + 1) + k;
          this.index.push(o, o - 1, o - sides - 2, o, o - sides - 2, o - sides - 1);
        }
      }
    });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('aAlong', new THREE.Float32BufferAttribute(this.along, 3));
    g.setAttribute('aFrom', new THREE.Float32BufferAttribute(this.from, 2));
    g.setIndex(this.index);
    return g;
  }
}

const curve = (points: THREE.Vector3[], n: number) => new THREE.CatmullRomCurve3(points).getPoints(n);

/** Height of the muddy bank */
const mud = (x: number, z: number) => {
  const shore = 0.9 * Math.sin(x * 0.21 + 1) + 0.5 * Math.sin(x * 0.57) - 1.4 - Math.max(0, Math.abs(x - 2) - 6) * 0.36;
  const d = shore - z;
  return Math.min(0.5, 0.11 * d) + 0.05 * Math.sin(x * 3.1 + z) * Math.sin(z * 2.3 - x * 0.7) - 0.02;
};

export function createGrove(small: boolean, tall: boolean): Grove {
  const rng: Rng = makeRng(28);
  const { uniform: any } = rng;
  const spread = (a: number, b: number) => a + (b - a) * any();
  const wood = new Wood();
  const clumps: Grove['clumps'] = [];
  const flies: number[] = [HERO.x, HERO.y, HERO.z, HERO.x - 0.017, HERO.y, HERO.z];
  const clumpOf: number[] = [0, 0];
  const plan = trees(small, tall);
  interface Rosette { /** How high on its pad, −1 to 1 */ top: number; at: THREE.Vector3; axis: THREE.Vector3; clump: number; tree: number; deep: number; leaf: number }
  const rosettes: Rosette[] = [];

  plan.forEach((tree, t) => {
    const first = clumps.length;
    const great = t === 0;
    const middle = V(tree.x, tree.high * (tall && great ? 0.49 : 0.53), tree.z);
    const half = V(tree.wide / 2, tree.high * 0.365, tree.deep / 2);
    const size = Math.cbrt((half.x * half.y * half.z) / tree.clumps) * 1.2;
    // Pads of leaves over a wide dome, more of them on the side that is seen
    const pads: { at: THREE.Vector3; r: number }[] = [];
    for (let tries = 0; pads.length < tree.clumps && tries < 6000; tries++) {
      const a = any() * 2 * Math.PI, up = spread(-0.62, 1);
      const out = Math.sqrt(Math.max(0, 1 - up * up));
      const far = Math.cbrt(spread(0.22, 1)) * (0.86 + 0.1 * Math.sin(3 * a + t) + 0.07 * Math.sin(5 * a + 2 * t));
      const d = V(Math.cos(a) * out, up, Math.sin(a) * out);
      if (d.z < -0.35 && any() < 0.7) continue;
      const at = d.clone().multiply(half).multiplyScalar(far).add(middle);
      const r = size * spread(0.74, 1.2) * (1 - 0.22 * Math.max(0, up));
      const gap = tries < 4000 ? 1.12 : 0.8;
      if (pads.some((p) => Math.hypot(p.at.x - at.x, (p.at.y - at.y) * 1.7, p.at.z - at.z) < (p.r + r) * gap * 0.62)) continue;
      if (great && at.distanceTo(HERO) < r + 0.55) continue;
      pads.push({ at, r });
    }
    for (const p of pads) clumps.push({ at: p.at, tree: t });
    const lit: [number, number] = [first, pads.length];

    // ---- wood
    const thick = (great ? 0.34 : 0.22) * (tree.high / 10);
    const crown = V(tree.x + spread(-0.3, 0.3), tree.high * 0.36, tree.z);
    const foot = V(tree.x, tree.high * 0.13, tree.z);
    const trunk = curve([foot, V(tree.x + 0.12, tree.high * 0.24, tree.z + 0.1), crown, V(crown.x - 0.15, tree.high * 0.55, tree.z), V(crown.x + 0.3, tree.high * 0.74, tree.z)], 22);
    wood.tube(trunk, (s) => thick * (1.05 - 0.78 * s) * (1 + 0.5 * Math.exp(-s * 14)), great ? 14 : 7, lit);
    for (let i = 0; i < tree.roots; i++) {
      // Stilt roots leave the trunk, arch over and come down into the water
      const a = (i / tree.roots) * 2 * Math.PI + spread(-0.2, 0.2);
      const h = foot.y * spread(0.75, 1) + (i % 3) * tree.high * 0.045;
      const reach = tree.high * spread(0.11, 0.33) * (0.75 + 0.25 * Math.abs(Math.cos(a)));
      const d = V(Math.cos(a), 0, Math.sin(a) * 0.8);
      const at = (s: number, y: number) => V(tree.x, y, tree.z).addScaledVector(d, reach * s);
      const path = curve([at(0.02, h), at(0.28, h * 1.10), at(0.62, h * 0.82), at(0.88, h * 0.34), at(1, -0.25)], great ? 18 : 9);
      const w = thick * spread(0.2, 0.34);
      wood.tube(path, (s) => w * (1.25 - 0.5 * s), great ? 8 : 5, lit);
      if (great && any() < 0.75) {
        const from = path[Math.floor(spread(7, 12))];
        const b = a + spread(-0.9, 0.9), far = spread(0.4, 1.1);
        const end = V(from.x + Math.cos(b) * far, -0.25, from.z + Math.sin(b) * far);
        wood.tube(curve([from, V((from.x * 0.45 + end.x * 0.55), from.y * 0.86, (from.z * 0.45 + end.z * 0.55)), end], 10), (s) => w * 0.62 * (1.1 - 0.4 * s), 6, lit);
      }
    }
    const sectors = great ? 9 : 5;
    const boughs = Array.from({ length: sectors }, (_, k) => {
      const a = ((k + 0.5) / sectors) * 2 * Math.PI + spread(-0.2, 0.2);
      const from = trunk[Math.floor(spread(9, 17))];
      const end = V(Math.cos(a) * half.x * 0.52, spread(-0.12, 0.3) * half.y, Math.sin(a) * half.z * 0.5).add(middle);
      const path = curve([from, from.clone().lerp(end, 0.45).add(V(0, -0.02 * tree.high, 0)), end], great ? 14 : 7);
      wood.tube(path, (s) => thick * (0.5 - 0.27 * s), great ? 8 : 5, lit);
      return path;
    });
    pads.forEach((pad, k) => {
      let from = trunk[trunk.length - 1];
      for (const path of [...boughs, trunk.slice(12)]) for (const p of path) if (p.y < pad.at.y + 0.3 && p.distanceTo(pad.at) < from.distanceTo(pad.at)) from = p;
      const end = pad.at.clone().add(V(0, -pad.r * 0.1, 0));
      wood.tube(curve([from, from.clone().lerp(end, 0.55).add(V(spread(-0.2, 0.2), -pad.r * 0.28, 0)), end], great ? 9 : 4), (s) => thick * (0.21 - 0.12 * s), great ? 6 : 4, lit);

      // Leaves stand in rosettes at the ends of twigs, on the outside of the pad
      const count = Math.round(tree.rosettes / pads.length);
      const mine: Rosette[] = [];
      for (let i = 0; i < count; i++) {
        const a = any() * 2 * Math.PI, y = spread(-0.5, 1), o = Math.sqrt(1 - y * y);
        const d = V(Math.cos(a) * o, y, Math.sin(a) * o);
        const shell = spread(0.72, 1.04) * (0.9 + 0.14 * Math.sin(4 * a + k) * o);
        const at = V(d.x * pad.r, d.y * pad.r * 0.62, d.z * pad.r).multiplyScalar(shell).add(pad.at);
        let deep = 1;
        for (const other of pads) if (other !== pad) deep = Math.min(deep, Math.hypot(at.x - other.at.x, (at.y - other.at.y) / 0.62, at.z - other.at.z) / other.r);
        if (deep < 0.72) continue;
        const axis = d.clone().multiplyScalar(0.62).add(V(spread(-0.25, 0.25), 0.62, spread(-0.25, 0.25))).normalize();
        mine.push({ top: d.y, at, axis, clump: first + k, tree: t, deep: Math.min(1, (deep - 0.6) / 0.4) * (0.1 + 0.9 * Math.min(1, Math.max(0, (d.y + 0.42) / 1.15))), leaf: tree.leaf });
      }
      if (great) for (let i = 0; i < 7 && mine.length; i++) {
        const to = mine[Math.floor(any() * mine.length)].at;
        wood.tube(curve([end, end.clone().lerp(to, 0.5).add(V(0, -0.08, 0)), to], 5), (s) => 0.021 * (1.2 - s * 0.8), 4, lit);
      }
      rosettes.push(...mine);
      // They gather on the upper and outer leaves, and more in some places than in others
      const here = Math.round((tree.flies / pads.length) * (0.3 + 1.4 * ((k * 0.618034) % 1)));
      for (let i = 0; i < here && mine.length; i++) {
        let r = mine[Math.floor(any() * mine.length)];
        for (let tries = 0; tries < 6 && r.top + 0.15 < any(); tries++) r = mine[Math.floor(any() * mine.length)];
        const p = r.at.clone().addScaledVector(r.axis, 0.32 * tree.leaf).add(V(spread(-1, 1), spread(-1, 1), spread(-1, 1)).multiplyScalar(0.4 * tree.leaf));
        flies.push(p.x, p.y, p.z);
        clumpOf.push(first + k);
      }
    });
  });

  // ---- the dark wood behind, without insects, and the bank with its breathing roots
  const n = flies.length / 3;
  const bushes = small ? 34 : 58;
  for (let b = 0; b < bushes; b++) {
    const x = (small ? 0.62 : 1) * (-74 + (156 * (b + any() * 0.7)) / bushes);
    const at = V(x, 0.3, -7.5 - Math.abs(x - 2) * 0.40 - any() * 2.5), r = spread(1.5, 2.6);
    for (let i = 0; i < (small ? 60 : 90); i++) {
      const a = any() * Math.PI, y = any(), o = Math.sqrt(1 - y * y);
      const d = V(Math.cos(a) * o, y, Math.sin(a) * o);
      rosettes.push({ top: 0, at: V(d.x * r, d.y * r * 1.35, d.z * r).multiplyScalar(spread(0.8, 1.05)).add(at), axis: d.clone().add(V(0, 0.5, 0)).normalize(), clump: -1, tree: -1, deep: 0.25 + 0.3 * y, leaf: small ? 0.42 : 0.34 });
    }
  }
  const all: [number, number] = [0, clumps.length];
  const spikes = small ? 110 : 260;
  for (let i = 0; i < spikes; i++) {
    const x = spread(-20, 24), z = spread(-5, 2.6) - Math.max(0, Math.abs(x - 2) - 7) * 0.3;
    const y = Math.max(-0.1, mud(x, z)), h = spread(0.14, 0.42);
    wood.tube([V(x, y - 0.1, z), V(x + 0.01, y + h * 0.6, z), V(x + spread(-0.04, 0.04), y + h, z)], (s) => 0.028 * (1.05 - s), 4, all);
  }
  const [nx, nz] = small ? [90, 14] : [170, 24];
  const start = wood.position.length / 3;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = -90 + (185 * i) / nx, z = 1.5 - 46 * (j / nz) ** 1.6;
    const e = 0.05;
    const normal = V(mud(x - e, z) - mud(x + e, z), 2 * e, mud(x, z - e) - mud(x, z + e)).normalize();
    wood.position.push(x, mud(x, z), z);
    wood.normal.push(normal.x, normal.y, normal.z);
    wood.along.push(x, z, 9);
    wood.from.push(...all);
    if (i && j) { const o = start + j * (nx + 1) + i; wood.index.push(o, o - 1, o - nx - 2, o, o - nx - 2, o - nx - 1); }
  }

  // ---- leaves, each with the insects and the clumps that light it
  const cells = new Map<string, number[]>();
  const cell = (x: number, y: number, z: number) => `${Math.floor(x / 0.8)},${Math.floor(y / 0.8)},${Math.floor(z / 0.8)}`;
  for (let i = 0; i < n; i++) {
    const key = cell(flies[i * 3], flies[i * 3 + 1], flies[i * 3 + 2]);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key)!.push(i);
  }
  const lights = (r: Rosette): [number[], number[]] => {
    if (r.tree < 0) {
      const order = plan.map((t, i) => ({ i, d: (t.x - r.at.x) ** 2 + (t.z - r.at.z) ** 2 })).sort((a, b) => a.d - b.d);
      const at = n + clumps.length;
      return [[-1, -1, -1], [at + order[0].i, at + order[1].i, at + order[2].i]];
    }
    const near: { i: number; d: number }[] = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const i of cells.get(cell(r.at.x + 0.8 * x, r.at.y + 0.8 * y, r.at.z + 0.8 * z)) ?? []) near.push({ i, d: (flies[i * 3] - r.at.x) ** 2 + (flies[i * 3 + 1] - r.at.y) ** 2 + (flies[i * 3 + 2] - r.at.z) ** 2 });
    near.sort((a, b) => a.d - b.d);
    let next = -1, best = Infinity;
    clumps.forEach((c, i) => { const d = c.at.distanceToSquared(r.at); if (c.tree === r.tree && i !== r.clump && d < best) { best = d; next = i; } });
    return [[0, 1, 2].map((k) => near[k]?.i ?? -1), [n + r.clump, n + next, n + clumps.length + r.tree]];
  };
  const PER = 7;
  const total = rosettes.length * PER;
  const data = { place: new Float32Array(total * 4), turn: new Float32Array(total * 4), kind: new Float32Array(total * 2), near: new Float32Array(total * 3), far: new Float32Array(total * 3) };
  // In a random order, so that the reflection can make do with the first of them
  const order = Uint32Array.from({ length: rosettes.length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(any() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const [X, Y, Z, basis, turn] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), new THREE.Matrix4(), new THREE.Quaternion()];
  order.forEach((which, i) => {
    const r = rosettes[which];
    const [near, far] = lights(r);
    const side = V(any() - 0.5, any() - 0.5, any() - 0.5).cross(r.axis).normalize();
    const other = r.axis.clone().cross(side);
    const from = any() * 7;
    for (let k = 0; k < PER; k++) {
      const o = i * PER + k;
      const a = from + k * 2.4 + spread(-0.25, 0.25);
      const open = k < 2 ? spread(0.2, 0.7) : k < 5 ? spread(0.8, 1.35) : spread(1.3, 2.0);
      Y.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a)).multiplyScalar(Math.sin(open)).addScaledVector(r.axis, Math.cos(open)).normalize();
      X.crossVectors(Y, r.axis).normalize();
      if (X.lengthSq() < 0.5) X.crossVectors(Y, UP).normalize();
      Z.crossVectors(X, Y);
      turn.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
      data.place.set([r.at.x, r.at.y, r.at.z, r.leaf * spread(0.72, 1.12)], o * 4);
      data.turn.set([turn.x, turn.y, turn.z, turn.w], o * 4);
      data.kind.set([any(), r.deep], o * 2);
      data.near.set(near, o * 3);
      data.far.set(far, o * 3);
    }
  });

  // A leaf is folded a little along its middle and hangs at its tip
  const shape: number[] = [0, 0, 0];
  for (const [y, w] of [[0.25, 0.72], [0.55, 1], [0.82, 0.62]]) shape.push(-w, y, 0, 0, y, 0, w, y, 0);
  shape.push(0, 1, 0);
  const index = [0, 2, 1, 0, 3, 2];
  for (const a of [1, 4]) index.push(a, a + 1, a + 4, a, a + 4, a + 3, a + 1, a + 2, a + 5, a + 1, a + 5, a + 4);
  index.push(7, 8, 10, 8, 9, 10);
  const leaves = new THREE.InstancedBufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(shape, 3));
  leaves.setIndex(index);
  leaves.setAttribute('aPlace', new THREE.InstancedBufferAttribute(data.place, 4));
  leaves.setAttribute('aTurn', new THREE.InstancedBufferAttribute(data.turn, 4));
  leaves.setAttribute('aKind', new THREE.InstancedBufferAttribute(data.kind, 2));
  leaves.setAttribute('aNear', new THREE.InstancedBufferAttribute(data.near, 3));
  leaves.setAttribute('aFar', new THREE.InstancedBufferAttribute(data.far, 3));
  leaves.instanceCount = total;

  return {
    leaves, wood: wood.geometry(), flies: new Float32Array(flies), clumpOf: Uint16Array.from(clumpOf), clumps,
    trees: plan.map((t) => V(t.x, t.high * 0.6, t.z)),
  };
}

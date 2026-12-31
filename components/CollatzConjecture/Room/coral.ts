import * as THREE from 'three';
import { follow, growReef, nearReef, shapeGuest, shapeReef, sharing, sharingOfAll, wayDown, type Guest, type Plot } from '@/lib/collatz/reef';
import { smooth } from '@/components/shared/room/stage';
import { GROW } from './shaders';
import { ground, polypShape, tubeShape } from './shapes';

type Three = [number, number, number];

/** Room for the numbers a visitor types: the longest path to 1 from below 10¹² has 1,348 steps */
const SPARE = 1400;
const ALWAYS = -1e6;

/** Small corals round the great one: each is all the numbers at most `within` steps from 1, with bends of its own */
const COLONIES: { within: number; x: number; z: number; size: number; turn: number; kind: number; halving: number; lean: number; fair: number }[] = [
  { within: 20, x: -8.6, z: 1.6, size: 0.27, turn: 0.4, kind: 1, halving: 0.34, lean: 0.15, fair: 0.4 },
  { within: 20, x: 11.6, z: 3.4, size: 0.34, turn: -0.4, kind: 2, halving: 0.26, lean: -0.1, fair: 0.5 },
  { within: 21, x: -14.4, z: 0.4, size: 0.44, turn: 0.3, kind: 3, halving: 0.30, lean: -0.1, fair: 0.4 },
  { within: 21, x: 17.6, z: -7.5, size: 0.62, turn: 0.2, kind: 1, halving: 0.34, lean: 0.1, fair: 0.5 },
  { within: 21, x: -20, z: -12, size: 0.74, turn: -0.2, kind: 2, halving: 0.30, lean: -0.2, fair: 0.4 },
  { within: 21, x: 26, z: -14, size: 0.95, turn: 0, kind: 3, halving: 0.34, lean: 0.2, fair: 0.4 },
  { within: 17, x: 5.2, z: 5.2, size: 0.17, turn: 0.4, kind: 1, halving: 0.36, lean: 0, fair: 0.4 },
  { within: 12, x: -1.15, z: 1.0, size: 0.075, turn: 0.4, kind: 2, halving: 0.36, lean: 0.1, fair: 0.4 },
  { within: 11, x: 1.25, z: 0.75, size: 0.07, turn: -0.6, kind: 3, halving: 0.34, lean: -0.1, fair: 0.4 },
  { within: 12, x: -2.05, z: 0.3, size: 0.09, turn: 0.1, kind: 1, halving: 0.30, lean: 0.2, fair: 0.5 },
  { within: 10, x: 0.55, z: 1.45, size: 0.06, turn: 0.9, kind: 1, halving: 0.38, lean: 0, fair: 0.3 },
  { within: 14, x: -2.7, z: 2.3, size: 0.13, turn: 0.2, kind: 3, halving: 0.36, lean: 0.2, fair: 0.4 },
  { within: 15, x: 2.5, z: 1.7, size: 0.14, turn: -0.3, kind: 2, halving: 0.33, lean: -0.3, fair: 0.4 },
  { within: 21, x: -29, z: -19, size: 0.95, turn: 0.3, kind: 1, halving: 0.30, lean: 0, fair: 0.4 },
];

/** Radius of a stem by how many paths run through it */
const stout = (paths: number) => 0.027 * paths ** 0.275;

/** How open to the water each place is, from 0 deep among the branches to 1 outside */
function openness(at: ArrayLike<number>, n: number, reach: number): Float32Array {
  const key = (x: number, y: number, z: number) => `${Math.floor(x / reach)},${Math.floor(y / reach)},${Math.floor(z / reach)}`;
  const cells = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = key(at[3 * i], at[3 * i + 1], at[3 * i + 2]); cells.set(k, (cells.get(k) ?? 0) + 1); }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let crowd = 0;
    // Neighbours above and in front take more light away than those below and behind
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) crowd += (cells.get(key(at[3 * i] + a * reach, at[3 * i + 1] + b * reach, at[3 * i + 2] + c * reach)) ?? 0) * (1 + 0.5 * b + 0.4 * c);
    out[i] = 0.26 + 0.74 * Math.exp(-crowd / 95);
  }
  return out;
}

export function createCoral(most: number, plot: Plot, small: boolean, materials: { coral: THREE.Material; shade: THREE.Material; polyp: THREE.Material }) {
  const reef = growReef(most);
  const full = sharing(reef);
  const form = shapeReef(reef, full, plot);
  const nodes = reef.values.length;
  const colonies = COLONIES.filter((c) => !small || c.size < 0.4).map((c) => {
    const r = nearReef(c.within);
    const s = sharingOfAll(r);
    return { ...c, reef: r, shared: s, form: shapeReef(r, s, { ...plot, first: 0.9, shrink: 0.95, least: 0.3, span: 1.7, wide: 1.35, halving: c.halving, tripling: c.halving * 1.75, lean: c.lean, fair: c.fair }) };
  });
  const stems = nodes + SPARE + colonies.reduce((sum, c) => sum + c.reef.values.length, 0);
  const buffer = (size: number, items: number, dynamic = false) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(size * items), size);
    return dynamic ? a.setUsage(THREE.DynamicDrawUsage) : a;
  };
  const [from, to, out, into, live, kind] = [buffer(4, stems, true), buffer(4, stems, true), buffer(3, stems, true), buffer(3, stems, true), buffer(4, stems, true), buffer(4, stems, true)];
  // Along the first two paths, which are seen from close by, the stems have small animals all over
  const fringe = [...new Set([7, 27].flatMap((n) => wayDown(reef, reef.index.get(n)!)))].filter((i) => i > 0).flatMap((i) => {
    const p = reef.parent[i];
    const long = Math.hypot(...[0, 1, 2].map((j) => form.at[3 * i + j] - form.at[3 * p + j]));
    return Array.from({ length: Math.ceil(long * 120) }, () => i);
  });
  /** Zoanthids and the like on the rock itself */
  const moss = small ? 260 : 480;
  const flowers = nodes + 1 + colonies.reduce((sum, c) => sum + c.reef.values.length, 0) + fringe.length + moss;
  const [spot, face, sort, open] = [buffer(4, flowers, true), buffer(4, flowers, true), buffer(4, flowers, true), buffer(3, flowers, true)];

  // Where everything is. A visitor's number adds nodes after those of the reef.
  const at = new Float32Array(3 * (nodes + SPARE));
  at.set(form.at);
  const parent = new Int32Array(nodes + SPARE).fill(-1);
  parent.set(reef.parent);
  const steps = new Uint16Array(nodes + SPARE);
  steps.set(reef.steps);
  const far = new Float32Array(nodes + SPARE);

  /** Fill in the stems of one coral: positions, directions and shade */
  const lay = (first: number, count: number, p: ArrayLike<number>, up: ArrayLike<number>, share: ArrayLike<number>, open: ArrayLike<number>, place: (v: Three) => Three, turned: (v: Three) => Three, colony: number, begin = 0) => {
    const way = new Float32Array(3 * count);
    const heir = new Int32Array(count).fill(-1);
    for (let i = count - 1; i > 0; i--) if (up[i] >= 0 && (heir[up[i]] < 0 || share[i] > share[heir[up[i]]])) heir[up[i]] = i;
    const d = (i: number): Three => {
      const q = up[i];
      if (q < 0) return [0, 1, 0];
      const v: Three = [p[3 * i] - p[3 * q], p[3 * i + 1] - p[3 * q + 1], p[3 * i + 2] - p[3 * q + 2]];
      const l = Math.hypot(...v) || 1;
      return v.map((x) => x / l) as Three;
    };
    for (let i = 0; i < count; i++) {
      const a = d(i);
      const b = heir[i] < 0 ? a : d(heir[i]);
      const v = a.map((x, j) => x + b[j]);
      const l = Math.hypot(...v) || 1;
      way.set(v.map((x) => x / l), 3 * i);
    }
    const get = (array: ArrayLike<number>, i: number): Three => [array[3 * i], array[3 * i + 1], array[3 * i + 2]];
    for (let i = begin; i < count; i++) {
      const q = up[i];
      const k = first + i;
      const a: Three = q < 0 ? [0, -0.55, 0] : get(p, q);
      from.setXYZW(k, ...place(a), open[Math.max(0, q)]);
      to.setXYZW(k, ...place(get(p, i)), open[i]);
      out.setXYZ(k, ...turned(q < 0 ? [0, 1, 0] : get(way, q)));
      into.setXYZ(k, ...turned(get(way, i)));
    }
    return { way, heir };
  };
  const same = (v: Three) => v;
  const light = openness(form.at, nodes, 0.75);
  const { way, heir } = lay(0, nodes, form.at, reef.parent, full, light, same, same, 0);
  const chance = (i: number) => { const s = Math.sin(i * 78.233 + 1.7) * 43758.5453; return s - Math.floor(s); };
  const stretch = (i: number) => {
    const q = parent[i];
    return q < 0 ? 0.5 : far[q] + Math.hypot(at[3 * i] - at[3 * q], at[3 * i + 1] - at[3 * q + 1], at[3 * i + 2] - at[3 * q + 2]);
  };
  for (let i = 0; i < nodes; i++) {
    far[i] = stretch(i);
    kind.setXYZW(i, steps[i], i ? far[reef.parent[i]] : 0, chance(i), 0);
    live.setXYZW(i, 0, 0, 1e6, 0);
  }
  for (let i = nodes; i < stems; i++) live.setXYZW(i, 0, 0, 1e6, 0);

  /** Which way the animal at a node looks: on from the end of a branch, or out from the side of a stem */
  const facing = (i: number, along: Three, last: boolean): Three => {
    const a = chance(i) * 6.283;
    const v: Three = last ? [along[0] + 0.5 * Math.cos(a), along[1] + 0.3, along[2] + 0.75] : [Math.cos(a) - along[0] * 0.5, 0.35 + 0.8 * Math.sin(a) - along[1] * 0.5, 0.75 - along[2] * 0.5];
    const l = Math.hypot(...v);
    return v.map((x) => x / l) as Three;
  };
  // An animal for every number: the ones the paths start from are the largest
  for (let i = 0; i < nodes; i++) {
    const n = reef.values[i];
    const v = facing(n % 9973, [way[3 * i], way[3 * i + 1], way[3 * i + 2]], heir[i] < 0);
    spot.setXYZW(i, at[3 * i], at[3 * i + 1], at[3 * i + 2], (0.10 + 0.05 * chance(i + 9)) * (n <= most ? 1 : 0.72) * (0.55 + 0.45 * light[i]) * (small ? 1.15 : 1));
    face.setXYZW(i, ...v, chance(i));
    sort.setXYZW(i, steps[i], Math.min(1, light[i] * 1.15), 0, 0);
  }

  // The colonies are there from the start and stay as they are
  let [stem, flower] = [nodes + SPARE, nodes + 1];
  for (const c of colonies) {
    const [cos, sin] = [Math.cos(c.turn), Math.sin(c.turn)];
    const turned = ([x, y, z]: Three): Three => [x * cos + z * sin, y, -x * sin + z * cos];
    const foot = ground(c.x, c.z) - 0.05;
    const place = (v: Three): Three => { const q = turned(v); return [c.x + q[0] * c.size, foot + q[1] * c.size, c.z + q[2] * c.size]; };
    const count = c.reef.values.length;
    const shade = openness(c.form.at, count, 1.3);
    const laid = lay(stem, count, c.form.at, c.reef.parent, c.shared, shade, place, turned, c.kind);
    const run = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const q = c.reef.parent[i];
      const r = (j: number) => 0.062 * c.shared[Math.max(0, j)] ** 0.3 * c.size;
      run[i] = q < 0 ? 0.5 : run[q] + Math.hypot(...[0, 1, 2].map((j) => c.form.at[3 * i + j] - c.form.at[3 * q + j])) * c.size;
      kind.setXYZW(stem + i, c.reef.steps[i], q < 0 ? 0 : run[q], chance(i + c.within), c.kind);
      live.setXYZW(stem + i, Math.min(r(q), r(i) * 1.3), r(i), ALWAYS, 0);
      const n = c.reef.values[i];
      const v = turned(facing(n % 9973 + c.within, [laid.way[3 * i], laid.way[3 * i + 1], laid.way[3 * i + 2]], laid.heir[i] < 0));
      spot.setXYZW(flower, ...place([c.form.at[3 * i], c.form.at[3 * i + 1], c.form.at[3 * i + 2]]), 0.30 * c.size);
      face.setXYZW(flower, ...v, chance(n % 9973));
      sort.setXYZW(flower, c.reef.steps[i], shade[i], c.kind, 0);
      open.setXYZ(flower++, 1, 0, laid.heir[i] < 0 ? 0 : r(i) * 0.9);
    }
    stem += count;
  }

  const along = (i: number, s: number): Three => {
    const [t, c] = [s * s, s * s * s];
    const v = (a: THREE.BufferAttribute, j: number) => a.array[a.itemSize * i + j];
    const l = Math.hypot(v(to, 0) - v(from, 0), v(to, 1) - v(from, 1), v(to, 2) - v(from, 2));
    return [0, 1, 2].map((j) => (2 * c - 3 * t + 1) * v(from, j) + (c - 2 * t + s) * l * v(out, j) + (3 * t - 2 * c) * v(to, j) + (c - t) * l * v(into, j)) as Three;
  };
  const firstFringe = flower;
  const up = new THREE.Vector3();
  const side = new THREE.Vector3();
  const share = fringe.map((i, k) => {
    // Two unrelated steps, along and around, spread them evenly with no pattern to see
    const s = (k * 0.754878) % 1;
    const p = along(i, s);
    const q = along(i, s + 0.02);
    up.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    side.set(0.17, -0.11, 0.98).cross(up).normalize().applyAxisAngle(up, k * 3.580412);
    spot.setXYZW(flower, ...p, 0.030 + 0.016 * chance(k));
    face.setXYZW(flower, side.x, side.y, side.z, chance(k + 3));
    sort.setXYZW(flower++, steps[i], 0.95, 0, 0);
    return s;
  });
  for (let k = 0; k < moss; k++) {
    const patch = k % 14;
    const [a, r] = [patch * 2.4 + 0.6, 0.55 + 0.21 * patch];
    const [b, d] = [chance(k + 5000) * 6.283, 0.26 * chance(k + 6000) ** 0.6];
    const [x, z] = [Math.cos(a) * r * 1.15 + Math.cos(b) * d, Math.abs(Math.sin(a)) * r * 0.8 + Math.sin(b) * d];
    side.set(ground(x - 0.05, z) - ground(x + 0.05, z), 0.1, ground(x, z - 0.05) - ground(x, z + 0.05)).normalize();
    spot.setXYZW(flower, x, ground(x, z), z, 0.020 + 0.018 * chance(k + 7000));
    face.setXYZW(flower, side.x, side.y, side.z, chance(k + 8000));
    sort.setXYZW(flower, 15 + 40 * chance(k + 9000), 0.7, 1 + (patch % 3), 0);
    open.setXYZ(flower++, 1, 0, 0);
  }

  // ---- shapes
  const shape = (rings: number, sides: number) => {
    const g = tubeShape(rings, sides);
    for (const [name, a] of Object.entries({ aFrom: from, aTo: to, aOut: out, aIn: into, aLive: live, aKind: kind })) g.setAttribute(name, a);
    g.instanceCount = stems;
    return g;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; };
  const coral = mesh(shape(small ? 3 : 4, small ? 7 : 9), materials.coral);
  const shade = mesh(shape(2, 5), materials.shade);
  const animals = polypShape();
  for (const [name, a] of Object.entries({ aSpot: spot, aFace: face, aSort: sort, aOpen: open })) animals.setAttribute(name, a);
  animals.instanceCount = flowers;
  const polyps = mesh(animals, materials.polyp);

  // ---- growing
  const paths = new Uint32Array(nodes + SPARE); // how many of the numbers now growing pass through
  const thick = new Float32Array(nodes + SPARE);
  const born = new Float32Array(nodes + SPARE);
  const alive = new Uint8Array(nodes + SPARE);
  const wanted = new Uint8Array(most + 1); // the numbers now growing
  const opened = new Float32Array(nodes + 1); // the last is the visitor's
  const lit = new Uint8Array(nodes + SPARE);
  let busy = false;
  let count = 0;
  let [boost, boostTo] = [1, 1];
  let guest: { of: Guest; first: number } | null = null;

  const settle = (clock: number, gap: number) => {
    paths.fill(0);
    count = 0;
    for (let n = 1; n <= most; n++) if (wanted[n]) { paths[reef.index.get(n)!]++; count++; }
    if (guest) paths[guest.first]++;
    const last = nodes + (guest ? guest.of.own.length : 0);
    for (let i = last - 1; i > 0; i--) if (parent[i] >= 0) {
      // The visitor's own numbers run the other way, from the start of the path to where it joins
      if (i < nodes) paths[parent[i]] += paths[i];
    }
    if (guest) {
      const own = guest.of.own.length;
      for (let i = 0; i < own; i++) paths[nodes + i] = 1;
      for (let i = guest.of.joins; i >= 0; i = reef.parent[i]) paths[i]++;
    }
    const wake = (i: number) => {
      if (paths[i] && !alive[i]) {
        const q = parent[i];
        born[i] = Math.max(clock, q < 0 ? 0 : born[q] + gap);
        alive[i] = 1;
      } else if (!paths[i]) alive[i] = 0;
    };
    for (let i = 0; i < nodes; i++) wake(i);
    for (let i = last - 1; i >= nodes; i--) wake(i);
    // A few paths are drawn stouter than the same few among thousands, or they would be hairs
    boostTo = 1 + 1.7 * (1 - Math.min(1, Math.log(Math.max(1, count)) / Math.log(most))) ** 1.5;
    busy = true;
  };
  /** The stems of the last visitor's number go at once */
  const leave = () => {
    guest = null;
    for (let i = nodes; i < nodes + SPARE; i++) { alive[i] = 0; thick[i] = 0; live.setXYZW(i, 0, 0, 1e6, 0); }
    opened[nodes] = 0;
  };
  /** How stout a node is now. A shoot nobody else shares is a little stouter if it is the visitor's. */
  const radius = (i: number) => (paths[i] ? stout(paths[i]) * (i >= nodes ? 1.7 : 1) : 0);

  return {
    reef, form, meshes: [coral, polyps], shade,
    get count() { return count; },
    get busy() { return busy; },
    /** How many of the numbers now growing pass through a node */
    paths: (i: number) => paths[i],
    steps: (i: number) => steps[i],
    alive: (i: number) => alive[i] === 1,
    size: () => nodes + (guest?.of.own.length ?? 0),
    value: (i: number): bigint => (i < nodes ? BigInt(reef.values[i]) : guest!.of.own[i - nodes]),
    place: (i: number): Three => [at[3 * i], at[3 * i + 1], at[3 * i + 2]],
    node: (n: number) => reef.index.get(n)!,
    /** The nodes from here down to 1 */
    down(i: number): number[] {
      if (i < nodes) return wayDown(reef, i);
      const own = guest!.of.own.length;
      return [...Array.from({ length: nodes + own - i }, (_, j) => i + j), ...wayDown(reef, guest!.of.joins)];
    },
    /** A point of the stem that ends at node i, by the same curve as in the shader */
    along,
    /** Let exactly these numbers grow, each stem `gap` seconds after the one it stands on */
    grow(numbers: number[] | number, clock: number, gap: number) {
      leave();
      if (typeof numbers === 'number') for (let n = 1; n <= most; n++) wanted[n] = n <= numbers ? 1 : 0;
      else { wanted.fill(0); for (const n of numbers) wanted[n] = 1; }
      settle(clock, gap);
    },
    /** Add a visitor's number, which may bring numbers of its own. Returns its node. */
    invite(n: bigint, clock: number): number {
      const g = follow(reef, n);
      const own = g.own.length;
      leave();
      guest = own ? { of: g, first: nodes } : null;
      if (!own) {
        // It is a number of the reef. If it is not growing yet, let it.
        if (n <= BigInt(most)) wanted[Number(n)] = 1;
        settle(clock, 0.03);
        return reef.index.get(Number(n))!;
      }
      at.set(shapeGuest(form, g, plot), 3 * nodes);
      for (let i = own - 1; i >= 0; i--) {
        parent[nodes + i] = i === own - 1 ? g.joins : nodes + i + 1;
        steps[nodes + i] = g.steps - i;
        far[nodes + i] = stretch(nodes + i);
      }
      for (let i = own - 1; i >= 0; i--) {
        const k = nodes + i;
        const q = parent[k];
        const dir = (a: number, b: number): Three => { const v = [0, 1, 2].map((j) => at[3 * a + j] - at[3 * b + j]); const l = Math.hypot(...v) || 1; return v.map((x) => x / l) as Three; };
        const a = dir(k, q);
        const b = i ? dir(k - 1, k) : a;
        const l = Math.hypot(...a.map((x, j) => x + b[j])) || 1;
        from.setXYZW(k, at[3 * q], at[3 * q + 1], at[3 * q + 2], i === own - 1 ? light[q] : 0.85);
        to.setXYZW(k, at[3 * k], at[3 * k + 1], at[3 * k + 2], 0.85);
        out.setXYZ(k, ...(i === own - 1 ? [way[3 * q], way[3 * q + 1], way[3 * q + 2]] as Three : [into.getX(k + 1), into.getY(k + 1), into.getZ(k + 1)] as Three));
        into.setXYZ(k, ...a.map((x, j) => (x + b[j]) / l) as Three);
        kind.setXYZW(k, steps[k], far[q], chance(k), 0);
      }
      const k = nodes;
      spot.setXYZW(nodes, at[3 * k], at[3 * k + 1], at[3 * k + 2], 0.2);
      face.setXYZW(nodes, into.getX(k) * 0.6, into.getY(k) * 0.6, into.getZ(k) * 0.6 + 0.7, 0.4);
      sort.setXYZW(nodes, steps[k], 1, 0, 0);
      for (const a of [from, to, out, into, kind, spot, face, sort]) a.needsUpdate = true;
      settle(clock, Math.min(0.03, 4 / own));
      return nodes;
    },
    /** When a node is fully grown */
    grown: (i: number) => born[i] + GROW,
    /** Light the stems of a path, or none */
    show(way: number[]) {
      lit.fill(0);
      for (const i of way) lit[i] = 1;
      busy = true;
    },
    get stout() { return boost; },
    /** How far the foot of the coral has grown, from 0 to 1 */
    get foot() { return opened[0]; },
    update(dt: number, clock: number, still: boolean) {
      if (!busy) return;
      const quick = still ? 1 : 1 - Math.exp(-dt * 4);
      const wilt = still ? 1 : 1 - Math.exp(-dt * 9);
      busy = false;
      const last = nodes + (guest?.of.own.length ?? 0);
      boost += (boostTo - boost) * quick;
      if (Math.abs(boostTo - boost) > 0.002) busy = true;
      for (let i = 0; i < last; i++) {
        const goal = radius(i);
        if (Math.abs(goal - thick[i]) > 1e-4) { thick[i] += (goal - thick[i]) * (goal ? quick : wilt); busy = true; } else thick[i] = goal;
        if (alive[i] && clock < born[i] + GROW) busy = true;
      }
      for (let i = 0; i < last; i++) {
        const q = parent[i];
        // A side branch leaves its stem at its own width; the stem itself runs on
        const root = q < 0 ? thick[0] : Math.min(thick[q], thick[i] * 1.3);
        live.setXYZW(i, root, thick[i], alive[i] || thick[i] > 0 ? (still ? ALWAYS : born[i]) : 1e6, lit[i]);
      }
      const bloom = (i: number, want: boolean) => {
        const goal = want && (still || clock > born[i] + GROW * 0.6) ? 1 : 0;
        if (Math.abs(goal - opened[i]) > 0.003) { opened[i] += (goal - opened[i]) * quick; busy = true; } else opened[i] = goal;
        if (want && !goal) busy = true;
        open.setXYZ(i, opened[i] * (1 - 0.22 * (boost - 1)), lit[i], heir[i] < 0 || i >= nodes ? 0 : thick[i] * boost * 0.9);
      };
      for (let i = 0; i < nodes; i++) bloom(i, paths[i] > 0);
      bloom(nodes, guest !== null);
      const near = smooth((boost - 1.6) / 0.8);
      fringe.forEach((i, k) => {
        const age = still ? 1 : smooth((clock - born[i] - GROW * share[k]) / 0.8);
        if (age < 1 && alive[i]) busy = true;
        open.setXYZ(firstFringe + k, alive[i] ? near * age : 0, lit[i], thick[i] * boost * 0.92);
      });
      live.needsUpdate = open.needsUpdate = true;
    },
    dispose() { shade.geometry.dispose(); },
  };
}

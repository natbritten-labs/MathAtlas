import * as THREE from 'three';
import { age, arrivals, bough, census, chance, crown, limbRadius, pathTo, worldX, type Census, type Plot } from '@/lib/data-structures/cherry';
import { build, insert, insertFast, type TreeKind, type TreeNode } from '@/lib/data-structures/trees';
import { flowerShape, limbPoint, limbShape } from './shapes';

type Three = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };

/** A root: how far it runs from the trunk, and the top of a stone it crosses on the way */
export interface Root { to: [number, number]; over?: Three }

/** Longer lists of limbs than this are drawn with simpler tubes */
const HEAVY = 760;
const YOUNG = 160;

/**
 * The tree in the picture. It holds the module's own search tree, asks `cherry.ts` where every fork
 * belongs, and lets the forks glide there. Moving all of them by the same share of their way keeps
 * them in order from left to right at every moment.
 */
export function createGrove(most: number, plot: Plot, eye: number, ground: (x: number, z: number) => number, roots: Root[], materials: { limb: THREE.Material; flower: THREE.Material }) {
  const keys = arrivals(most);
  let tree: TreeNode = build('avl', keys.slice(0, 7))!;
  let c: Census = census(tree, 7);
  let plain = false;
  const three = () => new Float32Array(3 * most + 3);
  /** `at` is where the flowers are, across, up and near; `perch` is the same in space; and `spot` is where the forks are, which is elsewhere only while the flowers fly */
  const [at, goal, from, off, spot, perch, base, out, into] = [three(), three(), three(), three(), three(), three(), three(), three(), three()];
  const [open, there, lit, wanted, wood] = [0, 1, 2, 3, 4].map(() => new Float32Array(most + 1));
  const [grew, aloft] = [new Float32Array(most + 1).fill(1), new Float32Array(most + 1)];
  const cloud = new Int32Array(most + 1);
  const middle = new Float32Array(5 * 20);
  const top: Three = [0, plot.fork, 0];
  let topFrom: Three = [0, 0, 0];
  let garland = 0; // 1 while the flowers sit all round one bough
  let glide: { t: number; long: number } | null = null;
  let flight = false; // the flowers are in the air, between an old tree that withers and a new one that grows
  let turn: { up: number; down: number; inner: number; above: number } | null = null;
  let fast = 5;
  let awake = 3; // seconds left before the picture is taken to be at rest

  const lists = (geometry: THREE.InstancedBufferGeometry, names: string[], count: number, material: THREE.Material) => {
    const arrays = names.map((name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    });
    geometry.instanceCount = 0;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return { mesh, geometry, arrays, count: 0 };
  };
  const LIMB = ['aFrom', 'aTo', 'aOut', 'aIn'];
  const FLOWER = ['aSpot', 'aFace', 'aMood', 'aForm'];
  const heavy = lists(limbShape(16, 14), LIMB, HEAVY, materials.limb);
  const light = lists(limbShape(5, 5), LIMB, most, materials.limb);
  const near = lists(flowerShape(true), FLOWER, YOUNG, materials.flower);
  const many = lists(flowerShape(false), FLOWER, most, materials.flower);
  const trunkMaterial = (materials.limb as THREE.ShaderMaterial).clone();
  trunkMaterial.uniforms = { ...(materials.limb as THREE.ShaderMaterial).uniforms, uTrunk: { value: 1 } };
  const trunk = lists(limbShape(70, 48), LIMB, 1, trunkMaterial);
  const group = new THREE.Group();
  group.add(trunk.mesh, heavy.mesh, light.mesh, near.mesh, many.mesh);
  // The limbs of the tree before this one, as they wither
  const ghostMaterial = (materials.limb as THREE.ShaderMaterial).clone();
  const wither = { value: 0 };
  ghostMaterial.uniforms = { ...(materials.limb as THREE.ShaderMaterial).uniforms, uWither: wither };
  const ghosts = [lists(limbShape(16, 14), LIMB, HEAVY, ghostMaterial), lists(limbShape(5, 5), LIMB, most, ghostMaterial)];
  for (const { mesh } of ghosts) { mesh.visible = false; group.add(mesh); }
  const leaveGhost = () => [heavy, light].forEach((list, i) => {
    const ghost = ghosts[i];
    list.arrays.forEach((a, j) => { (ghost.arrays[j].array as Float32Array).set(a.array as Float32Array); ghost.arrays[j].needsUpdate = true; });
    ghost.geometry.instanceCount = list.geometry.instanceCount;
    ghost.mesh.visible = ghost.geometry.instanceCount > 0;
    wither.value = 0;
  });

  const put = (list: typeof heavy, rows: number[][]) => {
    rows.forEach((row, i) => (list.arrays[i].array as Float32Array).set(row, 4 * list.count));
    list.count++;
  };
  const get = (a: Float32Array, k: number): Three => [a[3 * k], a[3 * k + 1], a[3 * k + 2]];
  const set = (a: Float32Array, k: number, p: ArrayLike<number>) => { for (let i = 0; i < 3; i++) a[3 * k + i] = p[i]; };
  const FOOT: Three = [-0.12 * plot.fork, ground(-0.12 * plot.fork, 0) - 0.16, 0];

  const LEAN: Three = [-0.22, 0.97, 0.05];

  /** Take on a new shape. Limbs that hang from another fork now begin where they were, and move over. */
  const adopt = (next: TreeNode, n: number) => {
    const old = c;
    tree = next;
    c = census(next, n);
    if (plain) bough(c, plot, goal);
    else crown(c, plot, goal, cloud);
    for (let k = old.n + 1; k <= n; k++) {
      const p = c.parent[k] || k - 1;
      const beside = Math.min(p, old.n);
      set(at, k, [at[3 * old.n] + 1e-4 * (k - old.n), at[3 * beside + 1], at[3 * beside + 2]]);
      set(from, k, get(at, k));
      set(spot, k, get(spot, beside));
      set(base, k, get(spot, beside));
      off.fill(0, 3 * k, 3 * k + 3);
      open[k] = lit[k] = wanted[k] = 0;
      there[k] = 1;
      set(out, k, [0, 0, 0]);
      set(into, k, [0, 0, 0]);
    }
    for (let k = 1; k <= Math.min(old.n, n); k++) {
      const [was, is] = [old.parent[k], c.parent[k]];
      if (was === is) continue;
      const to = is && is !== c.root ? get(spot, is) : top;
      for (let i = 0; i < 3; i++) off[3 * k + i] = base[3 * k + i] - to[i];
    }
    awake = 4;
  };
  const start = (seconds: number) => { from.set(at); topFrom = [...top]; glide = { t: 0, long: seconds }; };

  /** Where the limb of a fork is now, `s` of the way along it. The root's limb is the trunk. */
  const along = (k: number, s: number): Three => (k === c.root
    ? limbPoint(s, FOOT, get(spot, k), LEAN, get(into, k), 0.31)
    : limbPoint(s, get(base, k), get(spot, k), get(out, k), get(into, k), chance(k, 9)));

  const settle = (dt: number, snap: boolean) => {
    const { n, order } = c;
    if (flight && glide) {
      fly(dt);
      return;
    }
    let share = snap ? 1 : 1 - Math.exp(-dt * fast);
    let shift = snap ? 0 : Math.exp(-dt * 48);
    if (glide) {
      glide.t = snap ? 1 : Math.min(1, glide.t + dt / glide.long);
      const e = ease(glide.t);
      for (let i = 3; i < 3 * n + 3; i++) at[i] = mix(from[i], goal[i], e);
      shift = turn ? 0 : 1 - share * e;
      share = 0;
    } else for (let i = 3; i < 3 * n + 3; i++) at[i] += (goal[i] - at[i]) * share;
    garland += ((plain ? 1 : 0) * age(n) - garland) * (snap ? 1 : 1 - Math.exp(-dt * 1.6));
    const slow = snap ? 1 : 1 - Math.exp(-dt * 9);
    for (let i = n - 1; i >= 0; i--) {
      const k = order[i];
      open[k] += snap ? there[k] - open[k] : Math.max(-dt * 3, Math.min(dt * (n > 60 ? 2.6 : 1.4), there[k] - open[k]));
      lit[k] += (wanted[k] - lit[k]) * slow;
      wood[k] = open[k] + (c.left[k] ? wood[c.left[k]] : 0) + (c.right[k] ? wood[c.right[k]] : 0);
      land(k);
      for (let j = 0; j < 3; j++) spot[3 * k + j] = perch[3 * k + j];
    }
    const quick = snap ? 1 : 1 - Math.exp(-dt * 7);
    const [x, y, z] = get(goal, c.root);
    const end = [worldX(x, z, eye), y, z];
    for (let i = 0; i < 3; i++) top[i] = glide && !turn ? mix(topFrom[i], end[i], ease(glide.t)) : top[i] + (spot[3 * c.root + i] - top[i]) * quick;

    // From the trunk outwards: where each limb begins, and which way it bends
    for (let i = 0; i < n; i++) {
      const k = order[i];
      const p = c.parent[k];
      const b = 3 * k;
      const o = p ? 3 * p : 0;
      for (let j = 0; j < 3; j++) { off[b + j] *= shift; base[b + j] = (p && p !== c.root ? spot[o + j] : top[j]) + off[b + j]; }
      if (turn && glide) {
        // The rising limb slides down the other until it reaches the fork above. Then the other slides up it, and last the branch between them changes over.
        const [first, second, third] = [glide.t / 0.36, (glide.t - 0.32) / 0.36, (glide.t - 0.66) / 0.34].map(ease);
        const { up, down, inner, above } = turn;
        if (k === up && first < 1) set(base, k, along(down, 1 - first));
        if (k === down) set(base, k, second > 0 ? along(up, second) : get(spot, above));
        if (k === inner) set(base, k, third > 0 ? along(down, third) : get(spot, up));
      }
      bendLimb(k, quick);
    }
    if (glide && glide.t >= 1) { glide = null; turn = null; }
  };

  const land = (k: number) => {
    perch[3 * k] = worldX(at[3 * k], at[3 * k + 2], eye);
    perch[3 * k + 1] = at[3 * k + 1];
    perch[3 * k + 2] = at[3 * k + 2];
  };

  /** Which way a limb leaves its fork, and which way it arrives. Thin ones in a grown tree hang. */
  const bendLimb = (k: number, quick: number) => {
    const p = c.parent[k];
    const b = 3 * k;
    const [dx, dy, dz] = [spot[b] - base[b], spot[b + 1] - base[b + 1], spot[b + 2] - base[b + 2]];
    const l = Math.hypot(dx, dy, dz) + 1e-6;
    const lean = p ? get(into, p) : [0.45, 0.85, 0];
    const keep = c.size[k] > c.n / 100 ? 0.5 : 0.25;
    let q = [mix(dx / l, lean[0], keep), mix(dy / l, lean[1], keep), mix(dz / l, lean[2], keep)];
    let m = Math.hypot(...q) + 1e-6;
    const bend = !out[b] && !out[b + 1] ? 1 : quick;
    for (let j = 0; j < 3; j++) out[b + j] += (q[j] / m - out[b + j]) * bend;
    const weep = c.n > 300 && c.tall[k] < 4 ? 1 : 0;
    const rise = plain ? 0.22 * (1 - age(c.n)) : mix(0.22, -0.5, weep);
    q = [dx / l - 0.42 * out[b], dy / l - 0.42 * out[b + 1] + rise, dz / l - 0.42 * out[b + 2]];
    m = Math.hypot(...q) + 1e-6;
    for (let j = 0; j < 3; j++) into[b + j] += (q[j] / m - into[b + j]) * bend;
  };

  /**
   * From one kind of tree to the other. The old limbs wither, the thinnest first. The new ones grow out from the trunk,
   * each from the end of the one before, so the wood is never in pieces. Meanwhile the flowers fly over. They move
   * across the picture together, which keeps the numbers in order, and up, down, near and far each in its own time.
   */
  const fly = (dt: number) => {
    const { n, order } = c;
    const t = glide!.t = Math.min(1, glide!.t + dt / glide!.long);
    wither.value = t / 0.42;
    for (const { mesh } of ghosts) if (t > 0.42) mesh.visible = false;
    const over = ease((t - 0.04) / 0.86);
    garland = mix(garland, plain ? age(n) : 0, ease((t - 0.45) / 0.5));
    const slow = 1 - Math.exp(-dt * 9);
    const [x, y, z] = get(goal, c.root);
    [worldX(x, z, eye), y, z].forEach((v, i) => { top[i] = mix(topFrom[i], v, ease(t / 0.3)); });
    const deepest = c.tall[c.root];
    for (let i = 0; i < n; i++) {
      const k = order[i];
      const b = 3 * k;
      const p = c.parent[k];
      const share = c.level[k] / deepest;
      grew[k] = ease((t - 0.10 - 0.52 * share) / 0.16);
      const long = [worldX(goal[b], goal[b + 2], eye), goal[b + 1], goal[b + 2]];
      const before = p ? [worldX(goal[3 * p], goal[3 * p + 2], eye), goal[3 * p + 1], goal[3 * p + 2]] : long;
      for (let j = 0; j < 3; j++) {
        base[b + j] = p && p !== c.root ? spot[3 * p + j] : top[j];
        spot[b + j] = p ? base[b + j] + (long[j] - before[j]) * grew[k] : top[j];
      }
      if (grew[k] > 0) bendLimb(k, 1);
      const own = Math.min(1, Math.max(0, (t - 0.03 - 0.25 * (0.55 * chance(k, 31) + 0.45 * share)) / 0.64));
      const e = ease(own);
      const air = Math.sin(Math.PI * own);
      const a = 6.283 * chance(k, 32) + own * (3 + 5 * chance(k, 33));
      at[b] = mix(from[b], goal[b], over);
      at[b + 1] = mix(from[b + 1], goal[b + 1], e) + air * (plot.high * (0.05 + 0.34 * chance(k, 34) ** 2) + 0.22 * Math.sin(a));
      at[b + 2] = mix(from[b + 2], goal[b + 2], e) + air * (0.6 * (chance(k, 35) - 0.3) + 0.35 * Math.cos(a));
      aloft[k] = air;
      open[k] += (there[k] - open[k]) * slow;
      lit[k] += (wanted[k] - lit[k]) * slow;
      land(k);
    }
    for (let i = n - 1; i >= 0; i--) {
      const k = order[i];
      wood[k] = open[k] + (c.left[k] ? wood[c.left[k]] : 0) + (c.right[k] ? wood[c.right[k]] : 0);
    }
    if (t >= 1) { glide = null; flight = false; grew.fill(1); aloft.fill(0); }
  };

  /** The middle of each cloud of blossom, and how far it reaches */
  const gather = () => {
    middle.fill(0);
    for (let k = 1; k <= c.n; k++) {
      const m = 5 * cloud[k];
      for (let j = 0; j < 3; j++) middle[m + j] += perch[3 * k + j];
      middle[m + 3]++;
    }
    for (let m = 0; m < middle.length; m += 5) for (let j = 0; j < 3; j++) middle[m + j] /= Math.max(1, middle[m + 3]);
    for (let k = 1; k <= c.n; k++) {
      const m = 5 * cloud[k];
      const d = [0, 1, 2].map((j) => perch[3 * k + j] - middle[m + j]);
      middle[m + 4] += (1.9 * Math.hypot(...d)) / middle[m + 3];
    }
  };

  const draw = () => {
    const { n } = c;
    for (const list of [heavy, light, near, many, trunk]) list.count = 0;
    const all = wood[c.root];
    if (all > 0.01) {
      const grown = age(Math.max(7, all));
      const girth = mix(0.035 + 0.028 * Math.min(1, all / 7), 0.32, Math.pow(grown, 1.25));
      const size = mix(0.165, 0.073, Math.pow(grown, 0.8)) * mix(1, 0.85, garland);
      const thick = (k: number) => limbRadius(Math.max(wood[k], 0.05), all, girth) * Math.sqrt(grew[k]);
      const near_ = n <= YOUNG;
      const long = plain && n > 300 ? 12 : 1;
      put(trunk, [[...FOOT, girth * 1.12], [...top, girth * 0.7], [...LEAN, lit[c.root]], [...get(into, c.root), 0.31]]);
      // Roots that run out over the moss, some of them across a stone
      const old = girth / 0.32;
      roots.forEach(({ to, over }, i) => {
        const l = Math.hypot(...to);
        const thin = [0.36, 0.23, 0.14, 0.05].map((r) => r * girth);
        // Four places along it, each lying on the ground or on the stone
        const way = [0.75 * girth, 0, 0, 0].map((r, j): Three => {
          const s = j ? (j / 3) * old : r / l;
          const aside = Math.sin(j * 2.1 + i * 1.9) * 0.09 * old * Math.min(j, 1);
          const [px, pz] = [FOOT[0] + to[0] * s - (to[1] / l) * aside, to[1] * s + (to[0] / l) * aside];
          return j === 1 && over && old > 0.75 ? over : [px, ground(px, pz) + thin[j] * (j === 3 ? -1 : 0.25), pz];
        });
        const lean = way.map((_, j): Three => {
          const [a, b] = [way[Math.max(0, j - 1)], way[Math.min(3, j + 1)]];
          const m = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 1e-6;
          return [(b[0] - a[0]) / m, (b[1] - a[1]) / m, (b[2] - a[2]) / m];
        });
        for (let j = 0; j < 3; j++) put(heavy, [[...way[j], thin[j]], [...way[j + 1], thin[j + 1]], [...lean[j], 0], [...lean[j + 1], -0.1 - i * 0.37]]);
      });
      for (let i = 0; i < n; i++) {
        const k = c.order[i];
        const p = c.parent[k];
        if (!p || open[k] < 0.005 || grew[k] < 0.002) continue;
        const r = thick(k);
        if (long > 1 && k > 7) {
          // A bough of thousands of forks is one smooth limb, drawn a dozen forks at a time
          if ((k - 7) % long && k !== n) continue;
          const b = Math.max(7, k - (((k - 8) % long) + 1));
          const way = (j: number): Three => {
            const [u, w] = [get(spot, Math.max(7, j - 6)), get(spot, Math.min(n, j + 6))];
            const l = Math.hypot(w[0] - u[0], w[1] - u[1], w[2] - u[2]) + 1e-6;
            return [(w[0] - u[0]) / l, (w[1] - u[1]) / l, (w[2] - u[2]) / l];
          };
          if (heavy.count < HEAVY) put(heavy, [[...get(spot, b), thick(b)], [...get(spot, k), r], [...way(b), lit[k]], [...way(k), 0]]);
          continue;
        }
        const list = (r > 0.017 || near_) && heavy.count < HEAVY ? heavy : light;
        put(list, [[...get(base, k), Math.min(thick(p), r * 1.5)], [...get(spot, k), r], [...get(out, k), lit[k]], [...get(into, k), chance(k, 9)]]);
      }
      gather();
      const many_ = Math.min(1, Math.max(0, (n - 40) / 400)); // among many, each flower goes its own way
      for (let k = 1; k <= n; k++) {
        if (open[k] < 0.005) continue;
        const m = 5 * cloud[k];
        const r = thick(k);
        const [x, y, z] = get(perch, k);
        const a = 6.283 * chance(k, 15);
        const ring = r + mix(0, 0.02 + 0.09 * chance(k, 16), garland);
        // Off the wood towards the eye, or all round a bough. Never sideways, which would spoil the order.
        const [oy, oz] = [mix(0.35, Math.sin(a), garland) * ring, mix(0.95, Math.cos(a), garland) * ring];
        const reach = Math.max(middle[m + 4], 0.05);
        const d = [x - middle[m], y - middle[m + 1], z - middle[m + 2]].map((v) => v / reach);
        const wild = [chance(k, 17), chance(k, 18), chance(k, 19)].map((v) => v - 0.5);
        const loose = mix(1.1, 3.4, many_) + 2 * aloft[k];
        const tumble = aloft[k] * 3 * Math.sin((glide?.t ?? 0) * 14 + a);
        const f = [d[0] + wild[0] * loose + tumble, mix(d[1] + 0.2, Math.sin(a) * 1.2, garland) + wild[1] * loose, mix(d[2] + mix(1.2, 0.5, grown), Math.cos(a) + 0.4, garland) + wild[2] * loose * 0.8];
        const long = Math.hypot(...f) + 1e-6;
        const big = c.tall[k] > 6;
        // Deep inside a cloud, and under the crown, less of the sky is seen
        const deep = big ? 0.5 : Math.min(1, 0.10 + 0.40 * Math.hypot(...d) + 0.55 * d[1] + 0.2 * d[2] + 0.25 * d[0]);
        const shade = mix(1, Math.max(0.1, mix(deep, mix(0.75, 0.42, many_) + mix(0.25, 0.42, many_) * Math.sin(a), garland)), Math.min(1, Math.max(0, (n - 20) / 200)));
        const zz = z + oz;
        const bud = chance(k, 23);
        const bloom = mix(1, bud < 0.16 ? 0.42 : bud < 0.38 ? 0.62 : 1, many_);
        const soft = Math.hypot(...d) + 0.15;
        put(near_ ? near : many, [
          [x * ((1 - zz / eye) / (1 - z / eye)), y + oy, zz, size * mix(0.82 + 0.36 * chance(k, 20), 0.62 + 0.7 * chance(k, 20), many_)],
          [f[0] / long, f[1] / long, f[2] / long, 6.283 * chance(k, 21)],
          [open[k] * bloom, mix(shade, 0.62, aloft[k]), lit[k], chance(k, 22)],
          garland > 0.5 ? [0.3 * wild[0], Math.sin(a), Math.cos(a), 0] : [d[0] / soft, d[1] / soft, d[2] / soft, 0],
        ]);
      }
    }
    for (const list of [heavy, light, near, many, trunk]) {
      list.geometry.instanceCount = list.count;
      list.mesh.visible = list.count > 0;
      for (const a of list.arrays) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * list.count); a.needsUpdate = true; }
    }
  };

  adopt(tree, 7);
  at.set(goal);
  there.fill(0);

  return {
    group,
    get count() { return c.n; },
    get plain() { return plain; },
    get levels() { return c.tall[c.root]; },
    get resting() { return awake <= 0; },
    /** Where the flower of a number is */
    spot: (k: number) => get(perch, k),
    isOpen: (k: number) => open[k] > 0.4,
    along,
    path: (k: number) => pathTo(c, k),
    /** One of the first seven arrives. Its limb grows out of the fork it was sent to. */
    sprout(key: number) {
      there[key] = 1;
      const p = c.parent[key];
      if (p) set(at, key, [at[3 * p] + (key - p) * 1e-3, at[3 * p + 1], at[3 * p + 2]]);
      fast = 3;
      awake = 4;
    },
    /** Let numbers arrive until there are n */
    grow(n: number, speed: number) {
      if (n <= c.n) return;
      let next: TreeNode | null = tree;
      for (let i = c.n; i < n; i++) next = insertFast(plain ? 'bst' : 'avl', next, keys[i]);
      adopt(next!, n);
      fast = speed;
    },
    /** One number arrives and the tree is still as it was. Afterwards `turnOver` shows what the algorithm did next. */
    insertSlowly(key: number) {
      const { frames, root } = insert('avl', tree, key);
      adopt(frames.find((f) => f.kind === 'insert')!.root!, key);
      fast = 3;
      const after = frames.find((f) => f.kind === 'rotate')?.root;
      return after ? { root: root!, after } : null;
    },
    turnOver(done: { root: TreeNode; after: TreeNode }, seconds: number) {
      const old = c;
      adopt(done.after, c.n);
      const up = [...c.order].find((k) => c.parent[k] === old.parent[old.parent[k]] && old.parent[k] && c.parent[old.parent[k]] === k)!;
      const down = old.parent[up];
      const inner = [old.left[up], old.right[up]].find((k) => k && c.parent[k] === down) ?? 0;
      for (const k of [up, down, inner]) off.fill(0, 3 * k, 3 * k + 3);
      turn = { up, down, inner, above: old.parent[down] };
      start(seconds);
      tree = done.root;
      return { up, down };
    },
    /** The same numbers in the same order, in the other kind of tree */
    replant(kind: Extract<TreeKind, 'bst' | 'avl'>, n: number, seconds: number) {
      plain = kind === 'bst';
      const all = build(kind, keys.slice(0, n))!;
      there.fill(1, 1, n + 1);
      turn = null;
      adopt(all, n);
      flight = seconds > 3;
      grew.fill(1);
      aloft.fill(0);
      if (flight) { off.fill(0); leaveGhost(); }
      if (seconds) start(seconds); else glide = null;
      awake = seconds + 4;
    },
    light(path: number[]) {
      wanted.fill(0);
      for (const k of path) wanted[k] = 1;
      awake = Math.max(awake, 1.2);
    },
    update(dt: number, snap = false) {
      if (!snap && awake <= 0) return;
      awake -= dt;
      settle(dt, snap);
      draw();
    },
    /** Forks to hang a lamp at: thick ones, spread through the crown */
    lamps(): [Three, number][] {
      return [0.13, 0.32, 0.5, 0.67, 0.86].map((share) => {
        let k = Math.max(1, Math.round(share * c.n));
        while (c.parent[k] && c.size[k] < c.n / 14) k = c.parent[k];
        return [get(spot, k), open[k]];
      });
    },
    dispose: () => { trunkMaterial.dispose(); ghostMaterial.dispose(); },
  };
}

/**
 * A search tree drawn as a real tree. The tree itself is the module's own (`trees.ts`); this file
 * says where its forks go. Everything is computed from the tree: the thickness of a limb from the
 * numbers it carries, and the place of a flower across the picture from its rank.
 *
 * The keys are always 1 to n, so the rank of a key is the key itself, and arrays are indexed by key.
 */
import type { TreeNode } from './trees';

/** The first seven numbers arrive mixed up, and the rest in rising order */
export function arrivals(n: number): number[] {
  return Array.from({ length: n }, (_, i) => [4, 2, 6, 1, 3, 5, 7][i] ?? i + 1);
}

/** The most levels an AVL tree of n keys can have. One of h levels has at least F(h + 2) − 1 keys. */
export function mostLevels(n: number): number {
  let [fewest, next] = [1, 2]; // for 1 level and for 2
  let levels = 0;
  while (fewest <= n) { [fewest, next] = [next, fewest + next + 1]; levels++; }
  return levels;
}

/** What is known of every fork, by its key */
export interface Census {
  n: number;
  root: number;
  /** Keys with every fork before those above it in the tree */
  order: Int32Array;
  parent: Int32Array;
  left: Int32Array;
  right: Int32Array;
  /** Numbers in the part of the tree that begins here, itself included */
  size: Int32Array;
  /** Levels in that part */
  tall: Int32Array;
  /** Which level it is on. The root is on level 1, so this is also how many numbers a search for it looks at. */
  level: Int32Array;
}

/** Walk the tree without recursion, since an unbalanced one is as deep as it is large */
export function census(root: TreeNode, n: number): Census {
  const make = () => new Int32Array(n + 1);
  const c: Census = { n, root: root.key, order: new Int32Array(n), parent: make(), left: make(), right: make(), size: make(), tall: make(), level: make() };
  const stack: TreeNode[] = [root];
  c.level[root.key] = 1;
  let i = 0;
  while (stack.length) {
    const at = stack.pop()!;
    c.order[i++] = at.key;
    for (const side of ['left', 'right'] as const) {
      const child = at[side];
      if (!child) continue;
      c[side][at.key] = child.key;
      c.parent[child.key] = at.key;
      c.level[child.key] = c.level[at.key] + 1;
      stack.push(child);
    }
  }
  while (i--) {
    const k = c.order[i];
    c.size[k] = 1 + c.size[c.left[k]] + c.size[c.right[k]];
    c.tall[k] = 1 + Math.max(c.tall[c.left[k]], c.tall[c.right[k]]);
  }
  return c;
}

/** The forks from the trunk to a key */
export function pathTo(c: Census, key: number): number[] {
  const path: number[] = [];
  for (let k = key; k; k = c.parent[k]) path.push(k);
  return path.reverse();
}

/** The room a tree has, in the units of the picture. The largest crown reaches `wide` to each side. */
export interface Plot {
  wide: number;
  high: number;
  deep: number;
  /** Height of the first fork over the water */
  fork: number;
  /** How far the unbalanced bough reaches */
  bough: number;
}

/** Three numbers for every key: across, up, and towards the eye */
export type Places = Float32Array;

/** Seen by an eye straight in front at distance `eye`, things that come nearer spread apart. This undoes it, so that `across` alone decides the place in the picture. */
export function worldX(across: number, z: number, eye: number): number {
  return across * (1 - z / eye);
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A number from 0 to 1 that belongs to a key */
export function chance(key: number, salt: number): number {
  const s = Math.sin(key * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** 0 for a young tree, 1 for one of 4,000 */
export const age = (n: number) => clamp((Math.log2(n) - 2.8) / 9.1);

/** Where a share t of the way through a round crown lies, −1 to 1: more flowers belong in the middle, where the crown is thick */
function across(t: number): number {
  const dome = 2 * Math.sin(Math.asin(clamp(2 * t - 1, -1, 1)) / 3);
  return mix(2 * t - 1, dome, 0.7);
}

/** How each level, counted from the twigs, shares out its room: up and down, or near and far. Higher levels spread to the sides only. */
const SHARE = ['', '', 'v', 'u', 'v', 'v', 'u', 'u'];
/** A spray of this many levels keeps together in one cloud */
const SPRAY = 4;

/** Blossom hangs in clouds: middle across, up and in depth, then half the width and height, all in shares of the crown */
const CLOUDS = [
  [-0.05, 0.84, 0, 0.19, 0.12], [0.24, 0.79, -0.2, 0.12, 0.09], [-0.33, 0.74, 0.1, 0.13, 0.10], [0.43, 0.64, 0.1, 0.17, 0.10],
  [-0.56, 0.58, -0.1, 0.16, 0.10], [0.09, 0.60, 0.45, 0.12, 0.07], [-0.20, 0.47, 0.5, 0.15, 0.08], [0.68, 0.45, -0.1, 0.12, 0.09],
  [0.33, 0.40, 0.45, 0.09, 0.07], [-0.77, 0.35, 0.1, 0.12, 0.10], [0.83, 0.24, 0.1, 0.11, 0.09], [-0.44, 0.25, 0.45, 0.13, 0.07],
  [0.55, 0.17, 0.5, 0.13, 0.08], [-0.90, 0.06, 0, 0.10, 0.17], [0.94, -0.04, 0, 0.07, 0.19], [-0.67, 0.02, 0.4, 0.07, 0.15],
  [0.73, -0.06, 0.3, 0.06, 0.16], [-0.97, -0.16, -0.1, 0.04, 0.17], [-0.10, 0.29, -0.6, 0.10, 0.06],
];

/** How far a cloud reaches up and down from its middle, above a point across the crown. Its edge is uneven. */
const reachOf = (i: number, x: number) => {
  const [cx, , , rx, ry] = CLOUDS[i];
  const d = (x - cx) / rx;
  return ry * Math.sqrt(Math.max(0, 1 - d * d)) * (1 + 0.14 * Math.sin(x * 31 + i * 2) + 0.12 * Math.sin(x * 87 + i * 5));
};

/** The cloud for a spray at a point across the crown. A larger cloud is given more of them. */
function cloudAt(x: number, pick: number): number {
  const tall = CLOUDS.map((_, i) => reachOf(i, x));
  let left = pick * tall.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < CLOUDS.length - 1 && left >= tall[i]) left -= tall[i++];
  return i;
}

/** A place in a cloud: a share v of the way up, and u from −1 at the back to 1 in front. Every spray has its own length, and some hang below the rest. */
function inCloud(i: number, spray: number, x: number, v: number, u: number): [number, number] {
  const [cx, cy, cz, rx, ry] = CLOUDS[i];
  const d = (x - cx) / rx;
  const w = 2 * v - 1;
  const long = 0.45 + 0.65 * chance(spray, 41);
  const hang = chance(spray, 42) ** 3;
  const round = Math.sqrt(Math.max(0, 1 - Math.min(1, d * d)) * (1 - w * w));
  const up = w * long * (w < 0 ? 0.8 + 1.5 * hang : 1) * Math.max(0.03, reachOf(i, x));
  // The whole cloud leans outwards and down, as its branch does
  const lean = 0.5 * Math.abs(cx) * (cx - x) * Math.sign(cx) - 0.35 * ry * d * d;
  // More of the flowers are on the outside of a cloud than within
  return [cy + up + lean + 0.35 * ry * (chance(spray, 43) - 0.5), cz + (1.3 + 1.6 * chance(spray, 44)) * rx * round * Math.sign(u) * Math.pow(Math.abs(u), 0.6)];
}

/** Places for a tree in balance: a round crown. `clouds` takes the cloud that each flower is in. */
export function crown(c: Census, plot: Plot, out: Places = new Float32Array(3 * c.n + 3), clouds?: Int32Array): Places {
  const { n } = c;
  const grown = age(n);
  const sprout = mix(0.3, 1, clamp(Math.log2(n + 1) / 3)); // the first seven
  const [wide, high, deep] = [mix(0.42, 1, grown) * plot.wide * sprout, mix(0.5, 1, grown) * plot.high * sprout, mix(0.25, 1, grown) * plot.deep * sprout];
  const fork = mix(0.8, 1, grown) * plot.fork * mix(0.75, 1, sprout);
  const gather = smooth((Math.log2(n) - 4) / 3.5);
  // Each fork is given a box: a range of keys, of heights v and of depths u
  const box = new Float32Array(4 * n + 4);
  box.set([0, 1, 0, 1], 4 * c.root);
  const cloud = clouds ?? new Int32Array(n + 1);
  const spray = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const k = c.order[i];
    const b = 4 * k;
    if (gather > 0) {
      const p = c.parent[k];
      if (c.tall[k] > SPRAY || !p || c.tall[p] > SPRAY) {
        cloud[k] = cloudAt(across((k - 0.5) / n), (k * 0.618034 / 2 ** (SPRAY - 1)) % 1);
        spray[k] = k;
        if (c.tall[k] <= SPRAY) box.set([0, 1, 0, 1], b);
      } else { cloud[k] = cloud[p]; spray[k] = spray[p]; }
    } else cloud[k] = 0;
    const share = SHARE[c.tall[k]] ?? '';
    const l = c.left[k];
    const r = c.right[k];
    for (const child of [l, r]) if (child) box.copyWithin(4 * child, b, b + 4);
    if (!share || !l || !r) continue;
    // The branch nearer the trunk goes higher, and the outer one hangs
    const outer = share === 'v' ? (k - 0.5) / n > 0.5 : chance(k, 3) > 0.5;
    const flip = chance(k, 4) < (share === 'v' ? 0.22 + 0.24 * gather : 0.5);
    const [low, top] = outer !== flip ? [r, l] : [l, r];
    const at = share === 'v' ? 0 : 2;
    const mid = mix(box[b + at], box[b + at + 1], 0.5 + (chance(k, 5) - 0.5) * 0.12);
    box[4 * low + at + 1] = mid;
    box[4 * top + at] = mid;
  }
  const held = new Float32Array(2 * n + 2); // the place of each fork among the clouds
  for (let i = n - 1; i >= 0; i--) {
    const k = c.order[i];
    const b = 4 * k;
    const x = across((k - 0.5) / n);
    const v = clamp(mix(box[b], box[b + 1], 0.5 + (0.8 + 0.8 * gather) * (chance(k, 6) - 0.5)));
    const u = 2 * mix(box[b + 2], box[b + 3], 0.1 + 0.8 * chance(k, 7)) - 1;
    const round = Math.sqrt(Math.max(0, 1 - x * x));
    const floor = high * (0.1 - 0.42 * grown * x * x);
    let y = floor + Math.max(0.1 * high, high * Math.pow(round, 0.85) - floor) * v;
    let z = deep * u * round * Math.sqrt(1 - 0.75 * v * v);
    if (gather > 0) {
      let place = inCloud(cloud[k], spray[k], x, v, u);
      const [l, r] = [c.left[k], c.right[k]];
      // A fork that carries several sprays stands between them
      if (c.tall[k] > SPRAY && l && r) place = [0, 1].map((j) => (held[2 * l + j] + held[2 * r + j]) / 2) as [number, number];
      held.set(place, 2 * k);
      y = mix(y, high * place[0], gather);
      z = mix(z, deep * place[1], gather);
    }
    // Great forks stay near the trunk. Twigs go all the way.
    const rank = Math.log2(c.size[k] + 1) / Math.log2(n + 1);
    const reach = 1 - 0.95 * Math.pow(rank, mix(1.7, 2.3, grown));
    const spring = high * mix(0.34 * Math.abs(x), 0.5 * Math.sqrt(Math.abs(x)) - 0.42 * x * x, grown);
    // In a young tree each level stands above the one before
    const step = high * (0.8 * Math.pow((c.level[k] - 1) / Math.max(2.3, c.tall[c.root] - 1), 0.9) - 0.12 * x * x + 0.1 * (chance(k, 13) - 0.5));
    out[3 * k] = x * wide;
    out[3 * k + 1] = fork + mix(step, mix(spring, y, reach), gather);
    out[3 * k + 2] = z * reach;
  }
  return out;
}

/** Places for a tree that was never turned: one long bough to the right, with a fork for every number */
export function bough(c: Census, plot: Plot, out: Places = new Float32Array(3 * c.n + 3)): Places {
  const { n } = c;
  if (n <= 7) return crown(c, plot, out);
  const young = 1 - smooth((n - 7) / 14);
  const long = plot.bough * (1 - 0.72 * Math.exp(-(n - 7) / 15));
  const fork = plot.fork;
  const small = crown(sapling, plot, new Float32Array(24));
  const at = (t: number, k: number): [number, number, number] => [
    long * t,
    fork + long * (0.82 * t - 0.98 * t * t) + 0.045 * long * Math.sin(8.5 * t + 0.3) * Math.min(1, 4 * t) * (1 - 0.5 * t),
    0.09 * long * Math.sin(5.1 * t) + 0.02 * long * Math.sin(17 * t) * (k > 7 ? 1 : 0),
  ];
  for (let k = 1; k <= n; k++) {
    let p: [number, number, number];
    // The chain runs 4, 6, 7, 8, 9 and so on
    const link = k === 4 ? 0 : k === 5 ? 0.5 : k - 5;
    if (k < 4) p = [small[3 * k] * 0.8, fork + (small[3 * k + 1] - small[13]) * 0.8, small[3 * k + 2]];
    else {
      p = at(Math.pow(link / (n - 5), 0.94), k);
      if (k === 5) p[1] += 0.12 * plot.high;
    }
    const s = k <= 7 ? young : 0;
    for (let i = 0; i < 3; i++) out[3 * k + i] = s ? mix(p[i], small[3 * k + i], s * (i ? 1 : 0.5)) : p[i];
  }
  // The young tree's places hold only while they keep the order
  for (let k = n - 1; k >= 1; k--) out[3 * k] = Math.min(out[3 * k], out[3 * k + 3] - 1e-4);
  return out;
}

const twig = (key: number, left: TreeNode | null, right: TreeNode | null, height: number): TreeNode => ({ key, left, right, height, red: false });
const sapling = census(twig(4, twig(2, twig(1, null, null, 1), twig(3, null, null, 1), 2), twig(6, twig(5, null, null, 1), twig(7, null, null, 1), 2), 3), 7);

/** Leonardo's rule: the wood of a limb is shared out among the limbs it splits into, here one part for every number. `trunk` is the radius at the ground. */
export function limbRadius(size: number, n: number, trunk: number): number {
  return trunk * Math.sqrt(size / n);
}

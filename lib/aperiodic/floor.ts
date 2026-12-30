/**
 * A floor of hats without an edge, laid one square of ground at a time.
 *
 * `hierarchy.ts` builds a whole patch of metatiles and keeps it. A floor to walk
 * over for as long as you like cannot be kept, so this starts from a cluster of
 * the eleventh generation (about 10^9 metatiles) and only goes down the branches
 * that reach the piece of ground asked for. The same piece always comes out the
 * same, whichever piece was asked for first.
 *
 * It also places the hats themselves. The substitution works on the metatiles,
 * and each metatile stands for a fixed group of hats: four for an H, one of them
 * turned over, one for a T, and two each for a P and an F.
 *
 * Hats are whole numbers here: a point (a, b) is a/2 along e1 and b/2 along e2 of
 * `metatiles.ts`, which holds every corner of every hat.
 */

import { centroid, hatOutline, type Point } from './hat';
import { HEX_MIDPOINTS, HEX_VERTICES, hatKites, kiteFromCartesian, kiteNeighbours, type KPoint } from './kitegrid';
import { METATILES, METATILE_OUTLINES, placePoints, rotateV, toCartesian, type Metatile, type Rotation, type VPoint } from './metatiles';
import { TYPE_INDEX, type Bounds } from './hierarchy';
import { buildGeometry } from './substitution';

const SQRT3 = Math.sqrt(3);
/** The generation of the one cluster that everything else is inside */
const TOP = 11;
/** How many generations of cluster each hat remembers: 0 is its metatile */
export const LEVELS = 6;

interface PlacedHat {
  a: number;
  b: number;
  rotation: Rotation;
  /** Turned over: reflected in the vertical before it is rotated */
  mirrored: boolean;
}

/** The hats that each metatile stands for */
export const CLUSTER_HATS: Record<Metatile, readonly PlacedHat[]> = {
  H: [
    { a: 6, b: 0, rotation: 3, mirrored: false },
    { a: 0, b: 6, rotation: 3, mirrored: false },
    { a: 2, b: 2, rotation: 1, mirrored: false },
    { a: 4, b: 4, rotation: 5, mirrored: true },
  ],
  T: [{ a: 0, b: 2, rotation: 3, mirrored: false }],
  P: [
    { a: 6, b: -2, rotation: 3, mirrored: false },
    { a: 2, b: 0, rotation: 2, mirrored: false },
  ],
  F: [
    { a: 6, b: -2, rotation: 3, mirrored: false },
    { a: 2, b: 0, rotation: 2, mirrored: false },
  ],
};

/** From the kite grid of `hat.ts` to whole numbers here, which turns it by 30° and halves it */
const fromGrid = ([m, n]: KPoint): VPoint => [(m - n) / 2, n];
const flat = ([a, b]: VPoint): Point => toCartesian([a / 2, b / 2]);
const flip = ([a, b]: VPoint): VPoint => [-a, a + b];

export function placedOutline(hat: PlacedHat): VPoint[] {
  return hatOutline().map((p) => {
    const v = fromGrid(kiteFromCartesian(p));
    const [a, b] = rotateV(hat.rotation, hat.mirrored ? flip(v) : v);
    return [a + hat.a, b + hat.b];
  });
}

/* The hat as eight kites, and the fourteen kite edges round it. Kite k of a
   hexagon lies between 60k and 60k + 60 degrees, one on from kitegrid.ts. */
const kites = hatKites();
const same = (p: KPoint, q: KPoint) => p[0] === q[0] && p[1] === q[1];
const rim: { centre: VPoint; index: number; from: VPoint; to: VPoint }[] = [];
for (const kite of kites) {
  const k = kite.index;
  const at = ([m, n]: KPoint) => fromGrid([kite.centre[0] + m, kite.centre[1] + n]);
  const [c, mid, tip, next] = [at([0, 0]), at(HEX_MIDPOINTS[k]), at(HEX_VERTICES[k]), at(HEX_MIDPOINTS[(k + 1) % 6])];
  const sides = [[c, mid], [next, c], [mid, tip], [tip, next]]; // in the order of kiteNeighbours
  kiteNeighbours(kite).forEach((other, i) => {
    if (kites.some((own) => own.index === other.index && same(own.centre, other.centre))) return;
    rim.push({ centre: fromGrid(other.centre), index: (other.index + 1) % 6, from: sides[i][0], to: sides[i][1] });
  });
}
/** The middle of the hat, measured from its own corner */
export const HAT_MIDDLE = centroid(placedOutline({ a: 0, b: 0, rotation: 0, mirrored: false }).map(flat));
/** The hexagon that each of the eight kites is cut from, measured from the hat's own corner */
export const KITE_CENTRES: readonly Point[] = kites.map((k) => flat(fromGrid(k.centre)));
/** The fourteen kite edges round the hat */
export const RIM: readonly { from: Point; to: Point }[] = rim.map((e) => ({ from: flat(e.from), to: flat(e.to) }));
export const RIM_LENGTH = rim.length;

/** Where kites and their neighbours go in each of the twelve ways to lay a hat */
interface Pose { kites: number[][]; rim: number[][] }
const POSES: Pose[] = Array.from({ length: 12 }, (_, o) => {
  const turn = (o % 6) as Rotation;
  const over = o >= 6;
  const move = (centre: VPoint, index: number) => {
    const [a, b] = rotateV(turn, over ? flip(centre) : centre);
    return [a, b, ((over ? 8 - index : index) + turn) % 6];
  };
  return {
    kites: kites.map((k) => move(fromGrid(k.centre), (k.index + 1) % 6)),
    rim: rim.map((e) => move(e.centre, e.index)),
  };
});

/* Hexagons are counted in rows, 1.5 apart, √3 between neighbours, odd rows half a step along */
const origin = (() => {
  const { a, b, rotation } = CLUSTER_HATS.T[0];
  const [x, y] = rotateV(rotation, fromGrid(kites[0].centre));
  return [x + a, y + b];
})();
const rowOf = (a: number, b: number) => ((a - origin[0]) / 2 + b - origin[1]) / 3;
const colOf = (a: number, row: number) => ((a - origin[0]) / 2 - (row & 1)) / 2;
const corner = flat([origin[0], origin[1]]);
export const hexCentre = (col: number, row: number): Point =>
  ({ x: corner.x + SQRT3 * (col + 0.5 * (row & 1)), y: corner.y + 1.5 * row });
/** The kite under a point */
export function kiteAt(p: Point): { col: number; row: number; kite: number } {
  let best = { col: 0, row: 0, kite: 0 };
  let near = Infinity;
  const guess = Math.floor((p.y - corner.y) / 1.5);
  for (const row of [guess, guess + 1]) {
    const col = Math.round((p.x - corner.x) / SQRT3 - 0.5 * (row & 1));
    const c = hexCentre(col, row);
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d >= near) continue;
    near = d;
    best = { col, row, kite: (Math.floor((Math.atan2(p.y - c.y, p.x - c.x) * 3) / Math.PI) + 6) % 6 };
  }
  return best;
}

/** One hat of the floor. Two hats share a cluster of generation k when `chain[k]` agrees. */
export interface FloorHat {
  a: number;
  b: number;
  /** 0 to 5 for the turn in sixths, and 6 more if it is turned over */
  pose: number;
  /** Its cluster at each generation. The remainder on dividing by 24 gives type and turn. */
  chain: number[];
  /** Part of the group asked for, or of a repeat of it */
  repeat: boolean;
}

/** A group of hats to look for elsewhere: some or all of the metatiles of a kind of cluster */
export interface Group {
  level: number;
  kind: number;
  /** Its metatiles, as keys measured from the cluster's own corner */
  tiles: Set<number>;
}
export const kindOf = (key: number) => key % 24;

const pack = (type: number, rotation: number, a: number, b: number) =>
  ((a + 0x100000) * 0x200000 + (b + 0x100000)) * 24 + type * 6 + rotation;
/** Where the corner of a packed tile is */
function cornerOf(key: number): VPoint {
  const place = Math.floor(key / 24);
  const b = (place % 0x200000) - 0x100000;
  return [(place - b - 0x100000) / 0x200000 - 0x100000, b];
}

export function openFloor() {
  const { transforms } = buildGeometry(TOP);
  const extents: Bounds[][] = [];
  for (let level = 0; level <= TOP; level++) {
    extents.push(METATILES.flatMap((type) => [0, 1, 2, 3, 4, 5].map((r) => {
      const boxes = level === 0
        ? placePoints(METATILE_OUTLINES[type], r as Rotation, 0, 0).map(toCartesian).map(({ x, y }) => ({ minX: x, maxX: x, minY: y, maxY: y }))
        : transforms[level - 1][type].map((child) => {
          const { x, y } = toCartesian(rotateV(r as Rotation, [child.a, child.b]));
          const box = extents[level - 1][TYPE_INDEX[child.type] * 6 + ((r + child.rotation) % 6)];
          return { minX: box.minX + x, maxX: box.maxX + x, minY: box.minY + y, maxY: box.maxY + y };
        });
      return {
        minX: Math.min(...boxes.map((b) => b.minX)), maxX: Math.max(...boxes.map((b) => b.maxX)),
        minY: Math.min(...boxes.map((b) => b.minY)), maxY: Math.max(...boxes.map((b) => b.maxY)),
      };
    })));
  }
  const top = extents[TOP][0];

  /** Every hat of the metatiles that meet a box */
  function hatsIn(view: Bounds, group?: Group): FloorHat[] {
    const tiles = new Map<number, number[]>();
    const alike = new Set<number>();
    const seen = Array.from({ length: TOP }, () => new Set<number>());
    const chain: number[] = new Array(LEVELS).fill(0);
    // A tile on the border of two clusters is handed out by both, and the first keeps it, as in
    // hierarchy.ts. Inside a repeat, `from` is its corner, and every branch is gone down again.
    const walk = (level: number, type: number, r: number, a: number, b: number, from?: VPoint) => {
      const box = extents[level][type * 6 + r];
      const x = (a * SQRT3) / 2;
      const y = a / 2 + b;
      if (box.maxX + x < view.minX || box.minX + x > view.maxX || box.maxY + y < view.minY || box.minY + y > view.maxY) return;
      const key = pack(type, r, a, b);
      if (from) {
        if (level === 0) { if (group!.tiles.has(pack(type, r, a - from[0], b - from[1]))) alike.add(key); return; }
      } else {
        if (level < TOP) { if (seen[level].has(key)) return; seen[level].add(key); }
        if (level < LEVELS) chain[level] = key;
        if (level === 0) { tiles.set(key, chain.slice()); return; }
      }
      const inside = !from && group?.level === level && group.kind === kindOf(key);
      for (const child of transforms[level - 1][METATILES[type]]) {
        const [ca, cb] = rotateV(r as Rotation, [child.a, child.b]);
        const t = TYPE_INDEX[child.type];
        const turn = (r + child.rotation) % 6;
        walk(level - 1, t, turn, a + ca, b + cb, from);
        if (inside) walk(level - 1, t, turn, a + ca, b + cb, [a, b]);
      }
    };
    walk(TOP, 0, 0, 0, 0);

    const hats: FloorHat[] = [];
    for (const [key, line] of tiles) {
      const kind = kindOf(key);
      const [a, b] = cornerOf(key);
      const r = kind % 6;
      for (const hat of CLUSTER_HATS[METATILES[(kind - r) / 6]]) {
        const [ha, hb] = rotateV(r as Rotation, [hat.a, hat.b]);
        hats.push({
          a: ha + 2 * a, b: hb + 2 * b, chain: line, repeat: alike.has(key),
          pose: ((hat.rotation + r) % 6) + (hat.mirrored ? 6 : 0),
        });
      }
    }
    return hats;
  }

  /** The hats in one hat's cluster */
  function cluster(hat: FloorHat, level: number): FloorHat[] {
    const key = hat.chain[level];
    const { x, y } = toCartesian(cornerOf(key));
    const box = extents[level][kindOf(key)];
    return hatsIn({ minX: box.minX + x, maxX: box.maxX + x, minY: box.minY + y, maxY: box.maxY + y }).filter((h) => h.chain[level] === key);
  }

  return {
    /** Far from every edge */
    middle: { x: (top.minX + top.maxX) / 2, y: (top.minY + top.maxY) / 2 },
    hatsIn,
    cluster,
    /** A hat's cluster, as a group to look for elsewhere */
    group(hat: FloorHat, level: number): Group {
      const [a, b] = cornerOf(hat.chain[level]);
      const tiles = cluster(hat, level).map((h) => {
        const [ta, tb] = cornerOf(h.chain[0]);
        const kind = kindOf(h.chain[0]);
        return pack(Math.floor(kind / 6), kind % 6, ta - a, tb - b);
      });
      return { level, kind: kindOf(hat.chain[level]), tiles: new Set(tiles) };
    },
    /**
     * Write a square of hexagons for the graphics card: `size` rows of `size` hexagons of six
     * kites, four whole numbers for each kite. components/Aperiodic/Room/shaders.ts says what the bits mean.
     */
    lay(col: number, row: number, size: number, out: Uint32Array, picked?: FloorHat, group?: Group): void {
      const pad = 3;
      const wide = size + 2 * pad;
      const [low, high] = [hexCentre(col, row), hexCentre(col + size, row + size)];
      const view = { minX: low.x - 3, minY: low.y - 3, maxX: high.x + 3, maxY: high.y + 3 };
      const hats = hatsIn(view, group);
      const owner = new Int32Array(wide * wide * 6).fill(-1);
      const slot = (a: number, b: number, k: number) => {
        const r = rowOf(a, b);
        const i = colOf(a, r) - col + pad;
        const j = r - row + pad;
        return i < 0 || j < 0 || i >= wide || j >= wide ? -1 : (j * wide + i) * 6 + k;
      };
      hats.forEach((hat, h) => {
        for (const [a, b, k] of POSES[hat.pose].kites) {
          const s = slot(hat.a + a, hat.b + b, k);
          if (s >= 0) owner[s] = h;
        }
      });
      out.fill(0);
      hats.forEach((hat, h) => {
        let own: number[] | null = null;
        POSES[hat.pose].kites.forEach(([a, b, k], q) => {
          const s = slot(hat.a + a, hat.b + b, k);
          if (s < 0 || owner[s] !== h) return;
          const hex = (s - k) / 6;
          const i = (hex % wide) - pad;
          const j = Math.floor(hex / wide) - pad;
          if (i < 0 || j < 0 || i >= size || j >= size) return;
          own ??= describe(hat, hats, owner, slot, picked);
          const at = ((j * size + i) * 6 + k) * 4;
          out[at] = own[0] | (q << 4);
          out[at + 1] = own[1];
          out[at + 2] = own[2];
          out[at + 3] = own[3] | ((((col + i) >> 5) & 63) << 14) | ((((row + j) >> 5) & 63) << 20);
        });
      });
    },
  };
}

/** A few bits that look random and depend only on the key */
function scramble(key: number, bits: number): number {
  let h = Math.imul(key % 4294967296, 0x9e3779b1) ^ Math.imul(Math.floor(key / 4294967296) + 77, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
  return ((h ^ (h >>> 13)) >>> 4) & ((1 << bits) - 1);
}

/** How far up two hats have to go to find a cluster they share: 0 for the same metatile */
export function meeting(one: FloorHat, two: FloorHat): number {
  for (let level = 0; level < LEVELS; level++) if (one.chain[level] === two.chain[level]) return level;
  return LEVELS;
}

/** The parts of a kite's four numbers that are the same all over its hat */
function describe(hat: FloorHat, hats: FloorHat[], owner: Int32Array, slot: (a: number, b: number, k: number) => number, picked?: FloorHat): number[] {
  const out = [hat.pose, 0, 0, 0];
  hat.chain.forEach((key, level) => { out[0] |= Math.floor(kindOf(key) / 6) << (7 + 2 * level); });
  out[0] |= scramble(hat.a * 4099 + hat.b + 3e9, 13) << 19;
  POSES[hat.pose].rim.forEach(([a, b, k], i) => {
    const s = slot(hat.a + a, hat.b + b, k);
    // 1 inside one metatile, 2 between metatiles of a cluster, and so on
    const step = 1 + (s < 0 || owner[s] < 0 ? 0 : meeting(hat, hats[owner[s]]));
    if (i < 10) out[1] |= step << (3 * i);
    else out[2] |= step << (3 * (i - 10));
  });
  for (let level = 0; level < 4; level++) out[2] |= scramble(hat.chain[level], 5) << (12 + 5 * level);
  // Next to the hat that was tapped: 1 for that hat, 2 for its metatile, up to 7
  const mark = !picked ? 0 : picked.a === hat.a && picked.b === hat.b ? 1 : (2 + meeting(hat, picked)) & 7;
  out[3] = 1 | (mark << 1) | (hat.repeat ? 16 : 0) | (scramble(hat.chain[4], 4) << 5) | (scramble(hat.chain[5], 4) << 9);
  return out;
}

/** A place on a hat, measured from the hat's own corner, as a place on the floor. */
export function onFloor(hat: Pick<FloorHat, 'a' | 'b' | 'pose'>, at: Point): Point {
  const turn = ((hat.pose % 6) * Math.PI) / 3;
  const x = hat.pose < 6 ? at.x : -at.x;
  const c = flat([hat.a, hat.b]);
  return { x: c.x + x * Math.cos(turn) - at.y * Math.sin(turn), y: c.y + x * Math.sin(turn) + at.y * Math.cos(turn) };
}

export const outlineOf = (hat: Pick<FloorHat, 'a' | 'b' | 'pose'>): Point[] =>
  placedOutline({ a: hat.a, b: hat.b, rotation: (hat.pose % 6) as Rotation, mirrored: hat.pose >= 6 }).map(flat);

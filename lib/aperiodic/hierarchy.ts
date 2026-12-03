/**
 * The substitution hierarchy, materialised once and then queried.
 *
 * `metatilePatch(seed, generations)` in `substitution.ts` returns the level-0
 * tiles of a patch and nothing else. For a canvas that is not enough: drawing
 * wants the tiles that fall in the viewport and nothing more, colouring by
 * hierarchy wants to know which supertile a tile belongs to at each level, and
 * clicking wants the whole chain from the tile up to the seed. All three are the
 * same question — where does this tile sit in the tree — so the tree is what is
 * built here.
 *
 * Two things about the construction are worth stating.
 *
 * **Deduplication is not optional.** A supertile that owns half of a P or F
 * emits the whole tile, so two neighbours emit the same placement.
 * `substituteGeometrically` drops the repeat, and so does this. The first parent
 * to emit a tile keeps it. Without that the patch grows by about 11 per
 * generation instead of phi^4 = 6.854: descending an H seed to generation 6
 * without deduplication visits 2,008,732 tiles for the 242,962 that exist, and
 * edge cancellation — which is how supertile outlines are found — silently
 * breaks, because a tile drawn twice cancels against itself.
 *
 * **Children are contiguous.** Levels are built one at a time, walking the
 * parents in order and appending each tile the first time it appears. So the
 * children of a parent occupy a run of consecutive indices, one `childStart`
 * array per level records where each run begins, and the level-0 descendants of
 * any tile at any level are a single interval found by following `childStart`
 * down. That interval is what makes "outline this supertile" and "highlight
 * everything under this one" cost nothing.
 *
 * Culling uses `extent(level, type, rotation)`: a level-k tile of a given type
 * and rotation covers the same region up to translation, so 4 types x 6
 * rotations x (levels + 1) boxes bound every tile in the patch. Deduplication
 * only ever removes tiles from a subtree, so those boxes stay valid bounds.
 */

import { containsPoint, type Point } from './hat';
import {
  METATILES,
  METATILE_OUTLINES,
  METATILE_TRIANGLE_AREA,
  ROTATIONS,
  latticeArea2,
  placePoints,
  rotateV,
  toCartesian,
  type Metatile,
  type Rotation,
  type VPoint,
} from './metatiles';
import { buildGeometry, type SubstitutionGeometry } from './substitution';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const TYPE_INDEX: Record<Metatile, number> = { H: 0, T: 1, P: 2, F: 3 };
export const TYPE_BY_INDEX: readonly Metatile[] = ['H', 'T', 'P', 'F'];

const ROTATION_COUNT = 6;
const SQRT3_OVER_2 = Math.sqrt(3) / 2;

/** One generation of the patch, in parallel typed arrays. */
interface PatchLevel {
  /** 0 is the finest level; `generations` holds the single seed tile. */
  level: number;
  count: number;
  type: Uint8Array;
  rotation: Uint8Array;
  a: Int32Array;
  b: Int32Array;
  /** Index of the parent in the next coarser level; -1 for the seed. */
  parent: Int32Array;
  /**
   * Children of tile i, in the next finer level, are the indices
   * [childStart[i], childStart[i + 1]). Length is count + 1; empty at level 0.
   */
  childStart: Int32Array;
}

export interface TilingPatch {
  seed: Metatile;
  generations: number;
  geometry: SubstitutionGeometry;
  /** levels[0] is the finest; levels[generations] is the seed. */
  levels: PatchLevel[];
  /** Extent of a level-k tile of a type and rotation, anchored at the origin. */
  extent(level: number, type: number, rotation: number): Bounds;
  /** Cartesian polygon through the paper's marked corners of such a tile. */
  cornerPolygon(level: number, type: number, rotation: number): readonly Point[];
  bounds: Bounds;
  /** Level-0 tiles in the patch. */
  tileCount: number;
}

/** Pack a placement into one safe integer, for deduplication. */
function packed(type: number, rotation: number, a: number, b: number): number {
  return ((a + 0x100000) * 0x200000 + (b + 0x100000)) * 24 + type * 6 + rotation;
}

export function buildPatch(seed: Metatile, generations: number): TilingPatch {
  if (!Number.isInteger(generations) || generations < 0) {
    throw new Error('generations must be a non-negative integer');
  }
  const geometry = buildGeometry(generations);

  const slot = (type: number, rotation: number) => type * ROTATION_COUNT + rotation;
  const slots = METATILES.length * ROTATION_COUNT;
  const extents: Bounds[][] = [];
  const corners: Point[][][] = [];

  for (let level = 0; level <= generations; level++) {
    const levelExtents: Bounds[] = new Array(slots);
    const levelCorners: Point[][] = new Array(slots);
    for (const type of METATILES) {
      for (let rotation = 0; rotation < ROTATION_COUNT; rotation++) {
        const box: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
        if (level === 0) {
          for (const v of placePoints(METATILE_OUTLINES[type], rotation as Rotation, 0, 0)) {
            const p = toCartesian(v);
            if (p.x < box.minX) box.minX = p.x;
            if (p.y < box.minY) box.minY = p.y;
            if (p.x > box.maxX) box.maxX = p.x;
            if (p.y > box.maxY) box.maxY = p.y;
          }
        } else {
          for (const child of geometry.transforms[level - 1][type]) {
            const [ca, cb] = rotateV(rotation as Rotation, [child.a, child.b]);
            const x = ca * SQRT3_OVER_2;
            const y = ca * 0.5 + cb;
            const inner =
              extents[level - 1][
                slot(TYPE_INDEX[child.type], (rotation + child.rotation) % ROTATION_COUNT)
              ];
            if (inner.minX + x < box.minX) box.minX = inner.minX + x;
            if (inner.minY + y < box.minY) box.minY = inner.minY + y;
            if (inner.maxX + x > box.maxX) box.maxX = inner.maxX + x;
            if (inner.maxY + y > box.maxY) box.maxY = inner.maxY + y;
          }
        }
        levelExtents[slot(TYPE_INDEX[type], rotation)] = box;
        levelCorners[slot(TYPE_INDEX[type], rotation)] = placePoints(
          geometry.corners[level][type],
          rotation as Rotation,
          0,
          0,
        ).map(toCartesian);
      }
    }
    extents.push(levelExtents);
    corners.push(levelCorners);
  }

  const levels: PatchLevel[] = new Array(generations + 1);
  levels[generations] = {
    level: generations,
    count: 1,
    type: Uint8Array.of(TYPE_INDEX[seed]),
    rotation: Uint8Array.of(0),
    a: Int32Array.of(0),
    b: Int32Array.of(0),
    parent: Int32Array.of(-1),
    childStart: new Int32Array(2),
  };

  for (let level = generations; level >= 1; level--) {
    const above = levels[level];
    const type: number[] = [];
    const rotation: number[] = [];
    const a: number[] = [];
    const b: number[] = [];
    const parent: number[] = [];
    const seen = new Map<number, number>();

    for (let i = 0; i < above.count; i++) {
      above.childStart[i] = type.length;
      const parentType = TYPE_BY_INDEX[above.type[i]];
      const parentRotation = above.rotation[i];
      const m = ROTATIONS[parentRotation];
      for (const child of geometry.transforms[level - 1][parentType]) {
        const childType = TYPE_INDEX[child.type];
        const childRotation = (parentRotation + child.rotation) % ROTATION_COUNT;
        const ca = m[0] * child.a + m[1] * child.b + above.a[i];
        const cb = m[2] * child.a + m[3] * child.b + above.b[i];
        const key = packed(childType, childRotation, ca, cb);
        if (seen.has(key)) continue;
        seen.set(key, type.length);
        type.push(childType);
        rotation.push(childRotation);
        a.push(ca);
        b.push(cb);
        parent.push(i);
      }
    }
    above.childStart[above.count] = type.length;

    levels[level - 1] = {
      level: level - 1,
      count: type.length,
      type: Uint8Array.from(type),
      rotation: Uint8Array.from(rotation),
      a: Int32Array.from(a),
      b: Int32Array.from(b),
      parent: Int32Array.from(parent),
      childStart: new Int32Array(level - 1 === 0 ? 0 : type.length + 1),
    };
  }

  const bounds = extents[generations][slot(TYPE_INDEX[seed], 0)];

  return {
    seed,
    generations,
    geometry,
    levels,
    extent: (level, type, rotation) => extents[level][slot(type, rotation)],
    cornerPolygon: (level, type, rotation) => corners[level][slot(type, rotation)],
    bounds,
    tileCount: levels[0].count,
  };
}

/* ------------------------------------------------------------------ */
/* Traversal                                                           */
/* ------------------------------------------------------------------ */

/** One tile handed to a visitor. Reused between calls — copy anything kept. */
interface VisitedTile {
  index: number;
  type: number;
  rotation: number;
  a: number;
  b: number;
  /** Index, in level `markLevel`, of this tile's ancestor there. */
  markIndex: number;
  /** Type of that ancestor. */
  markType: number;
}

interface VisitOptions {
  /** World-space viewport. Subtrees that miss it are never entered. */
  view?: Bounds;
  /** Give up after this many tiles; `truncated` says whether it happened. */
  maxTiles?: number;
  /** Level whose ancestor is reported as `markIndex` and `markType`. */
  markLevel?: number;
}

interface VisitResult {
  tiles: number;
  truncated: boolean;
  /** Nodes examined, pruned subtrees included — the cost of culling itself. */
  visited: number;
}

/**
 * Walk the level-0 tiles that meet the viewport, in hierarchy order.
 *
 * The visitor is handed one mutable object reused across calls, so a full walk
 * allocates nothing per tile.
 */
export function visitTiles(
  patch: TilingPatch,
  visit: (tile: VisitedTile) => void,
  options: VisitOptions = {},
): VisitResult {
  const view = options.view;
  const maxTiles = options.maxTiles ?? Infinity;
  const markLevel = Math.max(0, Math.min(options.markLevel ?? patch.generations, patch.generations));

  const scratch: VisitedTile = {
    index: 0,
    type: 0,
    rotation: 0,
    a: 0,
    b: 0,
    markIndex: 0,
    markType: 0,
  };
  const result: VisitResult = { tiles: 0, truncated: false, visited: 0 };

  const walk = (level: number, index: number, markIndex: number, markType: number): void => {
    if (result.tiles >= maxTiles) {
      result.truncated = true;
      return;
    }
    const data = patch.levels[level];
    result.visited++;
    const a = data.a[index];
    const b = data.b[index];
    const x = a * SQRT3_OVER_2;
    const y = a * 0.5 + b;
    const box = patch.extent(level, data.type[index], data.rotation[index]);
    if (
      view &&
      (box.maxX + x < view.minX ||
        box.minX + x > view.maxX ||
        box.maxY + y < view.minY ||
        box.minY + y > view.maxY)
    ) {
      return;
    }

    let mi = markIndex;
    let mt = markType;
    if (level === markLevel) {
      mi = index;
      mt = data.type[index];
    }

    if (level === 0) {
      scratch.index = index;
      scratch.type = data.type[index];
      scratch.rotation = data.rotation[index];
      scratch.a = a;
      scratch.b = b;
      scratch.markIndex = mi;
      scratch.markType = mt;
      result.tiles++;
      visit(scratch);
      return;
    }

    const start = data.childStart[index];
    const end = data.childStart[index + 1];
    for (let c = start; c < end; c++) walk(level - 1, c, mi, mt);
  };

  walk(patch.generations, 0, 0, patch.levels[patch.generations].type[0]);
  return result;
}

/** Walk the tiles of one level that meet the viewport. */
export function visitLevel(
  patch: TilingPatch,
  level: number,
  visit: (index: number) => void,
  view?: Bounds,
): number {
  const data = patch.levels[level];
  let count = 0;
  for (let i = 0; i < data.count; i++) {
    const x = data.a[i] * SQRT3_OVER_2;
    const y = data.a[i] * 0.5 + data.b[i];
    const box = patch.extent(level, data.type[i], data.rotation[i]);
    if (
      view &&
      (box.maxX + x < view.minX ||
        box.minX + x > view.maxX ||
        box.maxY + y < view.minY ||
        box.minY + y > view.maxY)
    ) {
      continue;
    }
    count++;
    visit(i);
  }
  return count;
}

/**
 * The exact extent of the level-0 tiles, which is smaller than `patch.bounds`.
 *
 * `patch.bounds` is the extent of an isolated seed, computed before
 * deduplication, so it also covers the whole P and F tiles a supertile emits and
 * a neighbour then claims. This walks the tiles that survived.
 */
export function tileBounds(patch: TilingPatch): Bounds {
  const data = patch.levels[0];
  const box: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (let i = 0; i < data.count; i++) {
    const x = data.a[i] * SQRT3_OVER_2;
    const y = data.a[i] * 0.5 + data.b[i];
    const inner = patch.extent(0, data.type[i], data.rotation[i]);
    if (inner.minX + x < box.minX) box.minX = inner.minX + x;
    if (inner.minY + y < box.minY) box.minY = inner.minY + y;
    if (inner.maxX + x > box.maxX) box.maxX = inner.maxX + x;
    if (inner.maxY + y > box.maxY) box.maxY = inner.maxY + y;
  }
  return box;
}

/** Cartesian outline of a placed level-0 metatile. */
export function tilePolygon(type: number, rotation: number, a: number, b: number): Point[] {
  return placePoints(METATILE_OUTLINES[TYPE_BY_INDEX[type]], rotation as Rotation, a, b).map(
    toCartesian,
  );
}

/* ------------------------------------------------------------------ */
/* Ancestry                                                            */
/* ------------------------------------------------------------------ */

/** One link in the chain from a level-0 tile up to the seed. */
export interface HierarchyLink {
  level: number;
  index: number;
  type: Metatile;
  rotation: Rotation;
  a: number;
  b: number;
}

export function linkAt(patch: TilingPatch, level: number, index: number): HierarchyLink {
  const data = patch.levels[level];
  return {
    level,
    index,
    type: TYPE_BY_INDEX[data.type[index]],
    rotation: data.rotation[index] as Rotation,
    a: data.a[index],
    b: data.b[index],
  };
}

/** The chain from a level-0 tile up to the seed, innermost first. */
export function ancestry(patch: TilingPatch, index: number): HierarchyLink[] {
  const chain: HierarchyLink[] = [];
  let current = index;
  for (let level = 0; level <= patch.generations; level++) {
    chain.push(linkAt(patch, level, current));
    if (level === patch.generations) break;
    current = patch.levels[level].parent[current];
  }
  return chain;
}

/**
 * The level-0 tiles under a tile, as the interval [start, end).
 *
 * Contiguous because each level is built by walking its parents in order.
 */
export function descendantRange(
  patch: TilingPatch,
  level: number,
  index: number,
): { start: number; end: number } {
  let start = index;
  let end = index + 1;
  for (let k = level; k >= 1; k--) {
    const data = patch.levels[k];
    start = data.childStart[start];
    end = data.childStart[end];
  }
  return { start, end };
}

/**
 * Which level-0 tile contains a point, or null.
 *
 * Descends the tree, so the cost is the depth rather than the tile count, and
 * the chain of supertiles falls out of the descent rather than being looked up.
 */
export function locate(patch: TilingPatch, point: Point): HierarchyLink[] | null {
  const search = (level: number, index: number): number | null => {
    const data = patch.levels[level];
    const a = data.a[index];
    const b = data.b[index];
    const x = a * SQRT3_OVER_2;
    const y = a * 0.5 + b;
    const box = patch.extent(level, data.type[index], data.rotation[index]);
    if (
      point.x < box.minX + x ||
      point.x > box.maxX + x ||
      point.y < box.minY + y ||
      point.y > box.maxY + y
    ) {
      return null;
    }
    if (level === 0) {
      const inside = containsPoint(
        tilePolygon(data.type[index], data.rotation[index], a, b),
        point,
      );
      return inside ? index : null;
    }
    for (let c = data.childStart[index]; c < data.childStart[index + 1]; c++) {
      const hit = search(level - 1, c);
      if (hit !== null) return hit;
    }
    return null;
  };

  const leaf = search(patch.generations, 0);
  return leaf === null ? null : ancestry(patch, leaf);
}

/* ------------------------------------------------------------------ */
/* Exact outlines                                                      */
/* ------------------------------------------------------------------ */

/** The six primitive steps of the triangular lattice, all of unit length. */
const UNIT_STEPS: readonly VPoint[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];

function unitStepIndex(da: number, db: number): number {
  for (let i = 0; i < UNIT_STEPS.length; i++) {
    if (UNIT_STEPS[i][0] === da && UNIT_STEPS[i][1] === db) return i;
  }
  return -1;
}

const VERTEX_SPAN = 0x80000;
function vertexKey(a: number, b: number): number {
  return (a + 0x40000) * VERTEX_SPAN + (b + 0x40000);
}

/**
 * The outline of a run of level-0 tiles, as closed lattice loops.
 *
 * Every metatile edge is an integer multiple of one of the six unit lattice
 * steps, so the region is a union of unit segments. A segment interior to the
 * region is traversed once each way by the two tiles that share it, so
 * cancelling opposite pairs leaves exactly the boundary. Integers throughout —
 * nothing here decides adjacency by tolerance.
 *
 * Loops come back counterclockwise for the outer boundary and clockwise for any
 * hole, so `signedLoopArea` sums to the true area.
 */
export function outlineTiles(patch: TilingPatch, start: number, end: number): VPoint[][] {
  const data = patch.levels[0];
  const net = new Map<number, number>();

  const addSegment = (fa: number, fb: number, step: number): void => {
    const [sa, sb] = UNIT_STEPS[step];
    const reverse = vertexKey(fa + sa, fb + sb) * 6 + ((step + 3) % 6);
    const existing = net.get(reverse);
    if (existing) {
      if (existing === 1) net.delete(reverse);
      else net.set(reverse, existing - 1);
      return;
    }
    const forward = vertexKey(fa, fb) * 6 + step;
    net.set(forward, (net.get(forward) ?? 0) + 1);
  };

  for (let i = start; i < end; i++) {
    const outline = placePoints(
      METATILE_OUTLINES[TYPE_BY_INDEX[data.type[i]]],
      data.rotation[i] as Rotation,
      data.a[i],
      data.b[i],
    );
    for (let k = 0; k < outline.length; k++) {
      const p = outline[k];
      const q = outline[(k + 1) % outline.length];
      const da = q[0] - p[0];
      const db = q[1] - p[1];
      const steps = Math.max(Math.abs(da), Math.abs(db), Math.abs(da + db));
      if (steps === 0) continue;
      const sa = da / steps;
      const sb = db / steps;
      const index = unitStepIndex(sa, sb);
      if (index < 0) {
        throw new Error(`edge (${da},${db}) is not a multiple of a unit lattice step`);
      }
      for (let s = 0; s < steps; s++) addSegment(p[0] + sa * s, p[1] + sb * s, index);
    }
  }

  const outgoing = new Map<number, VPoint[]>();
  const coords = new Map<number, VPoint>();
  for (const [key, count] of net) {
    if (count <= 0) continue;
    const step = key % 6;
    const rest = (key - step) / 6;
    const b = (rest % VERTEX_SPAN) - 0x40000;
    const a = (rest - (b + 0x40000)) / VERTEX_SPAN - 0x40000;
    const from = vertexKey(a, b);
    coords.set(from, [a, b]);
    const list = outgoing.get(from) ?? [];
    for (let i = 0; i < count; i++) list.push([a + UNIT_STEPS[step][0], b + UNIT_STEPS[step][1]]);
    outgoing.set(from, list);
  }

  const loops: VPoint[][] = [];
  for (const startKey of Array.from(outgoing.keys())) {
    while ((outgoing.get(startKey)?.length ?? 0) > 0) {
      const origin = coords.get(startKey)!;
      const loop: VPoint[] = [];
      let current: VPoint = origin;
      for (;;) {
        const list = outgoing.get(vertexKey(current[0], current[1]));
        if (!list || list.length === 0) break;
        loop.push(current);
        current = list.pop()!;
        if (current[0] === origin[0] && current[1] === origin[1]) break;
      }
      if (loop.length >= 3) loops.push(mergeCollinear(loop));
    }
  }
  return loops;
}

/** The outline of the region a supertile owns. */
export function supertileOutline(patch: TilingPatch, level: number, index: number): VPoint[][] {
  const { start, end } = descendantRange(patch, level, index);
  return outlineTiles(patch, start, end);
}

/** Drop vertices in the middle of a straight run. */
function mergeCollinear(loop: readonly VPoint[]): VPoint[] {
  const out: VPoint[] = [];
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const prev = loop[(i + n - 1) % n];
    const here = loop[i];
    const next = loop[(i + 1) % n];
    const cross =
      (here[0] - prev[0]) * (next[1] - here[1]) - (here[1] - prev[1]) * (next[0] - here[0]);
    if (cross !== 0) out.push(here);
  }
  return out.length >= 3 ? out : [...loop];
}

/** Signed area, in unit lattice triangles, of a set of loops. Holes subtract. */
export function signedLoopArea(loops: readonly (readonly VPoint[])[]): number {
  let total = 0;
  for (const loop of loops) {
    let sum = 0;
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i];
      const q = loop[(i + 1) % loop.length];
      sum += p[0] * q[1] - q[0] * p[1];
    }
    total += sum;
  }
  return total;
}

/** Unsigned area, in unit lattice triangles, of a set of loops. */
export function loopArea(loops: readonly (readonly VPoint[])[]): number {
  let total = 0;
  for (const loop of loops) total += latticeArea2(loop);
  return total;
}

/** Cartesian polygons for a set of lattice loops. */
export function loopsToPolygons(loops: readonly (readonly VPoint[])[]): Point[][] {
  return loops.map((loop) => loop.map(toCartesian));
}

/** Area of a run of level-0 tiles, in unit lattice triangles. */
export function tileRunArea(patch: TilingPatch, start: number, end: number): number {
  let total = 0;
  for (let i = start; i < end; i++) {
    total += METATILE_TRIANGLE_AREA[TYPE_BY_INDEX[patch.levels[0].type[i]]];
  }
  return total;
}

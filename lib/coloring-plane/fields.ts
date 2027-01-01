/**
 * Flower fields for the opening picture of the module: which color grows at each place of an endless flat country,
 * and what a hoop of radius one, a rod of length one and the Moser spindle find there.
 *
 * Borders: a point on the edge of a hexagon goes to one of the fields that share it. For sizes strictly between
 * 2/√7 and 1 it does not matter which, because points of one color keep clear of distance 1 by a positive margin.
 */
import { spindlePoints } from './constructions';
import { unitDistanceGraph } from './graph';
import { bestRecipe, contact, PATCH, reach, recipePatch, tiling, type Vec, witness } from './tiles';

export type Place = readonly [number, number];
const TURN = 2 * Math.PI;

/* ------------------------------------------------------------- hexagons of flowers */

/** The longest diagonals for which seven colors work: two fields of one color are at least √7/2 of a diagonal apart. */
export const WORKING: readonly [number, number] = [2 / Math.sqrt(7), 1];
/** In the middle: one step misses the largest distance within a field by as much as it misses the next field of its color. */
export const SEVEN_SIZE = 2 / (1 + Math.sqrt(7) / 2);
/**
 * Plantings that repeat every `across` fields both ways. The one for seven is the recipe in `tiles.ts`. Those for 4, 5 and 6
 * are the best that a short search by trial and error found, each with the size (to 0.01) at which the fewest steps go wrong.
 * They all fail, which says nothing about plantings that were not tried.
 */
const PLANS: Readonly<Record<number, { size: number; across: number; table: readonly number[] }>> = {
  4: { size: 1.13, across: 4, table: [1, 0, 1, 0, 3, 2, 3, 2, 1, 0, 1, 0, 3, 2, 3, 2] },
  5: { size: 1.13, across: 4, table: [1, 2, 1, 2, 4, 3, 4, 3, 0, 2, 0, 2, 4, 3, 4, 3] },
  6: { size: 0.57, across: 4, table: [0, 1, 3, 0, 1, 1, 4, 0, 5, 4, 4, 5, 2, 2, 3, 3] },
  7: { size: SEVEN_SIZE, across: PATCH, table: recipePatch(bestRecipe('hexagons', 7)) },
};

export interface Hexagons {
  kind: 'hexagons';
  count: number;
  /** The longest diagonal */
  size: number;
  /** Color of field (i, j), row by row, for i and j from 0 up to `across`. It repeats from there. */
  table: readonly number[];
  across: number;
  /** Fields that the visitor has planted again, by `keyOf` */
  painted: ReadonlyMap<string, number>;
}
interface Drifts { kind: 'drifts'; count: 3 }
export type Planting = Hexagons | Drifts;

export const keyOf = (i: number, j: number): string => `${i},${j}`;

export const hexagons = (count: number, size = PLANS[count].size, painted: ReadonlyMap<string, number> = new Map()): Hexagons =>
  ({ kind: 'hexagons', count, ...PLANS[count], size, painted });

/** The field a place lies in. The tiles are those of `tiling('hexagons', size)`: a corner points up. */
export function fieldAt(size: number, x: number, y: number): [number, number] {
  const j = y / (0.75 * size);
  const i = x / (Math.sqrt(0.75) * size) - j / 2;
  const k = -i - j;
  let [ri, rj] = [Math.round(i), Math.round(j)];
  const rk = Math.round(k);
  const [di, dj, dk] = [Math.abs(ri - i), Math.abs(rj - j), Math.abs(rk - k)];
  if (di > dj && di > dk) ri = -rj - rk;
  else if (dj > dk) rj = -ri - rk;
  return [ri || 0, rj || 0];
}
export const fieldCenter = (size: number, i: number, j: number): Vec => [Math.sqrt(0.75) * size * (i + j / 2), 0.75 * size * j];

const wrap = (a: number, n: number) => ((a % n) + n) % n;
export const fieldColor = ({ table, across, painted }: Hexagons, i: number, j: number): number =>
  painted.get(keyOf(i, j)) ?? table[wrap(j, across) * across + wrap(i, across)];

/* ---------------------------------------------------------------- drifts of three */

/** Three sums of waves, [across, up, phase, height]. Each place takes the color whose sum is highest, so the drifts have no plan. */
export const DRIFT_WAVES: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[1.9, 1.1, 0.3, 1], [-1.3, 2.3, 1.7, 0.8], [3.7, -1.5, 4.1, 0.35]],
  [[1.5, -1.9, 2.2, 1], [2.5, 0.9, 5.1, 0.8], [-1.1, 4.1, 0.6, 0.35]],
  [[-0.7, 2.2, 3.9, 1], [2.3, 1.7, 0.9, 0.8], [3.1, 2.9, 2.8, 0.35]],
];
function driftColor(x: number, y: number): number {
  const heights = DRIFT_WAVES.map((waves) => waves.reduce((s, [p, q, phase, h]) => s + h * Math.sin(p * x + q * y + phase), 0));
  return heights.indexOf(Math.max(...heights));
}

export const colorAt = (planting: Planting, x: number, y: number): number =>
  planting.kind === 'drifts' ? driftColor(x, y) : fieldColor(planting, ...fieldAt(planting.size, x, y));

/* ----------------------------------------------------------------------- the hoop */

/** A stretch of the hoop over one color, as angles about its center */
export interface Stretch { from: number; to: number; color: number }

/** The angles at which the unit circle about (x, y) crosses a border between hexagons, worked out edge by edge */
function crossings(size: number, x: number, y: number): number[] {
  const inner = (Math.sqrt(3) / 4) * size;
  const reach = 1 + size / 2;
  const out: number[] = [];
  const rows = Math.ceil(reach / (0.75 * size));
  const [ci, cj] = fieldAt(size, x, y);
  for (let j = cj - rows - 1; j <= cj + rows + 1; j++) {
    for (let i = ci - 2 * rows - 2; i <= ci + 2 * rows + 2; i++) {
      const [hx, hy] = fieldCenter(size, i, j);
      const [dx, dy] = [x - hx, y - hy];
      const d = Math.hypot(dx, dy);
      if (d > reach || d < 1 - size / 2) continue;
      // Three of the six sides; the others belong to the fields across them
      for (let side = 0; side < 3; side++) {
        const normal = (side * Math.PI) / 3;
        const t = inner - dx * Math.cos(normal) - dy * Math.sin(normal);
        if (Math.abs(t) >= 1) continue;
        for (const angle of [normal + Math.acos(t), normal - Math.acos(t)]) {
          const along = -(dx + Math.cos(angle)) * Math.sin(normal) + (dy + Math.sin(angle)) * Math.cos(normal);
          if (Math.abs(along) <= size / 4 + 1e-12) out.push(((angle % TURN) + TURN) % TURN);
        }
      }
    }
  }
  return out.sort((p, q) => p - q);
}

const SAMPLES = 720;
/** What lies under the hoop, all the way round. Exact for hexagons; for drifts each change is found by halving. */
export function underHoop(planting: Planting, x: number, y: number): Stretch[] {
  const at = (angle: number) => colorAt(planting, x + Math.cos(angle), y + Math.sin(angle));
  let cuts: number[];
  if (planting.kind === 'hexagons') cuts = crossings(planting.size, x, y);
  else {
    cuts = [];
    for (let i = 0; i < SAMPLES; i++) {
      let [low, high] = [(i * TURN) / SAMPLES, ((i + 1) * TURN) / SAMPLES];
      const before = at(low);
      if (at(high) === before) continue;
      for (let n = 0; n < 24; n++) {
        const middle = (low + high) / 2;
        if (at(middle) === before) low = middle;
        else high = middle;
      }
      cuts.push(high);
    }
  }
  if (!cuts.length) return [{ from: 0, to: TURN, color: at(0) }];
  const out: Stretch[] = [];
  cuts.forEach((from, i) => {
    const to = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + TURN;
    if (to - from < 1e-9) return;
    const color = at((from + to) / 2);
    const last = out[out.length - 1];
    if (last && last.color === color && from - last.to < 1e-9) last.to = to;
    else out.push({ from, to, color });
  });
  return out;
}

/** Where the hoop meets the color under its own center: every such place breaks the rule */
export const faultsUnderHoop = (planting: Planting, x: number, y: number): Stretch[] => {
  const mine = colorAt(planting, x, y);
  return underHoop(planting, x, y).filter((s) => s.color === mine);
};

/** The share of all steps of length one that join two places of one color, from `fine`² centers to each field */
export function shareOfFaults(planting: Hexagons, fine = 12): number {
  // The planting repeats, so centers spread evenly over one patch of it stand for all
  const n = planting.across * fine;
  let sum = 0;
  for (let p = 0; p < n; p++) {
    for (let q = 0; q < n; q++) {
      const [x, y] = fieldCenter(planting.size, (p + 0.5) / fine, (q + 0.5) / fine);
      sum += faultsUnderHoop(planting, x, y).reduce((s, f) => s + f.to - f.from, 0) / TURN;
    }
  }
  return sum / n ** 2;
}

/* -------------------------------------------------------------------- the spindle */

const SPINDLE = unitDistanceGraph(spindlePoints());
const middle = (v: Float64Array) => v.reduce((s, t) => s + t, 0) / SPINDLE.n;
const [MX, MY] = [middle(SPINDLE.xs), middle(SPINDLE.ys)];
/** The eleven rods of the spindle, as pairs of its seven posts */
export const RODS: readonly (readonly [number, number])[] = SPINDLE.edges;
/** Its seven posts, turned by `angle` about their middle, which is put at (x, y) */
export function spindlePosts(x: number, y: number, angle: number): Place[] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return Array.from(SPINDLE.xs, (px, i): Place => {
    const [dx, dy] = [px - MX, SPINDLE.ys[i] - MY];
    return [x + c * dx - s * dy, y + s * dx + c * dy];
  });
}
/** The rods whose two ends stand on one color */
export const faultyRods = (planting: Planting, posts: readonly Place[]): number[] => {
  const colors = posts.map(([x, y]) => colorAt(planting, x, y));
  return RODS.flatMap(([a, b], i) => (colors[a] === colors[b] ? [i] : []));
};

/** A step of length one from a field to another of its color, if there is one well inside both */
export function clashOf(planting: Hexagons, i: number, j: number): [Place, Place] | null {
  const t = tiling('hexagons', planting.size);
  const mine = fieldColor(planting, i, j);
  const [cx, cy] = fieldCenter(planting.size, i, j);
  const span = Math.ceil(1 / (0.75 * planting.size)) + 2;
  for (let q = -span; q <= span; q++) {
    for (let p = -2 * span; p <= 2 * span; p++) {
      if (fieldColor(planting, i + p, j + q) !== mine) continue;
      const shift = fieldCenter(planting.size, p, q);
      if (contact(reach(t.polygon, shift)) !== 'inside') continue;
      const [a, b] = witness(t.polygon, shift);
      return [[a[0] + cx, a[1] + cy], [b[0] + cx, b[1] + cy]];
    }
  }
  return null;
}

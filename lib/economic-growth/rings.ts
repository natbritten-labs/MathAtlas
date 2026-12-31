import { MPD_SERIES } from './data/maddison';
import { seriesPoints, valueAt, type Point } from './series';

/**
 * A country's income per person drawn as the rings of a tree.
 *
 * The wood reaches as far from the heart as the highest income so far: a tree
 * cannot shrink. A year that sets a new high adds a ring. A run of years below
 * the last high adds none, and is kept as a pause, drawn as a line of resin.
 * Between estimates, incomes are interpolated as in the rest of the module.
 */

/** A year in which income reached a new high, and the wood it added, in dollars from the heart */
interface Ring {
  year: number;
  inner: number;
  outer: number;
  /** The database has a figure for this year. Otherwise it lies between two that do. */
  estimate: boolean;
}

/** Years in which income stayed below its last high */
interface Pause {
  from: number;
  to: number;
  /** The high it stayed below, and the year of that high */
  level: number;
  since: number;
  /** The largest shortfall, as a fraction of the high */
  depth: number;
  /** All the yearly shortfalls added up: grows with both length and depth */
  loss: number;
}

export interface Tree {
  code: string;
  /** The heart: income in the first year drawn */
  start: number;
  heart: number;
  /** The wood's edge: the highest income of all */
  reach: number;
  end: number;
  /** Income in the last year, which can be below the edge */
  latest: number;
  /** Income in every year from `start` to `end` */
  incomes: number[];
  rings: Ring[];
  pauses: Pause[];
}

/** England has one lone estimate for the year 1000. The yearly ones begin in 1252, and so does the tree. */
const FIRST: Record<string, number> = { GBR: 1252 };

export function growTree(code: string): Tree {
  const points: Point[] = seriesPoints(code).filter((p) => p.year >= (FIRST[code] ?? -Infinity));
  if (!points.length) throw new Error(`No series for ${code} (${Object.keys(MPD_SERIES).join(', ')})`);
  const known = new Set(points.map((p) => p.year));
  const start = points[0].year;
  const end = points[points.length - 1].year;
  const heart = points[0].value;
  const incomes = Array.from({ length: end - start + 1 }, (_, i) => valueAt(points, start + i)!);
  const rings: Ring[] = [];
  const pauses: Pause[] = [];
  let reach = heart;
  let since = start;
  let pause: Pause | null = null;
  for (let i = 1; i < incomes.length; i++) {
    const year = start + i;
    if (incomes[i] > reach) {
      rings.push({ year, inner: reach, outer: incomes[i], estimate: known.has(year) });
      reach = incomes[i];
      since = year;
      pause = null;
    } else {
      if (!pause) pauses.push((pause = { from: year, to: year, level: reach, since, depth: 0, loss: 0 }));
      const short = 1 - incomes[i] / reach;
      pause.to = year;
      pause.depth = Math.max(pause.depth, short);
      pause.loss += short;
    }
  }
  return { code, start, heart, reach, end, latest: incomes[incomes.length - 1], incomes, rings, pauses };
}

/** How far the wood reaches in a year, in dollars. Part of a year grows part of a ring. */
export function reachIn(tree: Tree, year: number): number {
  const ring = tree.rings[lastWhere(tree.rings, (r) => r.year - 1 < year)];
  if (!ring) return tree.heart;
  return ring.inner + (ring.outer - ring.inner) * Math.min(1, year - ring.year + 1);
}

/** Index of the last item for which `test` holds, when it holds for all up to some point, or −1 */
function lastWhere<T>(items: readonly T[], test: (item: T) => boolean): number {
  let lo = -1;
  let hi = items.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (test(items[mid])) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The ring at an income: the one of the first year that reached it. −1 in the heart, and the last ring beyond the edge. */
export function ringAt(tree: Tree, income: number): number {
  return income <= tree.heart ? -1 : lastWhere(tree.rings, (r) => r.inner < income);
}

/** How wide the resin of a pause is, in dollars: wider for a longer or a deeper one */
export function resinWidth(pause: Pause): number {
  return 40 * Math.pow(pause.loss, 0.3);
}

/** Income if it grew by the same rate every year after the last one: arithmetic, not a forecast */
export function ahead(tree: Tree, rate: number, years: number): number {
  return tree.latest * Math.pow(1 + rate, years);
}

// ---- how the wood wavers

/**
 * The waver of the rings, as [turns, size, start, drift]: a ring of income r
 * lies at r · (1 + waver) from the heart. Every wave goes a whole number of
 * times round, so a ring's mean distance is exactly r. The waves drift slowly
 * with the logarithm of r, so that neighbours keep the same shape, and so
 * slowly that no ring can touch the next.
 */
export const WAVES: readonly (readonly [number, number, number, number])[] = [
  [1, 0.034, 0.7, 0.35], [2, 0.021, 2.1, -0.4], [3, 0.013, 4.4, 0.6], [5, 0.0065, 1.2, -0.9],
  [7, 0.0042, 5.3, 1.1], [11, 0.0022, 3.6, -1.6], [17, 0.0012, 0.2, 2.2], [29, 0.0006, 2.9, -3.0],
];
/** Nearer the heart than this many dollars the waver no longer drifts */
export const CORE = 400;

const waver = (income: number, angle: number, seed: number) => {
  const s = Math.log(Math.max(income, CORE) / CORE);
  return WAVES.reduce((sum, [n, size, from, drift]) => sum + size * Math.cos(n * angle + from + n * seed * 1.7 + seed + drift * s), 0);
};

/** Distance from the heart, in dollars, at which a ring is drawn in one direction */
export const drawnAt = (income: number, angle: number, seed: number) => income * (1 + waver(income, angle, seed));

/** The other way round: the income of the ring drawn at a distance from the heart */
export function incomeAt(distance: number, angle: number, seed: number): number {
  let income = distance;
  for (let k = 0; k < 5; k++) income = distance / (1 + waver(income, angle, seed));
  return income;
}

/**
 * A fan cut into blades that slide together into a Perron tree, for the module's opening picture.
 *
 * The fan is the triangle of height 1 on the base [0, 2] with its top at (1, 1), so it has area 1 and
 * holds a needle of length 1 in every direction from 45° to 135°. Everything is kept as sideways
 * shifts of 2⁹ equal slivers. A coarser fan of 2ᵏ blades is the same slivers moving in groups, which
 * lets the picture pass from any fan to any other by sliding alone.
 *
 * A second, equal fan lies across the first, turned a quarter turn. It holds the directions from 135°
 * to 225°, so the two of them hold every direction there is.
 */
import { type Point } from './geometry';
import { defaultAlpha } from './besicovitch';

export const FINEST = 9;
export const SLIVERS = 2 ** FINEST;
const WIDTH = 2 / SLIVERS;

/** How long one round of sliding takes, when a new round starts every 1 */
const ROUND = 2.2;
/** How far behind the first blades of a round the last ones set off */
const RIPPLE = 0.7;

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** One round: every second group of `size` blades slides by its own amount */
interface Round { size: number; moves: number[] }

/**
 * Schoenberg’s construction as in `perronOffsets`, but keeping the rounds apart: neighbours first,
 * then pairs of pairs, and so on. `moves[j]` is the slide of the j-th right-hand group.
 */
function foldRounds(k: number): Round[] {
  const alpha = defaultAlpha(k);
  const width = 2 / 2 ** k;
  const rounds: Round[] = [];
  // How far the heart of each group has moved. The left group of a pair never moves in its round.
  let hearts = new Array<number>(2 ** k).fill(0);
  let scale = 1;
  for (let size = 1; size < 2 ** k; size *= 2) {
    const moves: number[] = [];
    for (let g = 0; g < hearts.length; g += 2) moves.push(hearts[g] - hearts[g + 1] - size * width * (1 - scale * (2 * alpha - 1)));
    rounds.push({ size, moves });
    hearts = hearts.filter((_, g) => g % 2 === 0);
    scale *= alpha;
  }
  return rounds;
}

const known = new Map<number, Round[]>();
const roundsOf = (k: number) => {
  let r = known.get(k);
  if (!r) known.set(k, r = foldRounds(k));
  return r;
};

/** Where every sliver is when 2ᵏ blades have gone the share `t` of the way from open fan to tree, centred on x = 0 */
export function slideBlades(k: number, t: number, out: Float64Array = new Float64Array(SLIVERS)): Float64Array {
  const each = SLIVERS / 2 ** k;
  const clock = t * (k - 1 + ROUND + RIPPLE);
  out.fill(0);
  roundsOf(k).forEach(({ size, moves }, r) => {
    moves.forEach((move, j) => {
      const by = move * ease((clock - r - (RIPPLE * j) / moves.length) / ROUND);
      if (by) for (let i = (2 * j + 1) * size * each; i < (2 * j + 2) * size * each; i++) out[i] += by;
    });
  });
  let mean = 0;
  for (const x of out) mean += x / SLIVERS;
  for (let i = 0; i < SLIVERS; i++) out[i] -= mean + 1;
  return out;
}

/** The sliver that holds a direction, an angle from the x-axis between 45° and 135° */
export function sliverFor(angle: number): number {
  return Math.min(SLIVERS - 1, Math.max(0, Math.floor((1 - 1 / Math.tan(angle)) / WIDTH)));
}

/** The direction along the middle of a sliver */
export function directionOf(sliver: number): number {
  return Math.atan2(1, 1 - (sliver + 0.5) * WIDTH);
}

/** The corners of a sliver shifted by `x`: two on the base, then the top */
export function sliverAt(sliver: number, x: number): [Point, Point, Point] {
  return [[sliver * WIDTH + x, 0], [(sliver + 1) * WIDTH + x, 0], [1 + x, 1]];
}

const order = new Uint16Array(SLIVERS);

/**
 * The area the silk covers. At each height the slivers are intervals, whose union has a length that is
 * linear in the height except at crossings, so the midpoint rule over many heights is close to exact.
 */
export function coveredArea(shifts: ArrayLike<number>, heights = 240): number {
  for (let i = 0; i < SLIVERS; i++) order[i] = i;
  let area = 0;
  for (let h = 0; h < heights; h++) {
    const y = (h + 0.5) / heights;
    const wide = WIDTH * (1 - y);
    // Sort by the left end. The order hardly changes from one height to the next, so insertion is quick.
    const left = (i: number) => i * wide + shifts[i];
    for (let a = 1; a < SLIVERS; a++) {
      const i = order[a], x = left(i);
      let b = a - 1;
      while (b >= 0 && left(order[b]) > x) { order[b + 1] = order[b]; b--; }
      order[b + 1] = i;
    }
    let end = -Infinity;
    for (let a = 0; a < SLIVERS; a++) {
      const x = left(order[a]);
      if (x + wide > end) { area += x + wide - Math.max(end, x); end = x + wide; }
    }
  }
  return area / heights;
}

/** The second fan is the first one turned a quarter turn to the left about this point, where the pair covers least */
export const PIVOT: Point = [0, 0.2];

/** Where a point of the first fan is found again in the second */
export function crossed([x, y]: Point): Point {
  return [PIVOT[0] + PIVOT[1] - y, PIVOT[1] - PIVOT[0] + x];
}

/** The fan and the sliver that hold a line at any angle, and its angle on that fan, from 45° to 135° */
export function holderOf(angle: number): { second: boolean; sliver: number; angle: number } {
  const line = ((((angle - Math.PI / 4) % Math.PI) + Math.PI) % Math.PI) + Math.PI / 4;
  const second = line > (3 * Math.PI) / 4;
  const own = second ? line - Math.PI / 2 : line;
  return { second, sliver: sliverFor(own), angle: own };
}

const lows = new Float64Array(2 * SLIVERS);
const highs = new Float64Array(2 * SLIVERS);
const pairOrder = new Uint16Array(2 * SLIVERS);

/** How much of the level line at height `y` lies on silk */
function lengthAcross(shifts: ArrayLike<number>, y: number, rise: number, across: number): number {
  const x = y - rise;
  for (let i = 0; i < SLIVERS; i++) {
    const l = i * WIDTH + shifts[i], r = l + WIDTH;
    const there = y > 0 && y < 1;
    lows[i] = there ? l + (1 + shifts[i] - l) * y : Infinity;
    highs[i] = there ? lows[i] + WIDTH * (1 - y) : Infinity;
    // A level line across the turned sliver is an upright line at x through the sliver before its turn
    const [m, q] = [1 - i * WIDTH, 1 - (i + 1) * WIDTH];
    let [from, to] = [0, 1];
    if (m > 0) to = Math.min(to, (x - l) / m); else if (m < 0) from = Math.max(from, (x - l) / m); else if (x < l) to = -1;
    if (q > 0) from = Math.max(from, (x - r) / q); else if (q < 0) to = Math.min(to, (x - r) / q); else if (x > r) to = -1;
    lows[SLIVERS + i] = to > from ? across - to : Infinity;
    highs[SLIVERS + i] = to > from ? across - from : Infinity;
  }
  for (let a = 1; a < 2 * SLIVERS; a++) {
    const i = pairOrder[a], low = lows[i];
    let b = a - 1;
    while (b >= 0 && lows[pairOrder[b]] > low) { pairOrder[b + 1] = pairOrder[b]; b--; }
    pairOrder[b + 1] = i;
  }
  let end = -Infinity;
  let wide = 0;
  for (let a = 0; a < 2 * SLIVERS && lows[pairOrder[a]] < Infinity; a++) {
    const i = pairOrder[a];
    if (highs[i] > end) { wide += highs[i] - Math.max(end, lows[i]); end = highs[i]; }
  }
  return wide;
}

/** The area the two crossed fans cover together, each with its slivers shifted by `shifts` */
export function jointArea(shifts: ArrayLike<number>, heights = 300): number {
  let [least, most] = [Infinity, -Infinity];
  for (let i = 0; i < SLIVERS; i++) {
    least = Math.min(least, i * WIDTH + shifts[i], 1 + shifts[i]);
    most = Math.max(most, (i + 1) * WIDTH + shifts[i], 1 + shifts[i]);
  }
  const rise = PIVOT[1] - PIVOT[0], across = PIVOT[0] + PIVOT[1];
  for (let i = 0; i < 2 * SLIVERS; i++) pairOrder[i] = i;
  // The first fan begins and ends suddenly at heights 0 and 1, so the lines are shared out between three bands
  const bands = [Math.min(0, least + rise), 0, 1, Math.max(1, most + rise)];
  let area = 0;
  for (let band = 0; band < 3; band++) {
    const tall = bands[band + 1] - bands[band];
    const lines = Math.ceil((heights * tall) / (bands[3] - bands[0]));
    let wide = 0;
    for (let h = 0; h < lines; h++) wide += lengthAcross(shifts, bands[band] + ((h + 0.5) / lines) * tall, rise, across);
    if (lines) area += (wide * tall) / lines;
  }
  return area;
}

import type { Fn1 } from './numeric';

/**
 * A roller coaster track that is the graph of a function: x metres along the
 * ground, f(x) metres up. The track is level at a few chosen places, the
 * stands. Between two stands it is one polynomial of degree 7, which matches
 * height, slope, bend and the rate of change of the bend at both ends, so f
 * has three continuous derivatives. All of them come from the formula.
 */

export interface Stand {
  x: number;
  h: number;
}

export type LevelKind = 'top' | 'bottom' | 'shelf';

interface Level {
  x: number;
  kind: LevelKind;
}

export interface Track {
  stands: readonly Stand[];
  /** Where the graph begins and ends */
  from: number;
  to: number;
  f: Fn1;
  df: Fn1;
  ddf: Fn1;
  /** The places between the two ends where the slope is zero */
  levels: readonly Level[];
}

export const STANDS: readonly Stand[] = [
  { x: 0, h: 16 }, { x: 30, h: 35 }, { x: 52, h: 16.5 }, { x: 70, h: 28.5 },
  { x: 86, h: 21.8 }, { x: 100, h: 15.5 }, { x: 115, h: 24.5 }, { x: 128, h: 16 },
];

/** Half a turn of a cosine from one height to another has this bend at its ends, for a rise and a run of 1 */
const BEND = (Math.PI * Math.PI) / 2;
/** How fast the bend changes at a shelf, for a rise and a run of 1 */
const SHELF = 30;

/** Bend, and its rate of change, at stand i. A top or bottom bends one way; at a shelf the bend itself goes through zero. */
function bendAt(stands: readonly Stand[], i: number): { bend: number; twist: number } {
  const here = stands[i];
  const sides = [stands[i - 1], stands[i + 1]].filter(Boolean).map((s) => ({ rise: s.h - here.h, run: Math.abs(s.x - here.x) }));
  const [a, b] = sides.map((s) => s.rise / s.run ** 2);
  if (b === undefined) return { bend: BEND * a, twist: 0 };
  if (a * b > 0) {
    const mean = (2 * a * b) / (a + b);
    const least = Math.min(Math.abs(a), Math.abs(b));
    return { bend: BEND * Math.sign(a) * Math.min(Math.abs(mean), 1.4 * least), twist: 0 };
  }
  const gentle = Math.min(...sides.map((s) => Math.abs(s.rise) / s.run ** 3));
  return { bend: 0, twist: SHELF * gentle * Math.sign(sides[1].rise - sides[0].rise) };
}

/** Coefficients, lowest first, of the degree 7 polynomial on [0, 1] with these heights and bends, level at both ends */
function piece(p: Stand, q: Stand, left: { bend: number; twist: number }, right: { bend: number; twist: number }): number[] {
  const w = q.x - p.x;
  const c2 = (left.bend * w * w) / 2;
  const c3 = (left.twist * w ** 3) / 6;
  const P = q.h - p.h - c2 - c3;
  const V = -2 * c2 - 3 * c3;
  const A = right.bend * w * w - 2 * c2 - 6 * c3;
  const J = right.twist * w ** 3 - 6 * c3;
  return [
    p.h, 0, c2, c3,
    35 * P - 15 * V + 2.5 * A - J / 6,
    -84 * P + 39 * V - 7 * A + J / 2,
    70 * P - 34 * V + 6.5 * A - J / 2,
    -20 * P + 10 * V - 2 * A + J / 6,
  ];
}

export function makeTrack(stands: readonly Stand[]): Track {
  const bends = stands.map((_, i) => bendAt(stands, i));
  const pieces = stands.slice(1).map((q, i) => piece(stands[i], q, bends[i], bends[i + 1]));
  const from = stands[0].x;
  const to = stands[stands.length - 1].x;
  /** The `order`-th derivative at x, by Horner’s rule */
  const at = (x: number, order: 0 | 1 | 2) => {
    const c = Math.max(from, Math.min(to, x));
    let i = 0;
    while (i < pieces.length - 1 && c > stands[i + 1].x) i++;
    const w = stands[i + 1].x - stands[i].x;
    const t = (c - stands[i].x) / w;
    let v = 0;
    for (let k = 7; k >= order; k--) v = v * t + pieces[i][k] * (order === 0 ? 1 : order === 1 ? k : k * (k - 1));
    return v / w ** order;
  };
  const levels = stands.slice(1, -1).map((s, i): Level => {
    const [before, after] = [stands[i].h - s.h, stands[i + 2].h - s.h];
    return { x: s.x, kind: before * after < 0 ? 'shelf' : before < 0 ? 'top' : 'bottom' };
  });
  return { stands, from, to, f: (x) => at(x, 0), df: (x) => at(x, 1), ddf: (x) => at(x, 2), levels };
}

const LOWEST = 15;
const HIGHEST = 36;
/** The track is kept less steep than this */
export const STEEPEST = 1.6;
/** Two neighbouring stands differ by at least this much, so that the track is never level for a whole stretch */
const STEP = 0.9;

/** Whether stand i may have this height: not nearly level with a neighbour, and nowhere too steep */
function allowed(stands: readonly Stand[], i: number): boolean {
  if ([i - 1, i + 1].some((k) => Math.abs(stands[k].h - stands[i].h) < STEP - 1e-9)) return false;
  const { df, from, to } = makeTrack(stands);
  for (let k = 0; k <= 256; k++) if (Math.abs(df(from + ((to - from) * k) / 256)) > STEEPEST - 0.02) return false;
  return true;
}

/** The same track with stand i pulled to height h, or as near to it as it may go */
export function reshape(stands: readonly Stand[], i: number, h: number): readonly Stand[] {
  const now = stands[i].h;
  const wanted = Math.max(LOWEST, Math.min(HIGHEST, h));
  const steps = Math.ceil(Math.abs(wanted - now) / 0.1);
  for (let k = 0; k < steps; k++) {
    const next = stands.map((s, j) => (j === i ? { x: s.x, h: wanted + ((now - wanted) * k) / steps } : s));
    if (allowed(next, i)) return next;
  }
  return stands;
}

/** The slope of the straight line through the track at x and at x + gap */
export const twoPointSlope = (track: Track, x: number, gap: number) => (track.f(x + gap) - track.f(x)) / gap;

const GRAVITY = 9.81;
/** Metres a second: on the chain that pulls the car up the first hill, and the least it ever does */
const CHAIN = 4;
const LEAST = 3.5;

/** Metres a second along the track, without friction: speed² = 2g × drop from the first top, where the chain lets go */
export function speedAt(track: Track, x: number): number {
  const first = track.stands[1];
  if (x < first.x) return CHAIN;
  return Math.sqrt(Math.max(LEAST ** 2, LEAST ** 2 + 2 * GRAVITY * (first.h - track.f(x))));
}

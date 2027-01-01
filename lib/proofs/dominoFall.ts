/**
 * How a long line of dominoes falls.
 *
 * Each domino is a rigid slab that turns about its lower front edge and does not slide on the floor. Gravity
 * pulls it; the upper front edge of a falling domino strikes the back of the next, and from then on may only
 * push. Blows are perfectly inelastic and nothing rubs. This is the frictionless model of J. M. J. van Leeuwen,
 * “The domino effect”, Am. J. Phys. 78 (2010) 721, arXiv:physics/0401018, whose Table 1 the test compares with.
 * In that paper friction of 0.2 to 0.3 between dominoes makes the wave up to about 45 per cent slower at wide gaps.
 *
 * For one arm of an L, all dominoes of a row turn together, so one line of slabs stands for the whole arm. The
 * corner piece turns by its own weight and its own inertia. It can not fall behind the arm dominoes that push
 * its wings, nor get ahead of the ones its wings lean on. What it gives back to those few dominoes is left out.
 */
import { boxOf, CORNER, depth, TILE, type Layout } from './dominoes';

const FLAT = Math.PI / 2;

interface Shape { tall: number; thick: number; pitch: number }

/** Does a domino standing `pitch` behind another touch it while it falls? */
export const reaches = ({ tall, thick, pitch }: Shape) => pitch - thick < tall;

/**
 * The most a domino can have turned when the next one leans by `next`, with its upper front edge on the back
 * of that one, and how fast that limit moves as the next one turns. Null once the edge has slipped free.
 */
function limit(next: number, { tall, thick, pitch }: Shape): { angle: number; slope: number } | null {
  const across = (pitch * Math.cos(next) - thick) / tall;
  if (across >= 1) return null;
  const lean = Math.asin(across);
  const slope = 1 - (pitch * Math.sin(next)) / (tall * Math.cos(lean));
  return slope > 0 ? { angle: next + lean, slope } : null;
}

export interface Fall {
  /** Seconds between samples */
  dt: number;
  /** For each domino, its angle at every sample. The first one is pushed at sample 0. */
  angles: Float32Array[];
  /** When each domino begins to move, in seconds; Infinity if it never does */
  starts: number[];
  /** Kinetic and potential energy of the whole line at every sample, per unit of mass */
  energy: Float64Array;
}

/** Let a line of dominoes fall. `gravity` is in lengths per second squared, `push` in radians per second. */
export function lineFall(shape: Shape, count: number, seconds: number, gravity: number, push: number, dt = 1 / 4000): Fall {
  const { tall, thick } = shape;
  const inertia = (tall * tall + thick * thick) / 3;
  const pull = (a: number) => (gravity * (tall * Math.sin(a) - thick * Math.cos(a))) / 2 / inertia;
  const angle = new Float64Array(count);
  const speed = new Float64Array(count);
  const samples = Math.ceil(seconds / dt);
  const angles = Array.from({ length: count }, () => new Float32Array(samples));
  const starts = new Array<number>(count).fill(Infinity);
  const energy = new Float64Array(samples);
  speed[0] = push;
  starts[0] = 0;
  let front = 1; // dominoes that have begun to move
  for (let k = 0; k < samples; k++) {
    for (let i = 0; i < count; i++) {
      angles[i][k] = angle[i];
      energy[k] += (inertia * speed[i] ** 2) / 2 + (gravity * (tall * Math.cos(angle[i]) + thick * Math.sin(angle[i]))) / 2;
    }
    for (let i = 0; i < front; i++) if (angle[i] < FLAT) speed[i] += pull(angle[i]) * dt;
    // Blows and pushes: an exchange of spin through each touching pair, until no pair closes any further
    for (let round = 0; round < 12; round++) {
      let calm = true;
      for (let i = Math.min(front, count - 1) - 1; i >= 0; i--) {
        const most = limit(angle[i + 1], shape);
        if (!most || angle[i] < most.angle - 1e-9) continue;
        const closing = speed[i] - most.slope * speed[i + 1];
        if (closing <= 1e-9) continue;
        const blow = closing / (1 + most.slope ** 2);
        speed[i] -= blow;
        speed[i + 1] += blow * most.slope;
        calm = false;
        if (i + 1 === front) { starts[front] = k * dt; front++; }
      }
      if (calm) break;
    }
    for (let i = front - 1; i >= 0; i--) {
      angle[i] = Math.max(0, angle[i] + speed[i] * dt);
      const most = i + 1 < count ? limit(angle[i + 1], shape) : null;
      if (most) angle[i] = Math.min(angle[i], most.angle);
      if (angle[i] >= FLAT) { angle[i] = FLAT; speed[i] = 0; }
    }
  }
  return { dt, angles, starts, energy };
}

/** One place is five centimetres */
export const PLACE = 0.05;
const GRAVITY = 9.81 / PLACE;
const PUSH = 4;
/** After this many rows the wave has settled and every row moves like the last */
const ROWS = 18;
const LENGTH = 0.7;
/** Samples a second that are kept */
const KEPT = 800;

export interface Film {
  /** Does each row bring down the next? */
  reaches: boolean;
  /** Seconds from one row to the next once the wave has settled */
  beat: number;
  /** When row m after the pushed one begins to move */
  start(m: number): number;
  /** Angles of the arm dominoes and of the corner piece of row m, `time` seconds after the push. `last`: no row follows it. */
  arm(m: number, time: number, last: boolean): number;
  corner(m: number, time: number, last: boolean): number;
}

/** Everything about a fall that the picture needs, for rows that are `pitch` apart */
export function filmOf(layout: Layout, pitch: number): Film {
  const shape = { tall: TILE.tall, thick: TILE.thick, pitch };
  // The wing of a corner piece has to reach the last domino of the next arm
  const wing = CORNER.foot + CORNER.side;
  const goes = reaches(shape) && (layout === 'triangle' || wing > pitch + TILE.foot - TILE.thick);
  const all = goes ? ROWS + 1 : 1;
  const fall = lineFall(shape, all, goes ? 2.2 : LENGTH, GRAVITY, PUSH);
  const stride = Math.round(1 / KEPT / fall.dt);
  const length = Math.ceil(LENGTH * KEPT);
  const settled = all - 7; // the last rows of a short line have less to push
  const beat = goes ? (fall.starts[settled] - fall.starts[settled - 6]) / 6 : 0;
  const own = (row: number) => Float32Array.from({ length }, (_, k) => {
    const at = Math.round(fall.starts[row] / fall.dt) + k * stride;
    return fall.angles[row][Math.min(at, fall.angles[row].length - 1)];
  });
  const arms = fall.angles.map((_, row) => own(row));
  const kept = goes ? settled : 0;
  const starts = fall.starts;
  const startOf = (m: number) => (m <= kept ? starts[m] : starts[kept] + (m - kept) * beat);
  const look = (rows: Float32Array[], m: number, time: number, last: boolean): number => {
    const t = (time - startOf(m)) * KEPT;
    if (!(t > 0)) return 0;
    const row = rows[last ? rows.length - 1 : Math.min(m, kept)];
    const i = Math.min(Math.floor(t), length - 2);
    return row[i] + (row[i + 1] - row[i]) * Math.min(1, t - i);
  };
  const arm = (m: number, time: number, last: boolean) => look(arms, m, time, last);

  const corners: Float32Array[] = [];
  if (layout === 'odds') {
    const clear = (a: number, b: number, rowA: 1 | 2) => depth(boxOf('odds', { row: rowA, at: rowA - 1, arm: 'u' }, a, pitch), boxOf('odds', { row: 1, at: 1, arm: 'corner' }, b, pitch)) <= 1e-4;
    const search = (ok: (b: number) => boolean, from: number, to: number) => {
      // From an angle where the two are apart towards one where they may not be
      let b = from;
      const step = (to - from) / 60;
      for (let i = 0; i < 60; i++) { if (!ok(b + step)) break; b += step; }
      return b;
    };
    const coarse = (f: (a: number) => number) => {
      const values = Float64Array.from({ length: 61 }, (_, i) => f((i / 60) * FLAT));
      return (a: number) => { const x = Math.min(59.999, Math.max(0, (a / FLAT) * 60)); const i = Math.floor(x); return values[i] + (values[i + 1] - values[i]) * (x - i); };
    };
    const least = coarse((a) => search((b) => clear(a, b, 1), FLAT, 0));
    const most = goes ? coarse((a) => search((b) => clear(a, b, 2), 0, FLAT)) : () => FLAT;
    const high = CORNER.side * Math.SQRT1_2 - CORNER.cut;
    const inertia = (CORNER.side ** 2 + CORNER.thick ** 2) / 12 + high ** 2 + CORNER.thick ** 2 / 4;
    for (let m = 0; m < arms.length; m++) {
      const final = m === arms.length - 1;
      const row = new Float32Array(length);
      let angle = 0, speed = m ? 0 : PUSH;
      const small = 4, h = 1 / KEPT / small;
      for (let k = 0; k < length; k++) {
        row[k] = angle;
        for (let j = 0; j < small; j++) {
          const time = startOf(m) + (k + (j + 1) / small) / KEPT;
          speed += (GRAVITY * (high * Math.sin(angle) - (CORNER.thick / 2) * Math.cos(angle)) / inertia) * h;
          const before = angle;
          const floor = m ? least(look(arms, m, time, final)) : 0;
          const roof = final ? FLAT : most(arm(m + 1, time, m + 1 === arms.length - 1));
          angle = Math.min(Math.max(angle + speed * h, floor, before), Math.max(roof, before), FLAT);
          speed = Math.max(0, Math.min(Math.max(speed, angle > before ? speed : 0), (angle - before) / h));
        }
      }
      corners.push(row);
    }
  }
  return { reaches: goes, beat, start: startOf, arm, corner: (m, time, last) => look(corners, m, time, last) };
}

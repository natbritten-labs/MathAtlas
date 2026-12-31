import * as THREE from 'three';
import { RATIO } from '@/lib/set-theory/gates';

/**
 * The path climbs a mountain whose summit is the origin. `w` counts rows along it: whole numbers are the great gates,
 * and it grows without end towards the summit. One row further on, everything is the same but turned by TURN and
 * nine tenths the size. That is why the walk, and coming closer to the summit, can go on for ever: after every row
 * the eye is put back by one, and only the numbers on the gates change.
 */
export const LOG = Math.log(RATIO);
/** Metres from the foot of the path to the axis of the mountain, across, before the spurs are added */
export const FOOT = 70;
/** How steep the mountain is, and how far round it a row goes */
export const SLOPE = 1.2;
export const TURN = 1.36;
/** Rows between one winding and the next above it */
export const WINDING = (2 * Math.PI) / TURN;

/** Waves round the mountain that are the same after every row: how many, how far they twist, how large, and where they start */
type Wave = [count: number, twist: number, large: number, start: number];
const phase = ([m, j, , start]: Wave, round: number, u: number) => m * round + (2 * Math.PI * j - m * TURN) * u + start;

/** Broad spurs and hollows, which the path follows in and out. These counts give waves that run almost straight down. */
const SPURS: Wave[] = [[5, 1, 0.052, 3.5], [9, 2, 0.011, 1.0]];
const spurs = (round: number, u: number) => SPURS.reduce((sum, s) => sum + s[2] * Math.sin(phase(s, round, u)), 0);
/** Sharper crests and gullies on the slopes between the windings */
const CRESTS: Wave[] = [[5, 1, 0.13, 2.6], [9, 2, 0.11, 0.4], [14, 3, 0.06, 2.0], [23, 5, 0.03, 4.4], [13, 4, 0.018, 1.0]];
const crests = (round: number, u: number) => CRESTS.reduce((sum, s) => sum + s[2] * (0.62 - Math.abs(Math.sin(phase(s, round, u) / 2))), 0);
/** Where the wood stands thick (above 0) and where it opens */
const STANDS: Wave[] = [[3, 1, 0.5, 0.6], [7, 1, 0.5, 2.9], [11, 3, 0.45, 5.1], [17, 3, 0.35, 1.7]];
export const standAt = (w: number, across: number) => {
  const [round, u] = [roundBeside(w, across), w + Math.log(1 + across / FOOT) / LOG];
  return STANDS.reduce((sum, s) => sum + s[2] * Math.sin(phase(s, round, u)), 0);
};

/**
 * How far round the mountain the path has come. Its speed is chosen so that equal shares of the path left are equal
 * lengths: the gaps between the gates are then true lengths along the curve, in and out round every spur.
 */
const PIECES = 480;
const { table, pull } = (() => {
  const speed = (round: number, w: number, k: number) => {
    const e = 1e-4;
    const f = 1 + spurs(round, w);
    const [fr, fu] = [(spurs(round + e, w) - spurs(round - e, w)) / (2 * e), (spurs(round, w + e) - spurs(round, w - e)) / (2 * e)];
    const g = LOG * f + fu;
    const [a, b, c] = [f * f + fr * fr, 2 * g * fr, g * g + SLOPE * SLOPE * LOG * LOG - k * k];
    return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
  };
  const go = (k: number) => {
    const h = 1 / PIECES;
    const out = [0];
    for (let i = 0; i < PIECES; i++) {
      const [r, w] = [out[i], i * h];
      const a = speed(r, w, k);
      const b = speed(r + (a * h) / 2, w + h / 2, k);
      const c = speed(r + (b * h) / 2, w + h / 2, k);
      out.push(r + (h / 6) * (a + 2 * b + 2 * c + speed(r + c * h, w + h, k)));
    }
    return out;
  };
  let [low, high] = [TURN * 0.8, TURN * 2];
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (go(mid)[PIECES] < TURN) low = mid; else high = mid;
  }
  return { table: go(high), pull: high };
})();
const roundAt = (w: number) => {
  const row = Math.floor(w);
  const at = (w - row) * PIECES;
  const i = Math.min(PIECES - 1, Math.floor(at));
  return row * TURN + table[i] + (table[i + 1] - table[i]) * (at - i);
};

/** Half way to the next winding above, and to the one below, in metres across */
export const INNER = FOOT * (Math.exp((LOG * WINDING) / 2) - 1);
export const OUTER = FOOT * (Math.exp((-LOG * WINDING) / 2) - 1);
/** Away from the path the angle becomes an even one, so that each winding meets the next along the same line */
const roundBeside = (w: number, across: number) => {
  const round = roundAt(w);
  return round + (TURN * w - round) * THREE.MathUtils.smoothstep(across / (across < 0 ? INNER : OUTER), 0.4, 1);
};

/** The whole path, in metres, and its first row */
export const LONG = (FOOT * pull) / -LOG;
export const ROW = LONG * (1 - RATIO);

export const scaleAt = (w: number) => Math.exp(LOG * w);
/** The place on the path after this many metres from gate 0 */
export const rowsAfter = (metres: number) => Math.log(1 - metres / LONG) / LOG;

export const HALF_PATH = 1.12;
/** Steps in a row of the path */
export const STEPS = 44;

const blend = THREE.MathUtils.smoothstep;
const around = (round: number, r: number, y: number) => new THREE.Vector3(r * Math.cos(round), y, -r * Math.sin(round));
export const onPath = (w: number) => around(roundAt(w), FOOT * scaleAt(w) * (1 + spurs(roundAt(w), w)), -SLOPE * FOOT * scaleAt(w));

/** The way forward along the path, and outward from the mountain */
export function frameAt(w: number) {
  const ahead = onPath(w + 4e-3).sub(onPath(w - 4e-3)).setY(0).normalize();
  return { ahead, out: new THREE.Vector3(-ahead.z, 0, ahead.x) };
}

/** The ground beside the path: `across` is metres outward from its middle, in the size of things there. `rise` is the step it is on. */
export function groundAt(w: number, across: number, rise = w): THREE.Vector3 {
  const size = scaleAt(w);
  const off = Math.abs(across);
  const round = roundBeside(w, across);
  const r = (FOOT + across) * size;
  const u = w + Math.log(1 + across / FOOT) / LOG;
  // Square to the path beside it, and straight down the mountain further off
  const p = onPath(w).addScaledVector(frameAt(w).out, across * size);
  p.lerp(around(round, r * (1 + spurs(round, u)), 0), blend(off, 3, 9));
  const wild = blend(off, 1.7, across < 0 ? 5 : 7);
  const level = -SLOPE * FOOT * scaleAt(rise) - 0.05 * size * blend(off, 1.0, 1.5);
  p.y = level * (1 - wild) + (-SLOPE * r + crests(round, u) * r * blend(off, 3, 12)) * wild;
  return p;
}

/** The same things for the shaders. `left` is how many metres of its row are still ahead, in the size of things in that row. */
export const PATH_GLSL = /* glsl */ `
  const float LOG = ${LOG.toFixed(8)};
  const float RATIO = ${RATIO.toFixed(8)};
  const float ROW = ${ROW.toFixed(5)};
  const float FOOT = ${FOOT.toFixed(5)};
  const float SLOPE = ${SLOPE.toFixed(5)};
  const float STEPS = ${STEPS.toFixed(1)};
  float leftOf(float w) { return ROW * (exp(LOG * fract(w)) - RATIO) / (1.0 - RATIO); }
`;

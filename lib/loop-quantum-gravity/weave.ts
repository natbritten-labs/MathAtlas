/**
 * A weave: linked rings that fill space, so evenly that the threads crossing a
 * large surface measure its area.
 *
 * Ashtekar, Rovelli and Smolin introduced such states in 1992 ("Weaving a
 * classical metric with quantum threads", Physical Review Letters 69, 237).
 * They scattered rings at random. This weave is a regular one, a chain mail in
 * three dimensions: four rings in a cube, facing along its four long diagonals,
 * and the cube repeated for ever. Every ring is linked with six others. Lengths
 * are in edges of the cube.
 *
 * Every thread carries the simplest label, j = 1/2, so each crossing is worth
 * the area gap of `spectra.ts`. That also fixes how large the cube is. (The
 * factor for area printed in the 1992 paper follows older conventions.)
 */

import { areaGap, areaInSquareMetres } from './spectra';
import { add, cross, dot, norm, normalize, scale, sub, vec, type Vec3 } from './geometry';

export interface Ring {
  centre: Vec3;
  normal: Vec3;
}

/** Radius of every ring, about the one that keeps the threads furthest apart */
export const RING_RADIUS = 0.515;

/** The four screws that copy the first ring, at (1/8, 1/8, 1/8) and facing (1, 1, 1): signs, then shifts */
const SCREWS: [Vec3, Vec3][] = [
  [vec(1, 1, 1), vec(0, 0, 0)],
  [vec(-1, -1, 1), vec(0.5, 0, 0.5)],
  [vec(-1, 1, -1), vec(0, 0.5, 0.5)],
  [vec(1, -1, -1), vec(0.5, 0.5, 0)],
];

const wrap = (x: number) => x - Math.floor(x);

/** The rings whose centres lie in one cube. All others are these, moved by whole cubes. */
export const RINGS: Ring[] = SCREWS.map(([sign, shift]) => ({
  centre: vec(wrap(sign.x / 8 + shift.x), wrap(sign.y / 8 + shift.y), wrap(sign.z / 8 + shift.z)),
  normal: normalize(sign),
}));

/** Two directions at right angles in the plane of a ring */
export function ringFrame(normal: Vec3): [Vec3, Vec3] {
  const u = normalize(cross(normal, Math.abs(normal.x) < 0.8 ? vec(1, 0, 0) : vec(0, 1, 0)));
  return [u, cross(normal, u)];
}

/** How far a point is from a ring's thread */
export function distanceToRing(p: Vec3, ring: Ring): number {
  const d = sub(p, ring.centre);
  const h = dot(d, ring.normal);
  return Math.hypot(h, Math.sqrt(Math.max(0, dot(d, d) - h * h)) - RING_RADIUS);
}

/**
 * Linking number of two rings: how often the first passes through the disc of
 * the second, counted with the direction in which it passes.
 */
export function linkingNumber(a: Ring, b: Ring): number {
  const along = cross(a.normal, b.normal);
  const s = norm(along);
  if (s < 1e-9) return 0;
  // Ring a meets the plane of ring b where a line crosses it
  const u = scale(along, 1 / s);
  const v = cross(u, a.normal);
  const y = dot(sub(b.centre, a.centre), b.normal) / dot(v, b.normal);
  if (Math.abs(y) >= RING_RADIUS) return 0;
  const x = Math.sqrt(RING_RADIUS ** 2 - y * y);
  return [1, -1].reduce((sum, way) => {
    const p = add(a.centre, add(scale(u, way * x), scale(v, y)));
    return norm(sub(p, b.centre)) < RING_RADIUS ? sum + way : sum;
  }, 0);
}

/** Threads crossing a unit of area, for a large flat surface with this normal, if the rings are not bent */
export function crossingDensity(normal: Vec3): number {
  const n = normalize(normal);
  // A ring reaches r sin θ to either side of its centre, and crosses twice
  return RINGS.reduce((sum, ring) => sum + 4 * RING_RADIUS * Math.sqrt(Math.max(0, 1 - dot(ring.normal, n) ** 2)), 0);
}

/** The same, averaged over all directions */
export const MEAN_DENSITY = RINGS.length * Math.PI * RING_RADIUS;

/** Edge of the cube in metres, if the crossings are to add up to ordinary area */
export const CELL_METRES = Math.sqrt(areaInSquareMetres(MEAN_DENSITY * areaGap()));

/** Crossings of the simplest thread that make up this many square metres */
export const crossingsIn = (squareMetres: number) => squareMetres / areaInSquareMetres(areaGap());

// ---- the shape it is shown in

/** One size of fold. Folds of the smooth cloth and of the weave are the same. */
export interface Fold {
  /** 2π over the distance between two crests */
  wave: number;
  height: number;
  /** Which way it runs, and where it is just now */
  turn: number;
  phase: number;
}

/** Someone pulls the weave, or has let go of it */
export interface Pull {
  at: Vec3;
  by: Vec3;
  /** How much of the pull is still there: 1 while held, then swinging about 0 */
  hold: number;
  /** A ripple running outwards: its height, and how far it has come */
  ripple: number;
  gone: number;
}

export interface Shape {
  folds: Fold[];
  /** Phase of a slow sideways sway */
  sway: number;
  pulls: Pull[];
}

/** How wide a pull is, and how deep the sway; the shader uses the same */
export const PULL_WIDTH = 0.85;
export const RIPPLE = { width: 0.6, wave: 4.2 };
export const SWAY = { height: 0.16, y: 0.5, z: 0.35 };

/** Height of the folded cloth over the point (x, z) */
export function foldHeight(folds: Fold[], x: number, z: number): number {
  let sum = 0;
  for (const f of folds) {
    const [c, s] = [Math.cos(f.turn) * f.wave, Math.sin(f.turn) * f.wave];
    const [a, b] = [c * x + s * z, c * z - s * x];
    sum += f.height * (Math.sin(a + 0.9 * Math.sin(0.34 * b + f.turn) + f.phase) + 0.3 * Math.sin(0.3 * b - 1.6 * a + 1.7 - 0.7 * f.phase));
  }
  return sum;
}

function pulledBy(pulls: Pull[], p: Vec3): Vec3 {
  let sum = vec(0, 0, 0);
  for (const { at, by, hold, ripple, gone } of pulls) {
    const r = norm(sub(p, at));
    const out = r - gone;
    const much = hold * Math.exp((-r * r) / (2 * PULL_WIDTH ** 2))
      + (ripple * Math.exp((-out * out) / (2 * RIPPLE.width ** 2)) * Math.cos(RIPPLE.wave * out)) / (1 + r);
    sum = add(sum, scale(by, much));
  }
  return sum;
}

/** Where a point of the flat weave is shown. `restingPlace` undoes it. */
export function shownPlace(shape: Shape, flat: Vec3): Vec3 {
  const x = flat.x + SWAY.height * Math.sin(SWAY.y * flat.y + SWAY.z * flat.z + shape.sway);
  const folded = vec(x, flat.y + foldHeight(shape.folds, x, flat.z), flat.z);
  if (!shape.pulls.length) return folded;
  let p = folded;
  // The pull is given at the place where it is seen, so that has to be found step by step
  for (let i = 0; i < 40; i++) {
    const next = add(folded, pulledBy(shape.pulls, p));
    const change = norm(sub(next, p));
    p = next;
    if (change < 1e-6) break;
  }
  return p;
}

/** The point of the flat weave that is shown here. The shader does the same. */
export function restingPlace(shape: Shape, seen: Vec3): Vec3 {
  const p = sub(seen, pulledBy(shape.pulls, seen));
  const y = p.y - foldHeight(shape.folds, p.x, p.z);
  return vec(p.x - SWAY.height * Math.sin(SWAY.y * y + SWAY.z * p.z + shape.sway), y, p.z);
}

// ---- a sheet of light through it

/** A flat square: its middle, its unit normal, and two unit vectors along its edges */
export interface Sheet {
  centre: Vec3;
  normal: Vec3;
  u: Vec3;
  v: Vec3;
  half: number;
}

export interface Crossing {
  /** Names the ring and which of its crossings this is, so that it can be followed */
  key: string;
  /** The middle of its ring in the resting weave */
  ring: Vec3;
  at: Vec3;
}

const SAMPLES = 24;
const TURNS = Array.from({ length: SAMPLES }, (_, i) => (2 * Math.PI * i) / SAMPLES);
const FRAMES = RINGS.map((ring) => ringFrame(ring.normal));

/** Every place where a thread of the weave, bent as shown, passes through the sheet. A thread that only touches it does not count. */
export function sheetCrossings(shape: Shape, sheet: Sheet): Crossing[] {
  const found: Crossing[] = [];
  const height = (p: Vec3) => dot(sub(p, sheet.centre), sheet.normal);
  // The part of the flat weave that can reach the sheet
  const low = vec(Infinity, Infinity, Infinity);
  const high = vec(-Infinity, -Infinity, -Infinity);
  for (const a of [-1, -0.5, 0, 0.5, 1]) {
    for (const b of [-1, -0.5, 0, 0.5, 1]) {
      const p = restingPlace(shape, add(sheet.centre, add(scale(sheet.u, a * sheet.half), scale(sheet.v, b * sheet.half))));
      for (const k of ['x', 'y', 'z'] as const) {
        low[k] = Math.min(low[k], p[k]);
        high[k] = Math.max(high[k], p[k]);
      }
    }
  }
  const bent = shape.pulls.length > 0;
  const room = RING_RADIUS + (bent ? 0.5 : 0.15);
  RINGS.forEach((ring, which) => {
    const [u, v] = FRAMES[which];
    const from = (k: 'x' | 'y' | 'z') => Math.ceil(low[k] - room - ring.centre[k]);
    const to = (k: 'x' | 'y' | 'z') => Math.floor(high[k] + room - ring.centre[k]);
    for (let i = from('x'); i <= to('x'); i++) {
      for (let j = from('y'); j <= to('y'); j++) {
        for (let k = from('z'); k <= to('z'); k++) {
          const centre = add(ring.centre, vec(i, j, k));
          const middle = shownPlace(shape, centre);
          const far = height(middle);
          if (Math.abs(far) > RING_RADIUS * (bent ? 2.6 : 1.7)) continue;
          const reach = sheet.half + RING_RADIUS * (bent ? 2.6 : 1.7);
          const inward = sub(middle, sheet.centre);
          if (Math.abs(dot(inward, sheet.u)) > reach || Math.abs(dot(inward, sheet.v)) > reach) continue;
          const place = (turn: number) => shownPlace(shape, add(centre, add(scale(u, RING_RADIUS * Math.cos(turn)), scale(v, RING_RADIUS * Math.sin(turn)))));
          const heights = TURNS.map((turn) => height(place(turn)));
          let n = 0;
          const cross2 = (t0: number, h0: number, t1: number, h1: number) => {
            // Halve and interpolate until the place is exact
            let [a, ha, b, hb] = [t0, h0, t1, h1];
            let t = a;
            for (let step = 0; step < 12; step++) {
              t = step % 3 === 2 ? (a + b) / 2 : a + ((b - a) * ha) / (ha - hb);
              const h = height(place(t));
              if (Math.abs(h) < 1e-6) break;
              if (h > 0 === ha > 0) { a = t; ha = h; } else { b = t; hb = h; }
            }
            const at = place(t);
            const d = sub(at, sheet.centre);
            if (Math.abs(dot(d, sheet.u)) <= sheet.half && Math.abs(dot(d, sheet.v)) <= sheet.half) found.push({ key: `${which},${i},${j},${k},${n}`, ring: centre, at });
            n++;
          };
          const step = TURNS[1];
          for (let s = 0; s < SAMPLES; s++) {
            const [h, next, before] = [heights[s], heights[(s + 1) % SAMPLES], heights[(s + SAMPLES - 1) % SAMPLES]];
            if (h > 0 !== next > 0) cross2(TURNS[s], h, TURNS[s] + step, next);
            else if (h > 0 === before > 0 && Math.abs(h) <= Math.abs(before) && Math.abs(h) < Math.abs(next)) {
              // It may dip through between two samples, near its turning point
              const bend = before - 2 * h + next;
              const t = TURNS[s] + (step * (before - next)) / (2 * bend || 1);
              const dip = height(place(t));
              if (dip > 0 !== h > 0) {
                const [left, right] = t < TURNS[s] ? [TURNS[s] - step, TURNS[s]] : [TURNS[s], TURNS[s] + step];
                cross2(left, t < TURNS[s] ? before : h, t, dip);
                cross2(t, dip, right, t < TURNS[s] ? h : next);
              }
            }
          }
        }
      }
    }
  });
  return found;
}

/** Which ring is nearest in each small box of the cube: its number, and which cube it belongs to, coded 0 to 26. For the shader. */
export function nearestRings(size: number): Uint8Array {
  const near: { ring: Ring; code: number; which: number }[] = [];
  RINGS.forEach((ring, which) => {
    for (let code = 0; code < 27; code++) {
      const move = vec((code % 3) - 1, (Math.floor(code / 3) % 3) - 1, Math.floor(code / 9) - 1);
      const centre = add(ring.centre, move);
      if ([centre.x, centre.y, centre.z].every((c) => c > -RING_RADIUS - 0.35 && c < 1.35 + RING_RADIUS)) near.push({ ring: { centre, normal: ring.normal }, code, which });
    }
  });
  const table = new Uint8Array(4 * size ** 3);
  for (let i = 0; i < size ** 3; i++) {
    const p = vec(((i % size) + 0.5) / size, ((Math.floor(i / size) % size) + 0.5) / size, (Math.floor(i / size ** 2) + 0.5) / size);
    let best = Infinity;
    for (const { ring, code, which } of near) {
      const d = distanceToRing(p, ring);
      if (d < best) {
        best = d;
        table[4 * i] = which;
        table[4 * i + 1] = code;
      }
    }
  }
  return table;
}

/**
 * Pieces of glass for the opening picture: shapes a hand can press, and a recording of what Ricci flow
 * with surgery makes of them.
 *
 * A piece is a rotationally symmetric metric ds² + ψ(s)² g on the 3-sphere, whose slices are round
 * 2-spheres of radius ψ (n = 2 in `ricci.ts`). It is drawn as the surface in ordinary space with the same
 * meridian, one circle standing for each 2-sphere. That is possible exactly when |ψ_s| ≤ 1. A shape here
 * starts life as such a surface, so it holds at the beginning; the flow keeps it (|ψ_s| ≤ 1 is preserved,
 * Angenent and Knopf 2004), and the caps glued in at a surgery are arcs of circles, which have it too.
 *
 * The square of the radius, q = ψ², is a smooth function of the height z along the axis with a simple zero
 * at each pole (a round sphere has q = R² − z²), so q and q′ are what is handed to the picture. From
 * dz = √(1 − ψ_s²) ds and K_tan = (1 − ψ_s²)/ψ² follow
 *
 *     dz/ds = ψ √K_tan,     q′ = dq/dz = 2 ψ_s / √K_tan,
 *
 * and neither has any trouble at a pole, where q′ is twice the radius of curvature.
 */
import { runSummary, startSurgeryRun, stepSurgeryRun, type Piece, type SurgeryRun } from './neck';
import { advance, equivalentRadius, fromProfile, predictedExtinction, profile, volume, type RicciState } from './ricci';

// ---- shapes

/** radius(x) = half · √(1 − x²) · exp(bulge(x)), at x = −1 … 1 along the axis; `half` is half the length */
export interface Shape { half: number; bulge: Float64Array }

const SAMPLES = 240;
/** Radii a hand can make, and how far along the glass a press is felt */
const THINNEST = 0.15;
const WIDEST = 1.05;
const HAND = { press: 0.2, swell: 0.32 };

const xAt = (i: number) => (2 * i) / SAMPLES - 1;

function bulgeAt({ bulge }: Shape, x: number): number {
  const u = Math.min(SAMPLES - 1e-9, Math.max(0, ((x + 1) / 2) * SAMPLES));
  const i = Math.min(SAMPLES - 1, Math.floor(u));
  // Catmull–Rom, so that the outline has no corners
  const [a, b, c, d] = [bulge[Math.max(0, i - 1)], bulge[i], bulge[i + 1], bulge[Math.min(SAMPLES, i + 2)]];
  const f = u - i;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

export const radiusAt = (shape: Shape, x: number) => shape.half * Math.sqrt(Math.max(0, 1 - x * x)) * Math.exp(bulgeAt(shape, x));

/** Round bulbs run together: the spheres overlap in circles of the given radii, and the creases are smoothed over */
export function blow(bulbs: readonly number[], necks: readonly number[]): Shape {
  const centres = [0];
  necks.forEach((w, i) => centres.push(centres[i] + Math.sqrt(bulbs[i] ** 2 - w * w) + Math.sqrt(bulbs[i + 1] ** 2 - w * w)));
  const SHARP = 40;
  const q = (z: number) => {
    const each = bulbs.map((r, i) => r * r - (z - centres[i]) ** 2);
    const top = Math.max(...each);
    return top + Math.log(each.reduce((sum, v) => sum + Math.exp(SHARP * (v - top)), 0)) / SHARP;
  };
  const pole = (inside: number, outside: number) => {
    let [a, b] = [inside, outside];
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (q(m) > 0) a = m; else b = m; }
    return a;
  };
  const last = centres[centres.length - 1];
  const from = pole(0, -2 * bulbs[0]);
  const to = pole(last, last + 2 * bulbs[bulbs.length - 1]);
  const half = (to - from) / 2;
  const bulge = Float64Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const x = Math.min(1 - 1e-5, Math.max(-1 + 1e-5, xAt(i)));
    return 0.5 * Math.log(Math.max(1e-12, q(from + (x + 1) * half)) / (half * half * (1 - x * x)));
  });
  return { half, bulge };
}

/** What the flow makes of a shape in a short time, as a shape again: creases go first */
export function settle(shape: Shape, time: number): Shape {
  const state = metricOf(shape);
  if (!state || advance(state, { untilTime: time, maxSteps: 40_000, neckRatio: 0.01 }) !== 'running') return shape;
  const drawn = outline(state);
  if (!drawn) return shape;
  const half = drawn.length / 2;
  const bulge = Float64Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const x = Math.min(0.996, Math.max(-0.996, xAt(i)));
    const u = ((x + 1) / 2) * POINTS;
    const k = Math.min(POINTS - 1, Math.floor(u));
    const share = (j: number) => { const y = (2 * j) / POINTS - 1; return y * y < 1 ? drawn.data[3 * j] / (1 - y * y) : null; };
    const [a, b] = [share(k) ?? share(k + 1)!, share(k + 1) ?? share(k)!];
    return 0.5 * Math.log((a + (u - k) * (b - a)) / (half * half));
  });
  return { half, bulge };
}

/** Press in (amount < 0) or swell (amount > 0) round the axis at x. Returns what the glass allowed, as a share of its radius there. */
export function press(shape: Shape, x: number, amount: number): number {
  const at = Math.min(0.92, Math.max(-0.92, x));
  const now = radiusAt(shape, at);
  const asked = now * Math.exp(Math.min(0.5, Math.max(-0.5, amount)));
  const change = Math.log(Math.min(Math.max(asked, Math.min(now, THINNEST)), Math.max(now, WIDEST)) / now);
  if (Math.abs(change) < 1e-9) return 0;
  const wide = (change < 0 ? HAND.press : HAND.swell) / shape.half;
  const next = shape.bulge.map((b, i) => b + change * Math.exp(-0.5 * ((xAt(i) - at) / wide) ** 2));
  const tried = { half: shape.half, bulge: next };
  for (let i = 1; i < SAMPLES; i++) {
    const r = radiusAt(tried, xAt(i));
    if (r > 1.2 * WIDEST) return 0;
  }
  shape.bulge.set(next);
  return change;
}

/** The metric on the 3-sphere that a shape is a picture of */
export function metricOf(shape: Shape, edges = 72): RicciState | null {
  const s = [0];
  const r = [0];
  const FINE = 1600;
  let [x0, r0] = [-1, 0];
  for (let j = 1; j <= FINE; j++) {
    const x = -Math.cos((Math.PI * j) / FINE);
    const here = j === FINE ? 0 : radiusAt(shape, x);
    s.push(s[j - 1] + Math.hypot((x - x0) * shape.half, here - r0));
    r.push(here);
    [x0, r0] = [x, here];
  }
  return fromProfile(2, s, r, edges);
}

// ---- outlines

/** Points along the axis at which a picture knows the outline */
export const POINTS = 256;

export interface Outline {
  /** Distance between the poles, measured along the axis of the picture */
  length: number;
  /** For each point, evenly spaced from pole to pole: q, dq/dz, and the largest sectional curvature as a multiple of a round sphere’s of the same volume */
  data: Float32Array;
  /** Radius of the round 3-sphere of the same volume */
  size: number;
}

export function outline(state: RicciState): Outline | null {
  const p = profile(state);
  const last = p.s.length - 1;
  const size = equivalentRadius(state.n, volume(state));
  if (size === null) return null;
  const root = p.kTan.map((k) => Math.sqrt(Math.max(k, 1e-6)));
  const rise = p.psi.map((r, i) => r * root[i]);
  const z = new Float64Array(last + 1);
  for (let i = 0; i < last; i++) z[i + 1] = z[i] + ((rise[i] + rise[i + 1]) / 2) * (p.s[i + 1] - p.s[i]);
  const slope = p.psiS.map((v, i) => (2 * v) / root[i]);
  // Where the glass turns almost square to its axis q is too steep for a cubic between two points, which
  // would swing past them. Fritsch and Carlson's limit, three times the rise on either side, prevents that.
  const limit = (d: Float64Array | Float32Array, stride: number, at: number, count: number, rise: (i: number) => number) => {
    for (let i = 0; i <= count; i++) {
      const before = i > 0 ? rise(i - 1) : rise(0);
      const after = i < count ? rise(i) : rise(count - 1);
      const most = 3 * (before * after <= 0 && i > 0 && i < count ? Math.max(Math.abs(before), Math.abs(after)) : Math.min(Math.abs(before), Math.abs(after)));
      d[i * stride + at] = Math.min(most, Math.max(-most, d[i * stride + at]));
    }
  };
  limit(slope, 1, 0, last, (i) => (p.psi[i + 1] ** 2 - p.psi[i] ** 2) / (z[i + 1] - z[i]));
  const length = z[last];
  const data = new Float32Array(3 * (POINTS + 1));
  let k = 0;
  for (let j = 0; j <= POINTS; j++) {
    const at = (length * j) / POINTS;
    while (k < last - 1 && z[k + 1] < at) k++;
    const h = z[k + 1] - z[k];
    const u = Math.min(1, Math.max(0, (at - z[k]) / h));
    const [a, b] = [p.psi[k] ** 2, p.psi[k + 1] ** 2];
    // The cubic with these values and slopes. A parabola, which is a round sphere, comes out exactly.
    const cubic = a + u * u * (3 - 2 * u) * (b - a) + u * (1 - u) * h * ((1 - u) * slope[k] - u * slope[k + 1]);
    data[3 * j] = j === 0 || j === POINTS ? 0 : Math.max(cubic, 1e-7);
    data[3 * j + 1] = slope[k] + u * (slope[k + 1] - slope[k]);
    const [here, next] = [Math.max(p.kTan[k], p.kRad[k]), Math.max(p.kTan[k + 1], p.kRad[k + 1])];
    data[3 * j + 2] = (here + u * (next - here)) * size * size;
  }
  limit(data, 3, 1, POINTS, (i) => ((data[3 * i + 3] - data[3 * i]) * POINTS) / length);
  return { length, data, size };
}

// ---- the flow, recorded

/** Cut a neck when it is this thin, where the widest a hand can make is about 1 */
export const CUT = 0.05;

export interface Track {
  piece: Piece;
  /** Flow times, and the outline at each */
  times: number[];
  outlines: Outline[];
  /** Smallest over largest sectional curvature: 1 when perfectly round, 0 while any is negative */
  roundness: number[];
}

export interface Firing {
  run: SurgeryRun;
  tracks: Track[];
  /** Flow times of the cuts, in order */
  cuts: number[];
  /** Radius of the thinnest neck, or of nothing once there is none, against time */
  necks: { t: number; radius: number }[];
  done: boolean;
  /** True when every piece vanished, and vanished round */
  round: boolean;
  /** When the last piece has shrunk away */
  end: number;
}

export function light(shape: Shape): Firing | null {
  const state = metricOf(shape);
  const run = state && startSurgeryRun(state, CUT, 0.01);
  if (!run) return null;
  const firing: Firing = { run, tracks: [], cuts: [], necks: [], done: false, round: false, end: 0 };
  record(firing);
  return firing;
}

/** Thinnest place between two wider ones, over the living pieces */
function thinnest(run: SurgeryRun): number {
  let least = Infinity;
  for (const p of run.pieces) {
    if (p.status !== 'alive') continue;
    const { psi } = p.state;
    for (let i = 2; i < psi.length - 2; i++) if (psi[i] <= psi[i - 1] && psi[i] < psi[i + 1]) least = Math.min(least, psi[i]);
  }
  return least;
}

function record(firing: Firing) {
  const { run, tracks } = firing;
  for (const piece of run.pieces) {
    const track = tracks[piece.id] ??= { piece, times: [], outlines: [], roundness: [] };
    if (piece.status !== 'alive' || track.times[track.times.length - 1] === piece.state.t) continue;
    const drawn = outline(piece.state);
    if (!drawn) continue;
    const p = profile(piece.state);
    let [low, high] = [Infinity, 0];
    for (let i = 0; i < p.kRad.length; i++) {
      low = Math.min(low, p.kRad[i], p.kTan[i]);
      high = Math.max(high, p.kRad[i], p.kTan[i]);
    }
    track.times.push(piece.state.t);
    track.outlines.push(drawn);
    track.roundness.push(Math.max(0, low / high));
  }
  const t = Math.min(...run.pieces.filter((p) => p.status === 'alive').map((p) => p.state.t));
  const radius = thinnest(run);
  if (Number.isFinite(radius) && Number.isFinite(t)) firing.necks.push({ t, radius });
}

/** Carry the flow on for about this many milliseconds. True once there is nothing left. */
export function stoke(firing: Firing, milliseconds: number): boolean {
  const { run } = firing;
  const stop = performance.now() + milliseconds;
  while (!firing.done && performance.now() < stop) {
    const living = run.pieces.filter((p) => p.status === 'alive');
    const now = Math.min(...living.map((p) => p.state.t));
    // The widest piece decides how long there is
    const left = Math.max(...living.map((p) => (predictedExtinction(p.state) ?? now) - now));
    const events = stepSurgeryRun(run, 400, now + Math.max(left / 260, 1e-6));
    for (const e of events) if (e.kind === 'surgery') firing.cuts.push(e.time);
    record(firing);
    if (run.done || run.steps > 300_000) {
      const { allRound, extinction } = runSummary(run);
      firing.done = true;
      firing.round = allRound;
      firing.end = extinction ?? now;
    }
  }
  return firing.done;
}

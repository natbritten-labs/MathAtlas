/**
 * Flat spacetime in one dimension of space: events (x, t) with c = 1, so x is in light-seconds when
 * t is in seconds. Everything the special relativity demos draw comes from here.
 */
export interface Event2 {
  x: number;
  t: number;
}

/** Speeds in the demos stay below this, so γ stays below about 71. */
export const MAX_BETA = 0.9999;

export const gamma = (beta: number) => 1 / Math.sqrt((1 - beta) * (1 + beta));
export const rapidity = (beta: number) => Math.atanh(beta);
export const fromRapidity = (w: number) => Math.tanh(w);

/** Coordinates of the same event in a frame moving at velocity `beta` through this one. */
export function boost(e: Event2, beta: number): Event2 {
  const g = gamma(beta);
  return { x: g * (e.x - beta * e.t), t: g * (e.t - beta * e.x) };
}

/** Velocity w measured inside a frame that itself moves at v. */
export const addVelocities = (v: number, w: number) => (v + w) / (1 + v * w);

/** t² − x² between two events: positive when a clock could be at both. */
export function interval2(a: Event2, b: Event2): number {
  const dt = b.t - a.t;
  const dx = b.x - a.x;
  return (dt - dx) * (dt + dx);
}

export type Separation = 'timelike' | 'lightlike' | 'spacelike' | 'same';
export function separation(a: Event2, b: Event2, tolerance = 1e-9): Separation {
  const dt = Math.abs(b.t - a.t);
  const dx = Math.abs(b.x - a.x);
  const scale = Math.max(dt, dx);
  if (scale < tolerance) return 'same';
  if (Math.abs(dt - dx) <= tolerance * Math.max(1, scale)) return 'lightlike';
  return dt > dx ? 'timelike' : 'spacelike';
}

/** The proper time along a polyline: what a clock carried along it reads. */
export function properTime(line: readonly Event2[]): number {
  let s = 0;
  for (let i = 1; i < line.length; i++) s += Math.sqrt(Math.max(0, interval2(line[i - 1], line[i])));
  return s;
}

/** The events at which a clock carried along the polyline ticks, every `step` of proper time. */
export function ticksAlong(line: readonly Event2[], step: number, limit = 400): Event2[] {
  const out: Event2[] = [];
  if (!(step > 0)) return out;
  let done = 0;
  let next = step;
  for (let i = 1; i < line.length && out.length < limit; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = Math.sqrt(Math.max(0, interval2(a, b)));
    while (len > 0 && next <= done + len + 1e-12 && out.length < limit) {
      const u = (next - done) / len;
      out.push({ x: a.x + u * (b.x - a.x), t: a.t + u * (b.t - a.t) });
      next += step;
    }
    done += len;
  }
  return out;
}

/**
 * Turn a freehand stroke into a world line. The stroke is read upwards in time; wherever it is too
 * flat, it is bent to the largest allowed speed. Reports how much of it had to be bent.
 */
export function makeTimelike(stroke: readonly Event2[], maxBeta = 0.96, minStep = 1e-3): { line: Event2[]; bent: number } {
  if (stroke.length === 0) return { line: [], bent: 0 };
  const pts = stroke[stroke.length - 1].t >= stroke[0].t ? [...stroke] : [...stroke].reverse();
  const line: Event2[] = [{ ...pts[0] }];
  let bent = 0;
  let total = 0;
  for (const p of pts.slice(1)) {
    const last = line[line.length - 1];
    const dt = p.t - last.t;
    if (dt < minStep) continue;
    total++;
    const most = maxBeta * dt;
    const dx = p.x - last.x;
    if (Math.abs(dx) > most * (1 + 1e-9)) bent++;
    line.push({ x: last.x + Math.max(-most, Math.min(most, dx)), t: p.t });
  }
  return { line, bent: total ? bent / total : 0 };
}

/** Where a polyline world line is at time t, or null outside its span. */
export function positionAt(line: readonly Event2[], t: number): number | null {
  if (line.length < 2 || t < line[0].t || t > line[line.length - 1].t) return null;
  let lo = 0;
  let hi = line.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (line[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = line[lo];
  const b = line[hi];
  return b.t === a.t ? a.x : a.x + ((t - a.t) / (b.t - a.t)) * (b.x - a.x);
}

/** The event where light sent from `from` in direction `dir` (±1) first meets the world line, or null. */
export function lightMeets(line: readonly Event2[], from: Event2, dir: 1 | -1): Event2 | null {
  // Along the ray t − dir·x is constant; along a timelike line it only increases.
  const u0 = from.t - dir * from.x;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const ua = a.t - dir * a.x;
    const ub = b.t - dir * b.x;
    if (ub < u0 || ua > u0) continue;
    const s = ub === ua ? 0 : (u0 - ua) / (ub - ua);
    const e = { x: a.x + s * (b.x - a.x), t: a.t + s * (b.t - a.t) };
    if (e.t >= from.t - 1e-9) return e;
  }
  return null;
}

/** Received over sent frequency for light along the line of motion; β > 0 is moving apart. */
export const dopplerAlong = (beta: number) => Math.sqrt((1 - beta) / (1 + beta));

/** The straightest timelike route is the longest: nudge the inner knots towards it. One relaxation step. */
export function relaxWorldline(line: readonly Event2[], rate = 0.5): Event2[] {
  return line.map((p, i) => {
    if (i === 0 || i === line.length - 1) return p;
    const a = line[i - 1];
    const b = line[i + 1];
    const u = (p.t - a.t) / (b.t - a.t);
    return { t: p.t, x: p.x + rate * (a.x + u * (b.x - a.x) - p.x) };
  });
}

/** A linear map of the diagram given by the images of the unit time and unit space vectors. */
export interface FrameGuess {
  /** Where the moving clock's tick t′ = 1 lands, and where the mark x′ = 1 lands. */
  tick: Event2;
  mark: Event2;
}
/** How well a guess behaves as a change of frame: 0 is perfect for each. */
export function judgeFrame({ tick, mark }: FrameGuess) {
  const det = tick.t * mark.x - tick.x * mark.t;
  // Light: the images of (1,1) and (−1,1) must lie along the light lines.
  const right = { x: tick.x + mark.x, t: tick.t + mark.t };
  const left = { x: tick.x - mark.x, t: tick.t - mark.t };
  const speed = (e: Event2) => (Math.abs(e.t) < 1e-9 ? Infinity : e.x / e.t);
  const beta = speed(tick);
  return {
    beta,
    /** Speed the moving frame's "light" signals have in this frame; both should be ±1. */
    lightRight: speed(right),
    lightLeft: speed(left),
    /** Seen from the other side, each frame must measure the other the same way: determinant 1. */
    determinant: det,
    lightError: Math.max(Math.abs(speed(right) - 1), Math.abs(speed(left) + 1)),
    symmetryError: Math.abs(det - 1),
  };
}

/**
 * Something moving steadily through this frame (at x0 when t = 0, velocity u), as measured in a frame
 * moving at `beta` when that frame's clocks read `now`: where it is there, and the event itself here.
 */
export function measuredIn(beta: number, now: number, x0: number, u: number): { x: number; here: Event2 } {
  const g = gamma(beta);
  const t = (now / g + beta * x0) / (1 - beta * u);
  const here = { x: x0 + u * t, t };
  return { x: g * (here.x - beta * t), here };
}

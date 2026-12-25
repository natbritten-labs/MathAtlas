/**
 * The exact field of a point charge moved in any way in a plane (Liénard 1898, Wiechert 1900): at
 * each place it depends on where the charge was, and how it was moving, when light now arriving left
 * it. Units with c = 1; fields in units where a charge at rest gives 1/R².
 */
import type { Vec } from './charges';

export interface Moment {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
}

/** A path sampled at equal times, newest last. Before the first sample the charge is taken to have moved steadily. */
export interface Path {
  dt: number;
  samples: Moment[];
}

export function between(p: Path, t: number): Moment {
  const s = p.samples;
  const u = (t - s[0].t) / p.dt;
  if (u <= 0) {
    const f = s[0];
    const d = t - f.t;
    return { t, x: f.x + f.vx * d, y: f.y + f.vy * d, vx: f.vx, vy: f.vy, ax: 0, ay: 0 };
  }
  const i = Math.min(s.length - 2, Math.floor(u));
  const a = s[i];
  const b = s[i + 1];
  const w = u - i;
  const h = p.dt;
  // Cubic between samples for the position, so that speed and place agree.
  const h00 = (1 + 2 * w) * (1 - w) ** 2;
  const h10 = w * (1 - w) ** 2;
  const h01 = w * w * (3 - 2 * w);
  const h11 = w * w * (w - 1);
  const mix = (p0: number, p1: number) => p0 * (1 - w) + p1 * w;
  return {
    t,
    x: h00 * a.x + h10 * h * a.vx + h01 * b.x + h11 * h * b.vx,
    y: h00 * a.y + h10 * h * a.vy + h01 * b.y + h11 * h * b.vy,
    vx: mix(a.vx, b.vx),
    vy: mix(a.vy, b.vy),
    ax: mix(a.ax, b.ax),
    ay: mix(a.ay, b.ay),
  };
}

/** When light arriving at (x, y) at time t left the charge. */
export function retarded(p: Path, x: number, y: number, t: number): Moment {
  const late = (m: Moment) => t - m.t - Math.hypot(x - m.x, y - m.y);
  const first = p.samples[0];
  let lo = first.t;
  if (late(first) < 0) {
    // Before the record: solve for steady motion.
    const rx = x - first.x + first.vx * (first.t - t);
    const ry = y - first.y + first.vy * (first.t - t);
    // |r + v s| = s for s = t − t', with r measured from where the charge would be now.
    const v2 = first.vx ** 2 + first.vy ** 2;
    const rv = rx * first.vx + ry * first.vy;
    const s = (rv + Math.sqrt(rv * rv + (1 - v2) * (rx * rx + ry * ry))) / (1 - v2);
    return between(p, t - s);
  }
  let hi = Math.min(t, p.samples[p.samples.length - 1].t);
  for (let i = 0; i < 48; i++) {
    const m = (lo + hi) / 2;
    if (late(between(p, m)) > 0) lo = m;
    else hi = m;
  }
  return between(p, (lo + hi) / 2);
}

export interface FieldAt {
  /** The part that belongs to the moving charge, falling as 1/R², and the part it has thrown off, falling as 1/R. */
  near: Vec;
  far: Vec;
  /** Magnetic field out of the page. */
  b: number;
}
export function lienardWiechert(m: Moment, x: number, y: number, core = 1e-6): FieldAt {
  const rx = x - m.x;
  const ry = y - m.y;
  const R = Math.max(core, Math.hypot(rx, ry));
  const nx = rx / R;
  const ny = ry / R;
  const g2 = 1 / (1 - m.vx * m.vx - m.vy * m.vy);
  const k = 1 - nx * m.vx - ny * m.vy;
  const ux = nx - m.vx;
  const uy = ny - m.vy;
  const s = 1 / (k * k * k);
  const near: Vec = [(ux * s) / (g2 * R * R), (uy * s) / (g2 * R * R)];
  // n × ((n − v) × a), with the inner product out of the page.
  const w = ux * m.ay - uy * m.ax;
  const far: Vec = [(ny * w * s) / R, (-nx * w * s) / R];
  return { near, far, b: nx * (near[1] + far[1]) - ny * (near[0] + far[0]) };
}

/** Field of a charge in steady motion, seen from where it is now (Heaviside, 1888–89): squeezed to a pancake. */
export function steadyField(v: number, x: number, y: number): Vec {
  const R = Math.hypot(x, y);
  const s2 = (y / R) ** 2;
  const f = (1 - v * v) / (R * R * (1 - v * v * s2) ** 1.5);
  return [(f * x) / R, (f * y) / R];
}

/**
 * The direction in which a point of a field line was sent out. A field line at time t is the set of
 * points r(t') + (t − t') n(t'), where n obeys n' = γ²[(1 − n·v) a − (n·a)(n − v)], whatever t is.
 */
export function turnLine(n: Vec, a: Moment, b: Moment, dt: number): Vec {
  const slope = (d: Vec, m: Moment): Vec => {
    const g2 = 1 / (1 - m.vx * m.vx - m.vy * m.vy);
    const na = d[0] * m.ax + d[1] * m.ay;
    const k = 1 - d[0] * m.vx - d[1] * m.vy;
    return [g2 * (k * m.ax - na * (d[0] - m.vx)), g2 * (k * m.ay - na * (d[1] - m.vy))];
  };
  const mid: Moment = { t: 0, x: 0, y: 0, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, ax: (a.ax + b.ax) / 2, ay: (a.ay + b.ay) / 2 };
  const go = (k: Vec, h: number): Vec => [n[0] + h * k[0], n[1] + h * k[1]];
  const k1 = slope(n, a);
  const k2 = slope(go(k1, dt / 2), mid);
  const k3 = slope(go(k2, dt / 2), mid);
  const k4 = slope(go(k3, dt), b);
  const x = n[0] + (dt * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6;
  const y = n[1] + (dt * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6;
  const l = Math.hypot(x, y);
  return [x / l, y / l];
}
/** Direction in which a line leaves a steadily moving charge, for a direction evenly spread in its own frame. */
export function aberrate(angle: number, vx: number, vy: number): Vec {
  const v = Math.hypot(vx, vy);
  if (v < 1e-12) return [Math.cos(angle), Math.sin(angle)];
  const ex = vx / v;
  const ey = vy / v;
  const c = Math.cos(angle) * ex + Math.sin(angle) * ey;
  const s = Math.sin(angle) * ex - Math.cos(angle) * ey;
  const g = 1 / Math.sqrt(1 - v * v);
  const C = (c + v) / (1 + v * c);
  const S = s / (g * (1 + v * c));
  return [C * ex + S * ey, C * ey - S * ex];
}

/**
 * Average strength of the radiation at an angle from the line along which a charge swings to and fro with
 * greatest speed `beta`, up to a constant (J. D. Jackson, Classical Electrodynamics, chapter 14).
 */
export const swingPattern = (beta: number, angle: number) => {
  const c2 = (beta * Math.cos(angle)) ** 2;
  return (Math.sin(angle) ** 2 * (4 + c2)) / (1 - c2) ** 3.5;
};
/** Angle from the line of the swing at which most is sent: a right angle for slow swings, less above 0.516 of light speed. */
export function swingPeak(beta: number): number {
  let best = Math.PI / 2;
  for (let i = 1; i < 900; i++) {
    const a = (i / 900) * (Math.PI / 2);
    if (swingPattern(beta, a) > swingPattern(beta, best) * (1 + 1e-9)) best = a;
  }
  return best;
}

/** Power thrown off, in units of 2/3 q²a²/4πε₀c³ at a = 1: γ⁶(a² − (v × a)²). */
export function radiatedPower(m: Moment): number {
  const g2 = 1 / (1 - m.vx * m.vx - m.vy * m.vy);
  const c = m.vx * m.ay - m.vy * m.ax;
  return g2 ** 3 * (m.ax ** 2 + m.ay ** 2 - c * c);
}

/** Follow a target with a spring, relativistically: the momentum may grow without limit, the speed may not pass `cap`. */
export function follow(m: Moment, tx: number, ty: number, stiffness: number, dt: number, cap = 0.95): Moment {
  const g = 1 / Math.sqrt(1 - m.vx * m.vx - m.vy * m.vy);
  const w = stiffness;
  let px = g * m.vx + dt * (w * w * (tx - m.x) - 2 * w * m.vx * g);
  let py = g * m.vy + dt * (w * w * (ty - m.y) - 2 * w * m.vy * g);
  const top = cap / Math.sqrt(1 - cap * cap);
  const p = Math.hypot(px, py);
  // A soft limit, so that reaching it is not itself a jolt.
  const soft = p > 0 ? (top * Math.tanh(p / top)) / p : 1;
  px *= soft;
  py *= soft;
  const e = Math.sqrt(1 + px * px + py * py);
  const vx = px / e;
  const vy = py / e;
  return { t: m.t + dt, x: m.x + (dt * (m.vx + vx)) / 2, y: m.y + (dt * (m.vy + vy)) / 2, vx, vy, ax: (vx - m.vx) / dt, ay: (vy - m.vy) / dt };
}

/**
 * The thrown-off part of the magnetic field over a grid of places, times the distance from where it
 * was sent, so that it neither grows nor fades on its way out. Finds the sending moment by halving
 * among the samples and then drawing a straight line between two: quick enough for every frame.
 */
export function sheet(p: Path, t: number, nx: number, ny: number, at: (i: number, j: number) => Vec, out: Float32Array): void {
  const s = p.samples;
  const last = s.length - 1;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = at(i, j);
      const late = (m: Moment) => t - m.t - Math.hypot(x - m.x, y - m.y);
      let lo = 0;
      let hi = last;
      if (late(s[0]) < 0) {
        out[j * nx + i] = 0;
        continue;
      }
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (late(s[m]) > 0) lo = m;
        else hi = m;
      }
      const a = s[lo];
      const b = s[hi];
      const [fa, fb] = [late(a), late(b)];
      const u = fa > fb ? Math.min(1, Math.max(0, fa / (fa - fb))) : 0;
      const mix = (c: number, d: number) => c + u * (d - c);
      const vx = mix(a.vx, b.vx);
      const vy = mix(a.vy, b.vy);
      const rx = x - mix(a.x, b.x);
      const ry = y - mix(a.y, b.y);
      const R = Math.max(1e-6, Math.hypot(rx, ry));
      const n1 = rx / R;
      const n2 = ry / R;
      const k = 1 - n1 * vx - n2 * vy;
      out[j * nx + i] = -((n1 - vx) * mix(a.ay, b.ay) - (n2 - vy) * mix(a.ax, b.ax)) / (k * k * k);
    }
}

/** A charge that changes its velocity between t = 0 and t = `lasts`, and is steady before and after. */
export type Jolt = 'stop' | 'start' | 'reverse' | 'turn';
export function joltPath(kind: Jolt, v: number, lasts: number, until: number, dt = 0.01): Path {
  const velocity = (t: number): Vec => {
    const u = Math.min(1, Math.max(0, t / lasts));
    // Smooth at both ends.
    const s = u * u * (3 - 2 * u);
    if (kind === 'stop') return [v * (1 - s), 0];
    if (kind === 'start') return [v * s, 0];
    if (kind === 'reverse') return [v * (1 - 2 * s), 0];
    return [v * Math.cos((s * Math.PI) / 2), v * Math.sin((s * Math.PI) / 2)];
  };
  const fine = Math.min(dt, lasts / 40);
  const n = Math.max(2, Math.ceil(until / fine) + 1);
  const samples: Moment[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const t = i * fine;
    const [vx, vy] = velocity(t);
    const e = 1e-5;
    const [p, q] = [velocity(t + e), velocity(t - e)];
    samples.push({ t, x, y, vx, vy, ax: (p[0] - q[0]) / (2 * e), ay: (p[1] - q[1]) / (2 * e) });
    const [mx, my] = velocity(t + fine / 2);
    const [wx, wy] = velocity(t + fine);
    x += (fine * (vx + 4 * mx + wx)) / 6;
    y += (fine * (vy + 4 * my + wy)) / 6;
  }
  return { dt: fine, samples };
}
/** Energy thrown off in a direction in the plane over the whole path, per unit solid angle. */
export function thrown(p: Path, angle: number): number {
  const n: Vec = [Math.cos(angle), Math.sin(angle)];
  let sum = 0;
  for (const m of p.samples) {
    const k = 1 - n[0] * m.vx - n[1] * m.vy;
    const w = (n[0] - m.vx) * m.ay - (n[1] - m.vy) * m.ax;
    sum += (w * w) / k ** 5;
  }
  return sum * p.dt;
}

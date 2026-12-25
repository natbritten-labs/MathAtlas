/**
 * A circuit seen from above and stretched upwards without end, so that its wires are walls. The
 * current then makes an even magnetic field inside the loop and none outside, energy flows along
 * the lines of equal potential, and everything in the plane can be worked out.
 */
import { makeSheet, sample, solve, type Sheet } from './laplace';
import type { Vec } from './charges';

export interface Part {
  /** Middle, as a fraction of the way round, and length in the same units as the corners. */
  at: number;
  long: number;
  /** Rise of potential (a battery) or resistance, ohms for each metre of height. */
  volts?: number;
  ohms?: number;
}
export interface Loop {
  corners: Vec[];
  parts: Part[];
  /** Resistance of the bare wall for each unit of length. */
  wall: number;
}
export function perimeter(c: readonly Vec[]): number {
  return c.reduce((s, p, i) => s + Math.hypot(c[(i + 1) % c.length][0] - p[0], c[(i + 1) % c.length][1] - p[1]), 0);
}
/** Point a fraction u of the way round, and the direction of travel there. */
export function along(c: readonly Vec[], u: number): { p: Vec; dir: Vec } {
  let s = (((u % 1) + 1) % 1) * perimeter(c);
  for (let i = 0; i < c.length; i++) {
    const [a, b] = [c[i], c[(i + 1) % c.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === c.length - 1) {
      const f = l ? Math.min(1, s / l) : 0;
      return { p: [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])], dir: l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [1, 0] };
    }
    s -= l;
  }
  return { p: c[0], dir: [1, 0] };
}
/** Nearest place on the loop, as a fraction of the way round. */
export function nearest(c: readonly Vec[], x: number, y: number): { u: number; d: number } {
  const all = perimeter(c);
  let best = { u: 0, d: Infinity };
  let s = 0;
  for (let i = 0; i < c.length; i++) {
    const [a, b] = [c[i], c[(i + 1) % c.length]];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(ex, ey);
    const f = l ? Math.min(1, Math.max(0, ((x - a[0]) * ex + (y - a[1]) * ey) / (l * l))) : 0;
    const d = Math.hypot(x - a[0] - f * ex, y - a[1] - f * ey);
    if (d < best.d) best = { u: (s + f * l) / all, d };
    s += l;
  }
  return best;
}
export function contains(c: readonly Vec[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i][1] > y !== c[j][1] > y && x < ((c[j][0] - c[i][0]) * (y - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) inside = !inside;
  return inside;
}
export interface Run {
  /** Amperes for each metre of height, along the direction of the corners. */
  amps: number;
  /** Potential a fraction u of the way round. */
  volts: (u: number) => number;
  /** Watts for each metre of height turned to heat in each part, and in the bare wall. */
  heat: number[];
  wall: number;
}
export function runLoop(l: Loop): Run {
  const all = perimeter(l.corners);
  const total = l.wall * all + l.parts.reduce((s, p) => s + (p.ohms ?? 0), 0);
  const rise = l.parts.reduce((s, p) => s + (p.volts ?? 0), 0);
  const amps = total > 0 ? rise / total : 0;
  // Walked from a place opposite the first part, so that the cut is not inside it.
  const from = l.parts[0].at + 0.5;
  const walk = (u: number) => {
    const s = (((u - from) % 1) + 1) % 1;
    let v = -amps * l.wall * all * s;
    for (const p of l.parts) {
      const half = p.long / all / 2;
      const c = (((p.at - from) % 1) + 1) % 1;
      // A part lying across the cut is counted from the cut onwards.
      const reach = (q: number) => Math.min(1, Math.max(0, (q - c + half) / (2 * half)));
      const f = reach(s) - reach(0) + (reach(s - 1) - reach(-1)) + (reach(s + 1) - reach(1));
      v += f * ((p.volts ?? 0) - amps * (p.ohms ?? 0));
    }
    return v;
  };
  const middle = walk(l.parts[0].at);
  return { amps, volts: (u) => walk(u) - middle, heat: l.parts.map((p) => amps * amps * (p.ohms ?? 0)), wall: amps * amps * l.wall * all };
}

/** Potential in the space inside the loop, on a grid over a w × h box. */
export function fillLoop(l: Loop, run: Run, nx: number, ny: number, w: number, h: number, old?: Sheet): { sheet: Sheet; inside: Uint8Array } {
  const s = old && old.nx === nx && old.ny === ny ? old : makeSheet(nx, ny);
  const inside = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const [x, y] = [((i + 0.5) * w) / nx, ((j + 0.5) * h) / ny];
      const inn = contains(l.corners, x, y);
      inside[k] = inn ? 1 : 0;
      s.held[k] = inn ? 0 : 1;
      if (!inn) {
        const n = nearest(l.corners, x, y);
        s.V[k] = n.d < (3 * w) / nx ? run.volts(n.u) : 0;
      }
    }
  solve(s, 1e-5, 800);
  return { sheet: s, inside };
}

/** Follow the potential `level` from a place just inside the wall to where it lands. */
export function stream(s: Sheet, loop: Loop, w: number, h: number, start: Vec, away: Vec, level: number, end: Vec, step: number, most = 900): Vec[] {
  const V = (x: number, y: number) => sample(s.V, s.nx, s.ny, (x / w) * s.nx, (y / h) * s.ny);
  const e = (0.6 * w) / s.nx;
  let [x, y] = start;
  let dir = away;
  const pts: Vec[] = [[x, y]];
  for (let i = 0; i < most; i++) {
    const gx = (V(x + e, y) - V(x - e, y)) / (2 * e);
    const gy = (V(x, y + e) - V(x, y - e)) / (2 * e);
    const g = Math.hypot(gx, gy);
    if (!(g > 1e-9)) break;
    let t: Vec = [-gy / g, gx / g];
    if (t[0] * dir[0] + t[1] * dir[1] < 0) t = [-t[0], -t[1]];
    dir = t;
    x += step * t[0];
    y += step * t[1];
    // Back on to the level, in case of drift.
    const off = Math.max(-step, Math.min(step, (level - V(x, y)) / g));
    x += (0.5 * off * gx) / g;
    y += (0.5 * off * gy) / g;
    if (Math.hypot(end[0] - x, end[1] - y) < 2.5 * step) return [...pts, [x, y], end];
    if (!contains(loop.corners, x, y)) {
      // A stream that hugs the wall can graze it on a coarse grid: slide along the inside.
      const { p, dir: d } = along(loop.corners, nearest(loop.corners, x, y).u);
      [x, y] = [p[0] - 0.5 * step * d[1], p[1] + 0.5 * step * d[0]];
    }
    pts.push([x, y]);
  }
  return pts;
}
/**
 * Where a stream that leaves the battery at this potential must land: energy follows lines of equal
 * potential, and the potential falls steadily round the outside circuit, so there is one such place.
 * `to` is the part it lands in, or −1 for the bare wall.
 */
export function landing(l: Loop, run: Run, level: number): { p: Vec; to: number } {
  const all = perimeter(l.corners);
  const half = l.parts[0].long / all / 2;
  let [a, b] = [l.parts[0].at + half, l.parts[0].at + 1 - half];
  const falls = run.volts(a) > run.volts(b);
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (run.volts(m) > level === falls) a = m;
    else b = m;
  }
  const u = (a + b) / 2;
  const to = l.parts.findIndex((p, i) => i > 0 && Math.abs(u - p.at - Math.round(u - p.at)) <= p.long / all / 2 + 1e-9);
  return { p: along(l.corners, u).p, to };
}

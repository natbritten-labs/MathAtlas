/**
 * Finding zeros and poles with no list of answers.
 *
 * The argument principle: round any cell, the phase of f turns once for each zero inside and once
 * the other way for each pole. The view is cut into cells, the turning round each is measured by
 * walking its edges with steps short enough that the phase cannot slip a turn, and each cell that
 * turns is refined by Newton's method, whose step n·f/f′ is right for a zero of order n and, with
 * n negative, for a pole.
 */
import { abs, angleStep, arg, cx, div, isFinite2, polar, scale, sub, TAU, type Complex } from './arithmetic';
import { derivative, type Formula } from './formula';

export type At = (re: number, im: number) => Complex;

export interface SpecialPoint {
  z: Complex;
  /** Positive for a zero of that order, negative for a pole. */
  order: number;
}

/** How far the phase of f turns, in radians, along a straight segment; NaN if f jumps or is undefined on it. */
function phaseAlong(f: At, a: Complex, b: Complex, pa: number, pb: number, depth: number, split = 1, before = NaN, wasCalm = false): number {
  const m = cx((a.re + b.re) / 2, (a.im + b.im) / 2);
  const w = f(m.re, m.im);
  if (!isFinite2(w) || (w.re === 0 && w.im === 0)) return NaN;
  const pm = arg(w);
  const d1 = angleStep(pa, pm);
  const d2 = angleStep(pm, pb);
  // Whole turns between two samples can pass for none. `split` forces the first halving; then two halvings
  // in a row must look calm, in phase and in size, which near a zero of high order changes as violently.
  const size = Math.log(abs(w));
  const calm = Math.abs(d1) < 0.9 && Math.abs(d2) < 0.9;
  if (split === 0 && calm && (wasCalm || Math.abs(d1) + Math.abs(d2) < 0.3) && !(Math.abs(size - before) > 0.5)) return d1 + d2;
  if (depth === 0) return NaN;
  const next = Math.max(0, split - 1);
  return phaseAlong(f, a, m, pa, pm, depth - 1, next, size, calm) + phaseAlong(f, m, b, pm, pb, depth - 1, next, size, calm);
}

/** The number of times f winds round 0 along a closed polygon, or null if it jumps or hits 0 or ∞ on the way. */
export function turnsAlong(f: At, path: readonly Complex[], depth = 14): number | null {
  let total = 0;
  let prev = f(path[path.length - 1].re, path[path.length - 1].im);
  for (let k = 0; k < path.length; k++) {
    const a = path[(k + path.length - 1) % path.length];
    const next = f(path[k].re, path[k].im);
    total += phaseAlong(f, a, path[k], arg(prev), arg(next), depth);
    if (!Number.isFinite(total)) return null;
    prev = next;
  }
  return Math.round(total / TAU);
}

export const circle = (c: Complex, r: number, n: number): Complex[] =>
  Array.from({ length: n }, (_, k) => {
    const p = polar(r, (TAU * k) / n);
    return cx(c.re + p.re, c.im + p.im);
  });

export interface Box {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** Zeros and poles of f in a box, nearest to its centre first, at most `limit` of them. */
export function findSpecialPoints(f: Formula, box: Box, { cells = 40, limit = 60, at = f.at as At }: { cells?: number; limit?: number; at?: At } = {}): SpecialPoint[] {
  const d = derivative(f);
  // Search a little beyond the box, so that a zero exactly on its edge is still inside some cell.
  const beyond = 0.013 * Math.max(box.right - box.left, box.top - box.bottom);
  const left = box.left - beyond;
  const bottom = box.bottom - beyond;
  const w = box.right + beyond - left;
  const h = box.top + beyond - bottom;
  if (!(w > 0) || !(h > 0)) return [];
  const nx = w >= h ? cells : Math.max(4, Math.round((cells * w) / h));
  const ny = w >= h ? Math.max(4, Math.round((cells * h) / w)) : cells;
  // Grid lines at irrational offsets: zeros of typed formulas love round numbers, and a zero on an edge is invisible.
  const xs = Array.from({ length: nx + 1 }, (_, i) => left + (w * (i + 0.0618 * Math.sin(3.7 * i + 1))) / nx);
  const ys = Array.from({ length: ny + 1 }, (_, j) => bottom + (h * (j + 0.0618 * Math.cos(2.9 * j + 2))) / ny);
  const phase = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const v = at(xs[i], ys[j]);
      phase[j * (nx + 1) + i] = isFinite2(v) && (v.re !== 0 || v.im !== 0) ? arg(v) : NaN;
    }
  const horizontal = new Float64Array(nx * (ny + 1));
  const vertical = new Float64Array((nx + 1) * ny);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const here = phase[j * (nx + 1) + i];
      if (i < nx) horizontal[j * nx + i] = phaseAlong(at, cx(xs[i], ys[j]), cx(xs[i + 1], ys[j]), here, phase[j * (nx + 1) + i + 1], 16);
      if (j < ny) vertical[j * (nx + 1) + i] = phaseAlong(at, cx(xs[i], ys[j]), cx(xs[i], ys[j + 1]), here, phase[(j + 1) * (nx + 1) + i], 16);
    }
  const found: SpecialPoint[] = [];
  const cell = Math.max(w / nx, h / ny);
  const candidates: { c: Complex; n: number }[] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const turn = horizontal[j * nx + i] + vertical[j * (nx + 1) + i + 1] - horizontal[(j + 1) * nx + i] - vertical[j * (nx + 1) + i];
      const n = Math.round(turn / TAU);
      if (Number.isFinite(turn) && n !== 0) candidates.push({ c: cx((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2), n });
    }
  const centre = cx((box.left + box.right) / 2, (box.bottom + box.top) / 2);
  candidates.sort((p, q) => abs(sub(p.c, centre)) - abs(sub(q.c, centre)));
  for (const { c, n } of candidates.slice(0, 4 * limit)) {
    for (const p of refine(at, d, c, 1.2 * cell, n, 0)) {
      const slack = 1e-6 * (w + h);
      if (p.z.re < box.left - slack || p.z.re > box.right + slack || p.z.im < box.bottom - slack || p.z.im > box.top + slack) continue;
      if (found.length < 4 * limit && !found.some((q) => abs(sub(q.z, p.z)) < 1e-6 * (cell + abs(p.z)))) found.push(p);
    }
    if (found.length >= limit) break;
  }
  return found.slice(0, limit);
}

/** Locate what a cell of size `size` round c, with total turning n, contains. */
function refine(at: At, d: Formula | null, c: Complex, size: number, n: number, depth: number): SpecialPoint[] {
  if (d) {
    let z = c;
    let ok = false;
    for (let k = 0; k < 40; k++) {
      const w = at(z.re, z.im);
      if ((w.re === 0 && w.im === 0) || !isFinite2(w)) {
        ok = true;
        break;
      }
      const step = scale(div(w, d.at(z.re, z.im)), n);
      if (!isFinite2(step) || abs(sub(z, c)) > 1.2 * size) break;
      z = sub(z, step);
      if (abs(step) < 1e-13 * (abs(z) + size)) {
        ok = true;
        break;
      }
    }
    // Newton can settle on one member of a cluster: the turning round a small circle says how much it accounts for.
    if (ok && abs(sub(z, c)) < 1.2 * size) {
      // A high power is too small to have a phase on the smallest circle, hence the wider ones.
      for (const r of [0.002, 0.02, 0.1])
        if (turnsAlong(at, circle(z, size * r, 24)) === n) return [{ z: snap(at, z, size), order: n }];
    }
  }
  if (depth > 18) return turnsAlong(at, circle(c, 1.5 * size, 24)) === n ? [{ z: c, order: n }] : [];
  // Quarter the cell and look again.
  const out: SpecialPoint[] = [];
  const q = size / 4;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const m = cx(c.re + sx * q * 1.0137, c.im + sy * q * 0.9871);
    const r = q * 1.15;
    const k = turnsAlong(at, [cx(m.re - r, m.im - r), cx(m.re + r, m.im - r), cx(m.re + r, m.im + r), cx(m.re - r, m.im + r)], 10);
    if (k) out.push(...refine(at, d, m, 2 * q, k, depth + 1));
  }
  return out;
}

/** Zeros at round numbers come out as 0.9999999999998: put them back if the round point is at least as good. */
function snap(at: At, z: Complex, size: number): Complex {
  const r = (v: number) => {
    const t = Number(v.toPrecision(9));
    return Math.abs(v) < 1e-10 * size ? 0 : t;
  };
  const s = cx(r(z.re), r(z.im));
  const a = at(s.re, s.im);
  const b = at(z.re, z.im);
  const size2 = (v: Complex) => (isFinite2(v) ? Math.abs(Math.log(abs(v) + 1e-300)) : 1e9);
  return size2(a) >= size2(b) ? s : z;
}

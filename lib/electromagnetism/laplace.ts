/**
 * Steady fields on a grid: div(k grad V) = −s, where k is a permittivity or a conductance and some
 * cells are held at a fixed potential. Solved by conjugate gradients from the last answer, so that
 * small changes to the picture settle quickly. Edges of the grid are insulating unless held.
 */
import { EPS0 } from './constants';

export interface Sheet {
  nx: number;
  ny: number;
  /** Relative permittivity or conductance of each cell; 0 lets nothing through. */
  k: Float64Array;
  /** 1 where the potential is held. */
  held: Uint8Array;
  V: Float64Array;
  /** Source in each cell (current fed in, or charge). */
  source: Float64Array;
}

export function makeSheet(nx: number, ny: number, k = 1): Sheet {
  const n = nx * ny;
  return { nx, ny, k: new Float64Array(n).fill(k), held: new Uint8Array(n), V: new Float64Array(n), source: new Float64Array(n) };
}

/** Conductance of the face between two cells: the two halves in series. A held cell is a perfect conductor. */
function face(s: Sheet, a: number, b: number): number {
  const ka = s.held[a] ? Infinity : s.k[a];
  const kb = s.held[b] ? Infinity : s.k[b];
  if (ka === Infinity && kb === Infinity) return 1;
  if (ka === Infinity) return kb;
  if (kb === Infinity) return ka;
  return ka + kb > 0 ? (2 * ka * kb) / (ka + kb) : 0;
}

export interface Solved {
  iterations: number;
  /** Remaining error, relative to the size of the problem. */
  residual: number;
  converged: boolean;
}

export function solve(s: Sheet, tol = 1e-6, cap = 3000): Solved {
  const { nx, ny, held, V, source } = s;
  const n = nx * ny;
  const east = new Float64Array(n);
  const south = new Float64Array(n);
  const diag = new Float64Array(n);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * nx + i;
      if (i + 1 < nx) {
        east[a] = face(s, a, a + 1);
        diag[a] += east[a];
        diag[a + 1] += east[a];
      }
      if (j + 1 < ny) {
        south[a] = face(s, a, a + nx);
        diag[a] += south[a];
        diag[a + nx] += south[a];
      }
    }
  // Cells with no way in keep whatever they had.
  const free = new Uint8Array(n);
  for (let a = 0; a < n; a++) free[a] = held[a] || diag[a] === 0 ? 0 : 1;
  const apply = (x: Float64Array, out: Float64Array) => {
    for (let a = 0; a < n; a++) {
      if (!free[a]) {
        out[a] = 0;
        continue;
      }
      let v = diag[a] * x[a];
      const i = a % nx;
      if (i > 0) v -= east[a - 1] * x[a - 1];
      if (i + 1 < nx) v -= east[a] * x[a + 1];
      if (a >= nx) v -= south[a - nx] * x[a - nx];
      if (a + nx < n) v -= south[a] * x[a + nx];
      out[a] = v;
    }
  };
  const r = new Float64Array(n);
  const z = new Float64Array(n);
  const p = new Float64Array(n);
  const q = new Float64Array(n);
  apply(V, q);
  let scale = 0;
  let rz = 0;
  for (let a = 0; a < n; a++) {
    if (!free[a]) continue;
    r[a] = source[a] - q[a];
    z[a] = r[a] / diag[a];
    p[a] = z[a];
    rz += r[a] * z[a];
  }
  // The energy of the fixed values alone, as a yardstick that does not depend on the first guess.
  const only = new Float64Array(n);
  for (let a = 0; a < n; a++) only[a] = held[a] ? V[a] : 0;
  apply(only, q);
  for (let a = 0; a < n; a++) if (free[a]) scale += (source[a] - q[a]) ** 2 / diag[a];
  const small = tol * tol * Math.max(scale, 1e-300);
  let it = 0;
  while (rz > small && it < cap) {
    apply(p, q);
    let pq = 0;
    for (let a = 0; a < n; a++) pq += p[a] * q[a];
    if (!(pq > 0)) break;
    const alpha = rz / pq;
    let next = 0;
    for (let a = 0; a < n; a++) {
      if (!free[a]) continue;
      V[a] += alpha * p[a];
      r[a] -= alpha * q[a];
      z[a] = r[a] / diag[a];
      next += r[a] * z[a];
    }
    const beta = next / rz;
    rz = next;
    for (let a = 0; a < n; a++) p[a] = z[a] + beta * p[a];
    it++;
  }
  const residual = scale > 0 ? Math.sqrt(Math.max(0, rz) / scale) : 0;
  return { iterations: it, residual, converged: residual <= tol * 1.01 };
}

/** Flow out of a set of cells: charge per metre of depth over ε₀, or current per unit sheet conductance. */
export function outflow(s: Sheet, inside: (cell: number) => boolean): number {
  const { nx, ny, V } = s;
  let sum = 0;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * nx + i;
      for (const b of [i + 1 < nx ? a + 1 : -1, j + 1 < ny ? a + nx : -1]) {
        if (b < 0) continue;
        const ia = inside(a);
        if (ia === inside(b)) continue;
        sum += (ia ? 1 : -1) * face(s, a, b) * (V[a] - V[b]);
      }
    }
  return sum;
}

/** Capacitance per metre of depth, F/m, between the held cells at the higher and the lower potential. */
export function capacitancePerMetre(s: Sheet): number {
  let hi = -Infinity;
  let lo = Infinity;
  for (let a = 0; a < s.V.length; a++)
    if (s.held[a]) {
      hi = Math.max(hi, s.V[a]);
      lo = Math.min(lo, s.V[a]);
    }
  if (!(hi > lo)) return 0;
  return (EPS0 * outflow(s, (a) => s.held[a] === 1 && s.V[a] > hi - 1e-9 * (hi - lo))) / (hi - lo);
}

/** −grad V in every cell, in volts per cell width, with zero in held and blocked cells. */
export function gradient(s: Sheet): { ex: Float64Array; ey: Float64Array } {
  const { nx, ny, V, held, k } = s;
  const n = nx * ny;
  const ex = new Float64Array(n);
  const ey = new Float64Array(n);
  const slope = (a: number, back: number, ahead: number) => {
    const b = back >= 0 && (held[back] || k[back] > 0);
    const f = ahead >= 0 && (held[ahead] || k[ahead] > 0);
    // Beside a conductor its surface is half a cell away, where the potential is already reached.
    const db = b ? (V[a] - V[back]) / (held[back] ? 0.5 : 1) : 0;
    const df = f ? (V[ahead] - V[a]) / (held[ahead] ? 0.5 : 1) : 0;
    return b && f ? (db + df) / 2 : b ? db / 2 : f ? df / 2 : 0;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * nx + i;
      if (held[a] || !(k[a] > 0)) continue;
      ex[a] = -slope(a, i > 0 ? a - 1 : -1, i + 1 < nx ? a + 1 : -1);
      ey[a] = -slope(a, j > 0 ? a - nx : -1, j + 1 < ny ? a + nx : -1);
    }
  return { ex, ey };
}

/** Bilinear value of a cell-centred array at grid coordinates (x, y), where cell (0, 0) has its centre at (0.5, 0.5). */
export function sample(f: ArrayLike<number>, nx: number, ny: number, x: number, y: number): number {
  const u = Math.max(0, Math.min(nx - 1, x - 0.5));
  const v = Math.max(0, Math.min(ny - 1, y - 0.5));
  const i = Math.min(nx - 2, Math.floor(u));
  const j = Math.min(ny - 2, Math.floor(v));
  const a = u - i;
  const b = v - j;
  const k = j * nx + i;
  return (1 - b) * ((1 - a) * f[k] + a * f[k + 1]) + b * ((1 - a) * f[k + nx] + a * f[k + nx + 1]);
}

/* ---- Van der Pauw: the sheet resistance of any shape from four contacts on its rim ---- */

/** The sheet resistance R_s with exp(−πR₁/R_s) + exp(−πR₂/R_s) = 1. */
export function vanDerPauw(R1: number, R2: number): number {
  if (!(R1 >= 0) || !(R2 >= 0) || R1 + R2 <= 0) return NaN;
  // u = 1/R_s; the left side falls from 2 to 0 as u grows.
  let lo = 0;
  let hi = 1 / Math.max(R1, R2);
  const g = (u: number) => Math.exp(-Math.PI * R1 * u) + Math.exp(-Math.PI * R2 * u);
  while (g(hi) > 1 && hi < 1e12) hi *= 2;
  if (g(hi) > 1) return NaN;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (g(m) > 1) lo = m;
    else hi = m;
  }
  return 2 / (lo + hi);
}

/**
 * Potential when unit current is fed into cell `a` and taken from cell `b` of a sheet of unit sheet
 * resistance. `metal` marks the cells of the shape. Null when the two are not joined.
 */
export function feed(nx: number, ny: number, metal: Uint8Array, a: number, b: number): Float64Array | null {
  const s = makeSheet(nx, ny, 0);
  for (let c = 0; c < metal.length; c++) s.k[c] = metal[c] ? 1 : 0;
  if (!metal[a] || !metal[b] || a === b || !joined(nx, ny, metal, a, b)) return null;
  s.source[a] = 1;
  s.source[b] = -1;
  // Only cells joined to the contacts take part, and the arbitrary constant is left to the solver.
  solve(s, 1e-7, 6000);
  return s.V;
}

/** Whether there is a way through metal from one cell to another. */
export function joined(nx: number, ny: number, metal: Uint8Array, a: number, b: number): boolean {
  const seen = new Uint8Array(metal.length);
  const stack = [a];
  seen[a] = 1;
  while (stack.length) {
    const c = stack.pop() as number;
    if (c === b) return true;
    const i = c % nx;
    for (const d of [i > 0 ? c - 1 : -1, i + 1 < nx ? c + 1 : -1, c - nx, c + nx])
      if (d >= 0 && d < metal.length && metal[d] && !seen[d]) {
        seen[d] = 1;
        stack.push(d);
      }
  }
  return false;
}

/** True when the empty cells enclosed by the shape do not reach the edge of the grid. */
export function hasHole(nx: number, ny: number, metal: Uint8Array): boolean {
  const seen = new Uint8Array(metal.length);
  const stack: number[] = [];
  const push = (c: number) => {
    if (!metal[c] && !seen[c]) {
      seen[c] = 1;
      stack.push(c);
    }
  };
  for (let i = 0; i < nx; i++) {
    push(i);
    push((ny - 1) * nx + i);
  }
  for (let j = 0; j < ny; j++) {
    push(j * nx);
    push(j * nx + nx - 1);
  }
  while (stack.length) {
    const c = stack.pop() as number;
    const i = c % nx;
    if (i > 0) push(c - 1);
    if (i + 1 < nx) push(c + 1);
    if (c >= nx) push(c - nx);
    if (c + nx < metal.length) push(c + nx);
  }
  for (let c = 0; c < metal.length; c++) if (!metal[c] && !seen[c]) return true;
  return false;
}

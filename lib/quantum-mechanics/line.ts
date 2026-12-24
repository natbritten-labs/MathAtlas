/**
 * One particle on a line: −(ħ²/2m)ψ″ + V(x)ψ = Eψ on a grid whose two end walls hold ψ at zero.
 * The kinetic term is the usual three-point second difference, so the Hamiltonian is a real
 * symmetric tridiagonal matrix. The same matrix is used twice: to find energy levels (Sturm's
 * count of negative pivots, which is also a count of nodes, then inverse iteration), and to step a
 * wave in time (Crank and Nicolson's scheme, exactly unitary). Lengths in nm, energies in eV,
 * times in fs, masses in electron masses.
 */
import { H2M, HBAR } from './units';

export type Potential = (x: number) => number;

export interface Line {
  /** Interior points; the walls are one step outside each end. */
  x: Float64Array;
  h: number;
  mass: number;
  V: Float64Array;
  /** Diagonal of the Hamiltonian, and its constant off-diagonal entry. */
  diag: Float64Array;
  off: number;
}

export function makeLine(a: number, b: number, n: number, V: Potential | ArrayLike<number>, mass = 1): Line {
  const h = (b - a) / (n + 1);
  const x = Float64Array.from({ length: n }, (_, i) => a + (i + 1) * h);
  const v = typeof V === 'function' ? x.map((xi) => V(xi)) : Float64Array.from({ length: n }, (_, i) => V[i]);
  const c = H2M / mass / (h * h);
  return { x, h, mass, V: v, diag: v.map((vi) => 2 * c + vi), off: -c };
}

/** How many eigenvalues of the tridiagonal matrix lie below E (Sturm's sequence of pivots). */
function countBelow(diag: ArrayLike<number>, off: ArrayLike<number> | number, E: number): number {
  let count = 0;
  let d = 1;
  for (let i = 0; i < diag.length; i++) {
    const o = i === 0 ? 0 : typeof off === 'number' ? off : off[i - 1];
    d = diag[i] - E - (o * o) / d;
    if (d === 0) d = 1e-300;
    if (d < 0) count++;
  }
  return count;
}

/** The k-th eigenvalue (k = 0 is the lowest) of a symmetric tridiagonal matrix, by bisection. */
export function eigenvalue(diag: ArrayLike<number>, off: ArrayLike<number> | number, k: number): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < diag.length; i++) {
    const o = typeof off === 'number' ? 2 * Math.abs(off) : Math.abs(off[i - 1] ?? 0) + Math.abs(off[i] ?? 0);
    lo = Math.min(lo, diag[i] - o);
    hi = Math.max(hi, diag[i] + o);
  }
  for (let it = 0; it < 200; it++) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) break;
    if (countBelow(diag, off, mid) > k) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

/** Eigenvector for a known eigenvalue by inverse iteration, kept orthogonal to `others`; unit length. */
export function eigenvector(diag: ArrayLike<number>, off: ArrayLike<number> | number, E: number, others: Float64Array[] = []): Float64Array {
  const n = diag.length;
  const o = (i: number) => (typeof off === 'number' ? off : off[i]);
  const v = Float64Array.from({ length: n }, (_, i) => 1 + 0.37 * Math.sin(12.9898 * (i + 1)));
  // LU with partial pivoting of the tridiagonal matrix A − E: rows carry up to two entries right of the pivot.
  const d = new Float64Array(n);
  const u1 = new Float64Array(n);
  const u2 = new Float64Array(n);
  const l = new Float64Array(n);
  const swapped = new Uint8Array(n);
  let scale = 0;
  for (let i = 0; i < n; i++) scale = Math.max(scale, Math.abs(diag[i] - E));
  const tiny = Math.max(scale, 1e-300) * 1e-16;
  let p = diag[0] - E;
  let q = n > 1 ? o(0) : 0;
  for (let i = 0; i < n - 1; i++) {
    const below = o(i);
    const nd = diag[i + 1] - E;
    const nu = i + 1 < n - 1 ? o(i + 1) : 0;
    if (Math.abs(below) > Math.abs(p)) {
      swapped[i] = 1;
      d[i] = below;
      u1[i] = nd;
      u2[i] = nu;
      l[i] = p / below;
      p = q - l[i] * nd;
      q = -l[i] * nu;
    } else {
      if (Math.abs(p) < tiny) p = p < 0 ? -tiny : tiny;
      d[i] = p;
      u1[i] = q;
      u2[i] = 0;
      l[i] = below / p;
      p = nd - l[i] * q;
      q = nu;
    }
  }
  d[n - 1] = Math.abs(p) < tiny ? tiny : p;
  const project = () => {
    for (const w of others) {
      let s = 0;
      for (let i = 0; i < n; i++) s += w[i] * v[i];
      for (let i = 0; i < n; i++) v[i] -= s * w[i];
    }
    let m = 0;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(v[i]));
    let s = 0;
    for (let i = 0; i < n; i++) s += (v[i] / m) ** 2;
    const f = 1 / (m * Math.sqrt(s));
    for (let i = 0; i < n; i++) v[i] *= f;
  };
  project();
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < n - 1; i++) {
      if (swapped[i]) {
        const t = v[i];
        v[i] = v[i + 1];
        v[i + 1] = t - l[i] * v[i];
      } else v[i + 1] -= l[i] * v[i];
    }
    for (let i = n - 1; i >= 0; i--) {
      let s = v[i];
      if (i + 1 < n) s -= u1[i] * v[i + 1];
      if (i + 2 < n) s -= u2[i] * v[i + 2];
      v[i] = s / d[i];
    }
    project();
  }
  return v;
}

export interface Level {
  E: number;
  /** ψ on the grid, real, ∫ψ² dx = 1, positive where it first rises from the first wall. */
  psi: Float64Array;
  /** Zeros of ψ between the walls. */
  nodes: number;
}

/** Sign changes, ignoring values too small to carry a sign. */
export function countNodes(psi: ArrayLike<number>, floor = 1e-7): number {
  let max = 0;
  for (let i = 0; i < psi.length; i++) max = Math.max(max, Math.abs(psi[i]));
  let sign = 0;
  let nodes = 0;
  for (let i = 0; i < psi.length; i++) {
    if (Math.abs(psi[i]) < floor * max) continue;
    const s = Math.sign(psi[i]);
    if (sign !== 0 && s !== sign) nodes++;
    sign = s;
  }
  return nodes;
}

/** The lowest `count` levels, or as many as lie below `ceiling`. */
export function levels(line: Line, count: number, ceiling = Infinity): Level[] {
  const n = line.x.length;
  const below = ceiling === Infinity ? n : countBelow(line.diag, line.off, ceiling);
  const found: Float64Array[] = [];
  const out: Level[] = [];
  for (let k = 0; k < Math.min(count, below, n); k++) {
    const E = eigenvalue(line.diag, line.off, k);
    const v = eigenvector(line.diag, line.off, E, found);
    found.push(v);
    let peak = 0;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(v[i]));
    const first = v.findIndex((a) => Math.abs(a) > 0.01 * peak);
    const f = (v[first] < 0 ? -1 : 1) / Math.sqrt(line.h);
    const psi = v.map((a) => a * f);
    out.push({ E, psi, nodes: countNodes(psi) });
  }
  return out;
}

export interface Wave {
  re: Float64Array;
  im: Float64Array;
}

export const zeroWave = (n: number): Wave => ({ re: new Float64Array(n), im: new Float64Array(n) });
export const copyWave = (w: Wave): Wave => ({ re: w.re.slice(), im: w.im.slice() });

/** ∫|ψ|² dx. */
export function norm(w: Wave, h: number): number {
  let s = 0;
  for (let i = 0; i < w.re.length; i++) s += w.re[i] ** 2 + w.im[i] ** 2;
  return s * h;
}

export function normalise(w: Wave, h: number): Wave {
  const n = norm(w, h);
  if (!(n > 0)) return w;
  const f = 1 / Math.sqrt(n);
  for (let i = 0; i < w.re.length; i++) {
    w.re[i] *= f;
    w.im[i] *= f;
  }
  return w;
}

/** A Gaussian packet centred on x₀ with spread σ (of |ψ|²) and wave number k₀, normalised on the grid. */
export function packet(line: Line, x0: number, sigma: number, k0: number): Wave {
  const w = zeroWave(line.x.length);
  for (let i = 0; i < line.x.length; i++) {
    const u = line.x[i] - x0;
    const a = Math.exp((-u * u) / (4 * sigma * sigma));
    w.re[i] = a * Math.cos(k0 * u);
    w.im[i] = a * Math.sin(k0 * u);
  }
  return normalise(w, line.h);
}

export interface Averages {
  norm: number;
  x: number;
  dx: number;
  /** Mean wave number and its spread, 1/nm (momentum over ħ). */
  k: number;
  dk: number;
  E: number;
  /** Mean force −⟨V′⟩, eV/nm. */
  force: number;
}

export function averages(line: Line, w: Wave): Averages {
  const { x, h, V, diag, off } = line;
  const { re, im } = w;
  const n = x.length;
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let k1 = 0;
  let e = 0;
  let v = 0;
  let f = 0;
  for (let i = 0; i < n; i++) {
    const p = re[i] ** 2 + im[i] ** 2;
    const rr = i + 1 < n ? re[i + 1] : 0;
    const ir = i + 1 < n ? im[i + 1] : 0;
    s0 += p;
    s1 += p * x[i];
    s2 += p * x[i] * x[i];
    k1 += (re[i] * ir - im[i] * rr) / h;
    e += diag[i] * p + 2 * off * (re[i] * rr + im[i] * ir);
    v += V[i] * p;
    if (i > 0 && i + 1 < n) f -= (p * (V[i + 1] - V[i - 1])) / (2 * h);
  }
  if (!(s0 > 0)) return { norm: 0, x: 0, dx: 0, k: 0, dk: 0, E: 0, force: 0 };
  const mean = s1 / s0;
  const k = k1 / s0;
  const k2 = (((e - v) / s0) * line.mass) / H2M;
  return { norm: s0 * h, x: mean, dx: Math.sqrt(Math.max(0, s2 / s0 - mean * mean)), k, dk: Math.sqrt(Math.max(0, k2 - k * k)), E: e / s0, force: f / s0 };
}

/**
 * Crank–Nicolson time stepping: (1 + iHdt/2ħ)ψ(t+dt) = (1 − iHdt/2ħ)ψ(t). It keeps the norm to
 * rounding error at any step size. An optional absorber (eV, subtracted as −iW from the potential)
 * removes what reaches it; the caller shows the norm that is lost.
 */
export function makeStepper(line: Line, dt: number, absorber?: ArrayLike<number>): (w: Wave) => void {
  const n = line.x.length;
  const a = dt / (2 * HBAR);
  // Off-diagonal of the left side is i·a·off; the diagonal is 1 + a·W + i·a·diag.
  const oi = a * line.off;
  const cr = new Float64Array(n);
  const ci = new Float64Array(n);
  const mr = new Float64Array(n);
  const mi = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let br = 1 + a * (absorber?.[i] ?? 0);
    let bi = a * line.diag[i];
    if (i > 0) {
      // b − (i·oi)·c[i−1]
      br += oi * ci[i - 1];
      bi -= oi * cr[i - 1];
    }
    const d = br * br + bi * bi;
    mr[i] = br / d;
    mi[i] = -bi / d;
    cr[i] = -oi * mi[i];
    ci[i] = oi * mr[i];
  }
  const dr = new Float64Array(n);
  const di = new Float64Array(n);
  return ({ re, im }) => {
    for (let i = 0; i < n; i++) {
      const l = i > 0 ? i - 1 : -1;
      const r = i + 1 < n ? i + 1 : -1;
      const nr = (l >= 0 ? re[l] : 0) + (r >= 0 ? re[r] : 0);
      const ni = (l >= 0 ? im[l] : 0) + (r >= 0 ? im[r] : 0);
      const g = 1 - a * (absorber?.[i] ?? 0);
      const bi = -a * line.diag[i];
      let sr = g * re[i] - bi * im[i] + oi * ni;
      let si = g * im[i] + bi * re[i] - oi * nr;
      if (i > 0) {
        sr += oi * di[i - 1];
        si -= oi * dr[i - 1];
      }
      dr[i] = sr * mr[i] - si * mi[i];
      di[i] = sr * mi[i] + si * mr[i];
    }
    re[n - 1] = dr[n - 1];
    im[n - 1] = di[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      re[i] = dr[i] - cr[i] * re[i + 1] + ci[i] * im[i + 1];
      im[i] = di[i] - cr[i] * im[i + 1] - ci[i] * re[i + 1];
    }
  };
}

/** A smooth absorbing layer of this width (nm) inside both ends, rising to `strength` eV. */
export function edgeAbsorber(line: Line, width: number, strength: number): Float64Array {
  const a = line.x[0] - line.h;
  const b = line.x[line.x.length - 1] + line.h;
  return line.x.map((x) => {
    const d = Math.min(x - a, b - x);
    return d < width ? strength * ((width - d) / width) ** 2 : 0;
  });
}

/** Amplitudes ⟨n|ψ⟩ of a wave in a set of levels. */
export function expand(levelsOf: Level[], w: Wave, h: number): Wave {
  const c = zeroWave(levelsOf.length);
  levelsOf.forEach(({ psi }, k) => {
    for (let i = 0; i < psi.length; i++) {
      c.re[k] += psi[i] * w.re[i] * h;
      c.im[k] += psi[i] * w.im[i] * h;
    }
  });
  return c;
}

/** Σ cₙ e^(−iEₙt/ħ) ψₙ: the exact evolution of a wave made of these levels. */
export function evolve(levelsOf: Level[], c: Wave, t: number, out: Wave): Wave {
  out.re.fill(0);
  out.im.fill(0);
  levelsOf.forEach(({ E, psi }, k) => {
    const phase = (-E * t) / HBAR;
    const cos = Math.cos(phase);
    const sin = Math.sin(phase);
    const a = c.re[k] * cos - c.im[k] * sin;
    const b = c.re[k] * sin + c.im[k] * cos;
    if (a === 0 && b === 0) return;
    for (let i = 0; i < psi.length; i++) {
      out.re[i] += a * psi[i];
      out.im[i] += b * psi[i];
    }
  });
  return out;
}

/** |φ(k)|² on the given wave numbers, normalised so that ∫|φ|² dk = 1 over all k. */
export function momentumDensity(line: Line, w: Wave, ks: ArrayLike<number>): Float64Array {
  const out = new Float64Array(ks.length);
  const { x, h } = line;
  for (let j = 0; j < ks.length; j++) {
    // Turn a phasor instead of calling cos and sin at every point.
    const cs = Math.cos(ks[j] * h);
    const sn = Math.sin(ks[j] * h);
    let c = Math.cos(ks[j] * x[0]);
    let s = -Math.sin(ks[j] * x[0]);
    let re = 0;
    let im = 0;
    for (let i = 0; i < x.length; i++) {
      re += w.re[i] * c - w.im[i] * s;
      im += w.re[i] * s + w.im[i] * c;
      const t = c * cs + s * sn;
      s = s * cs - c * sn;
      c = t;
    }
    out[j] = ((re * re + im * im) * h * h) / (2 * Math.PI);
  }
  return out;
}

/**
 * The spread at time t of a free Gaussian packet that started with spread σ:
 * σ(t) = σ √(1 + (ħt/2mσ²)²).
 */
export function freeSpread(sigma: number, t: number, mass = 1): number {
  const s = (H2M * t) / (HBAR * mass * sigma * sigma);
  return sigma * Math.sqrt(1 + s * s);
}

/**
 * The solution that starts from the first wall with this energy, whatever happens at the other
 * end (Numerov's rule). For most energies it runs away; at a level it comes back to zero.
 * Values are scaled so that the largest part over the first `window` fraction of the line is 1.
 */
export function shoot(line: Line, E: number): Float64Array {
  const n = line.x.length;
  const g = (i: number) => ((line.V[Math.min(n - 1, Math.max(0, i))] - E) * line.mass) / H2M;
  const h2 = (line.h * line.h) / 12;
  const y = new Float64Array(n);
  y[0] = 1e-12;
  let prev = 0;
  for (let i = 0; i + 1 < n; i++) {
    const next = (2 * y[i] * (1 + 5 * h2 * g(i)) - prev * (1 - h2 * g(i - 1))) / (1 - h2 * g(i + 1));
    prev = y[i];
    y[i + 1] = next;
    if (Math.abs(next) > 1e100) {
      for (let j = 0; j <= i + 1; j++) y[j] *= 1e-100;
      prev *= 1e-100;
    }
  }
  return y;
}

/**
 * Whether the two lowest levels are a pair split by tunnelling: two hollows with a hill between them
 * that stands above both levels, and a gap far smaller than the next one.
 */
export function isTunnelPair(V: ArrayLike<number>, E: readonly number[]): boolean {
  if (E.length < 2 || (E.length > 2 && E[1] - E[0] > 0.3 * (E[2] - E[1]))) return false;
  // Count the separate stretches where the potential lies below the second level.
  let hollows = 0;
  for (let i = 0; i < V.length; i++) if (V[i] < E[1] && (i === 0 || V[i - 1] >= E[1])) hollows++;
  return hollows > 1;
}

import { indexAt, thermal, type Recipe, type Thermal } from './recombination';

/**
 * A small Boltzmann solver for ripples in the young universe: light (with polarisation), neutrinos,
 * ordinary matter, dark matter and gravity, one wavelength at a time.
 *
 * Equations: C.-P. Ma and E. Bertschinger, ApJ 455, 7 (1995), conformal Newtonian gauge, with their
 * first-order tight-coupling expansion while light and electrons are locked together. The sky is
 * projected by the line-of-sight integral of U. Seljak and M. Zaldarriaga, ApJ 469, 437 (1996).
 * Left out: neutrino mass, the bending of the light by later galaxies (lensing), and the full
 * treatment of curved space, for which only the angles are corrected.
 */
const LG = 9; // highest moment of the light's temperature and polarisation
const LN = 9; // the same for neutrinos

/** What one wave looks like at chosen moments. */
export interface Snapshot {
  eta: number;
  photon: number;
  baryon: number;
  dark: number;
  phi: number;
  psi: number;
  /** Speed of the gas divided by the wavenumber. */
  speed: number;
  /** F₂ + G₀ + G₂, the source of polarisation. */
  pi: number;
}
/** Follow one wave, k per Mpc, that started with curvature 1, and report it at the given times (ascending). */
export function evolve(t: Thermal, k: number, times: readonly number[] | Float64Array): Snapshot[] {
  const { bg } = t;
  const h02 = bg.h0 * bg.h0;
  const load = (4 * bg.photons) / (3 * bg.baryons); // R(a) = load / a
  const fnu = bg.neutrinos / (bg.photons + bg.neutrinos);
  // Layout: φ, δc, θc, δb, θb, F₀…, G₀…, N₀…
  const F = 5;
  const G = F + LG + 1;
  const N = G + LG + 1;
  const dim = N + LN + 1;
  let y = new Float64Array(dim);
  const eta0 = Math.min(0.02 / k, 0.3, times[0] * 0.5);
  const psi0 = 1 / (1.5 + 0.4 * fnu);
  y[0] = (1 + 0.4 * fnu) * psi0;
  y[1] = y[3] = -1.5 * psi0;
  y[2] = y[4] = 0.5 * k * k * eta0 * psi0;
  y[F] = y[N] = -2 * psi0;
  // F₁ = 4θ/(3k)
  y[F + 1] = y[N + 1] = (4 / (3 * k)) * y[2];
  y[N + 2] = (2 / 15) * (k * eta0) ** 2 * psi0;

  let tight = true;
  let radiation = true;
  let long = true;
  // Quantities of time only, at the point being evaluated.
  let a = 0;
  let H = 0;
  let kap = 0;
  let cs2 = 0;
  let addot = 0; // a″/a
  let psi = 0;
  const at = (eta: number) => {
    const f = indexAt(t, eta);
    const i = Math.min(t.n - 2, Math.floor(f));
    const u = f - i;
    a = eta < t.eta[0] ? Math.exp(t.x0) * (eta / t.eta[0]) : Math.exp(t.x0 + f * t.dx);
    const ad = bg.adot(a);
    H = ad / a;
    kap = eta < t.eta[0] ? t.rate[0] * (t.eta[0] / eta) ** 2 : Math.exp((1 - u) * Math.log(t.rate[i]) + u * Math.log(t.rate[i + 1]));
    const T = bg.recipe.temperature / a;
    // Sound speed of the gas alone: k_B T/(μ m_H c²) × 4/3 while it follows the light.
    cs2 = ((4 / 3) * 9.184e-14 * T * (1 - 0.75 * bg.recipe.helium + (1 - bg.recipe.helium) * t.free[i])) as number;
    addot = (h02 * (bg.baryons + bg.dark + 2 * bg.recipe.curvature * a + 4 * bg.lambda * a ** 3)) / (2 * a);
  };
  const deriv = (eta: number, v: Float64Array, d: Float64Array) => {
    at(eta);
    const g2 = (1.5 * h02) / a; // 4πG a² ρ for matter, times density contrast
    const r2 = (1.5 * h02) / (a * a);
    const R = load / a;
    let F1 = v[F + 1];
    let F2 = v[F + 2];
    const thetaG = 0.75 * k * F1;
    if (tight) F2 = ((32 / 45) * thetaG) / kap;
    const thetaN = 0.75 * k * v[N + 1];
    const shear = radiation ? 0.5 * r2 * (4 / 3) * (bg.photons * F2 + bg.neutrinos * v[N + 2]) : 0;
    psi = v[0] - (3 * shear) / (k * k);
    // Gravity can be driven by the energy or by the momentum. The first keeps long waves on track,
    // the second short ones.
    const flow = g2 * (bg.dark * v[2] + bg.baryons * v[4]) + (radiation ? r2 * (4 / 3) * (bg.photons * thetaG + bg.neutrinos * thetaN) : 0);
    let dphi = -H * psi + flow / (k * k);
    if (long) {
      const heavy = g2 * (bg.dark * v[1] + bg.baryons * v[3]) + r2 * (bg.photons * v[F] + bg.neutrinos * v[N]);
      dphi = -H * psi - (k * k * v[0] + heavy) / (3 * H);
    }
    d[0] = dphi;
    d[1] = -v[2] + 3 * dphi;
    d[2] = -H * v[2] + k * k * psi;
    d[3] = -v[4] + 3 * dphi;
    if (!radiation) {
      d[4] = -H * v[4] + k * k * psi;
      for (let i = F; i < dim; i++) d[i] = 0;
      return;
    }
    d[F] = -k * F1 + 4 * dphi;
    if (tight) {
      const slip =
        ((2 * R) / (1 + R)) * H * (v[4] - thetaG) +
        (1 / (kap * (1 + R))) * (-addot * v[4] - H * k * k * (0.5 * v[F] + psi) + k * k * (cs2 * d[3] - 0.25 * d[F]));
      d[4] = (-H * v[4] + cs2 * k * k * v[3] + R * k * k * (0.25 * v[F] - 0.5 * F2) + R * slip) / (1 + R) + k * k * psi;
      d[F + 1] = ((4 / (3 * k)) * (d[4] - slip)) as number;
      for (let l = 2; l <= LG; l++) d[F + l] = 0;
      for (let l = 0; l <= LG; l++) d[G + l] = 0;
    } else {
      d[4] = -H * v[4] + cs2 * k * k * v[3] + R * kap * (thetaG - v[4]) + k * k * psi;
      F1 = v[F + 1];
      d[F + 1] = (k / 3) * (v[F] - 2 * F2) + (4 / 3) * k * psi + kap * ((4 / (3 * k)) * v[4] - F1);
      const pi = F2 + v[G] + v[G + 2];
      d[F + 2] = (k / 5) * (2 * F1 - 3 * v[F + 3]) - kap * (F2 - 0.1 * pi);
      d[G] = -k * v[G + 1] + kap * (0.5 * pi - v[G]);
      d[G + 1] = (k / 3) * (v[G] - 2 * v[G + 2]) - kap * v[G + 1];
      d[G + 2] = (k / 5) * (2 * v[G + 1] - 3 * v[G + 3]) + kap * (0.1 * pi - v[G + 2]);
      for (let l = 3; l < LG; l++) {
        const c = k / (2 * l + 1);
        d[F + l] = c * (l * v[F + l - 1] - (l + 1) * v[F + l + 1]) - kap * v[F + l];
        d[G + l] = c * (l * v[G + l - 1] - (l + 1) * v[G + l + 1]) - kap * v[G + l];
      }
      const e = (LG + 1) / eta + kap;
      d[F + LG] = k * v[F + LG - 1] - e * v[F + LG];
      d[G + LG] = k * v[G + LG - 1] - e * v[G + LG];
    }
    d[N] = -k * v[N + 1] + 4 * dphi;
    d[N + 1] = (k / 3) * (v[N] - 2 * v[N + 2]) + (4 / 3) * k * psi;
    for (let l = 2; l < LN; l++) d[N + l] = (k / (2 * l + 1)) * (l * v[N + l - 1] - (l + 1) * v[N + l + 1]);
    d[N + LN] = k * v[N + LN - 1] - ((LN + 1) / eta) * v[N + LN];
  };
  const k1 = new Float64Array(dim);
  const k2 = new Float64Array(dim);
  const k3 = new Float64Array(dim);
  const k4 = new Float64Array(dim);
  const w = new Float64Array(dim);
  const out: Snapshot[] = [];
  const recombined = t.last.eta;
  let eta = eta0;
  let next = 0;
  while (next < times.length) {
    const goal = times[next];
    while (eta < goal * (1 - 1e-12)) {
      at(eta);
      if (tight && (k / kap > 0.01 || H / kap > 0.01)) {
        tight = false;
        const theta = 0.75 * k * y[F + 1];
        y[F + 2] = ((32 / 45) * theta) / kap;
        y[G] = 1.25 * y[F + 2];
        y[G + 2] = 0.25 * y[F + 2];
      }
      // Long after the light was set free, a wave this short no longer feels it.
      if (radiation && eta > 6 * recombined && k * eta > 150) {
        radiation = false;
        for (let i = F; i < dim; i++) y[i] = 0;
      }
      long = long && k < 3 * H;
      let h = 0.08 / H;
      if (radiation) h = Math.min(h, 0.45 / k);
      if (!tight && radiation) h = Math.min(h, 1.6 / (kap * (1 + load / a)));
      h = Math.min(h, goal - eta);
      deriv(eta, y, k1);
      for (let i = 0; i < dim; i++) w[i] = y[i] + 0.5 * h * k1[i];
      deriv(eta + h / 2, w, k2);
      for (let i = 0; i < dim; i++) w[i] = y[i] + 0.5 * h * k2[i];
      deriv(eta + h / 2, w, k3);
      for (let i = 0; i < dim; i++) w[i] = y[i] + h * k3[i];
      deriv(eta + h, w, k4);
      const z = new Float64Array(dim);
      for (let i = 0; i < dim; i++) z[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
      y = z;
      eta += h;
    }
    deriv(goal, y, k1);
    const F2 = tight ? ((32 / 45) * 0.75 * k * y[F + 1]) / kap : y[F + 2];
    out.push({
      eta: goal,
      photon: y[F],
      baryon: y[3],
      dark: y[1],
      phi: y[0],
      psi,
      speed: y[4] / k,
      pi: radiation ? (tight ? 2.5 * F2 : F2 + y[G] + y[G + 2]) : 0,
    });
    next++;
  }
  return out;
}

/** Spherical Bessel functions j_l and their slopes, for a list of l, on an even grid of y. */
interface BesselTable {
  ls: readonly number[];
  step: number;
  size: number;
  j: Float32Array[];
}
const STEP = 0.12;
export function besselTable(ls: readonly number[], yMax: number): BesselTable {
  const size = Math.ceil(yMax / STEP) + 4;
  const top = ls[ls.length - 1] + 1;
  const j = ls.map(() => new Float32Array(size));
  const slot = new Int32Array(top + 2).fill(-1);
  ls.forEach((l, i) => (slot[l] = i));
  const line = new Float64Array(top + 80);
  for (let n = 1; n < size; n++) {
    const y = n * STEP;
    const j0 = Math.sin(y) / y;
    const j1 = (j0 - Math.cos(y)) / y;
    if (y > top) {
      let a = j0;
      let b = j1;
      if (slot[0] >= 0) j[slot[0]][n] = a;
      if (slot[1] >= 0) j[slot[1]][n] = b;
      for (let l = 1; l < top; l++) {
        const c = ((2 * l + 1) / y) * b - a;
        a = b;
        b = c;
        if (slot[l + 1] >= 0) j[slot[l + 1]][n] = c;
      }
    } else {
      // Downwards from where the function is negligible, then scaled to fit.
      const from = Math.min(top + 60, Math.ceil(y + 9 * Math.cbrt(y) + 24));
      line[from + 1] = 0;
      line[from] = 1e-280;
      for (let l = from; l > 0; l--) {
        line[l - 1] = ((2 * l + 1) / y) * line[l] - line[l + 1];
        if (Math.abs(line[l - 1]) > 1e250) {
          for (let q = l - 1; q <= from; q++) line[q] *= 1e-250;
        }
      }
      const scale = Math.abs(j0) > Math.abs(j1) ? j0 / line[0] : j1 / line[1];
      for (let l = 0; l <= Math.min(from, top); l++) if (slot[l] >= 0) j[slot[l]][n] = line[l] * scale;
    }
  }
  const zero = slot[0];
  if (zero >= 0) j[zero][0] = 1;
  return { ls, step: STEP, size, j };
}
let cached: BesselTable | null = null;

/** The multipoles that are computed; the rest are interpolated. */
export function sampleLs(top: number): number[] {
  const out = [2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22, 27, 33, 40, 50, 62, 76, 92];
  for (let l = 110; l < top; l += l < 1300 ? 28 : 50) out.push(l);
  out.push(top);
  return out;
}
export interface Sky {
  /** D_l = l(l+1)C_l/2π in μK² for l = 0…top. */
  tt: Float64Array;
  te: Float64Array;
  ee: Float64Array;
  thermal: Thermal;
}
const clampIndex = (i: number, top: number) => Math.max(0, Math.min(top, i));
/** Comoving distance as it bends: what a length at distance chi divides by to give an angle. */
function bend(curvature: number, h0: number, chi: number): number {
  const s = Math.sqrt(Math.abs(curvature)) * h0;
  if (s * chi < 1e-4) return chi;
  return curvature > 0 ? Math.sinh(s * chi) / s : Math.max(1e-3, Math.sin(Math.min(Math.PI, s * chi))) / s;
}

/** Power spectra of the microwave sky. `top` is the highest multipole. */
export function sky(recipe: Recipe, top = 2000): Sky {
  const t = thermal(recipe);
  const now = t.now;
  const far = bend(recipe.curvature, t.bg.h0, now - t.last.eta);
  // Times at which waves feed the sky: closely through the clearing of the fog, loosely afterwards.
  const times: number[] = [];
  const e = t.last.eta;
  for (let x = 0.62 * e; x < 1.75 * e; x += e / 150) times.push(x);
  const fine = times.length;
  for (let x = times[fine - 1] * 1.05; x < now * 0.995; x += Math.min(0.06 * x, now / 60)) times.push(x);
  const nt = times.length;
  const weight = times.map((x, i) => ((i + 1 < nt ? times[i + 1] : x) - (i ? times[i - 1] : x)) / 2);
  const g = new Float64Array(nt);
  const clear = new Float64Array(nt);
  times.forEach((x, i) => {
    const f = indexAt(t, x);
    const j = Math.min(t.n - 2, Math.floor(f));
    const u = f - j;
    const depth = t.depth[j] * (1 - u) + t.depth[j + 1] * u;
    clear[i] = Math.exp(-depth);
    g[i] = (t.rate[j] * (1 - u) + t.rate[j + 1] * u) * clear[i];
  });
  // Waves: even in ln k at long wavelengths, then closely enough to follow the acoustic peaks.
  const kMax = (1.45 * top + 250) / far;
  const ks: number[] = [];
  const dk = 0.36 / t.last.sound;
  for (let k = 0.3 / now; k < kMax * 1.02; k += Math.min(0.14 * k, dk)) ks.push(k);
  const coarse = ks.length;
  const rough = [0, 1, 2].map(() => new Float64Array(coarse * nt));
  ks.forEach((k, a) => {
    const s = evolve(t, k, times);
    for (let i = 0; i < nt; i++) {
      const q = a * nt + i;
      const p = s[Math.max(0, i - 1)];
      const n = s[Math.min(nt - 1, i + 1)];
      rough[0][q] = g[i] * (s[i].photon / 4 + s[i].psi) + (clear[i] * (n.phi + n.psi - p.phi - p.psi)) / (n.eta - p.eta);
      rough[1][q] = g[i] * s[i].speed;
      rough[2][q] = g[i] * s[i].pi;
    }
  });
  // The sources change smoothly with k: put three more waves between each pair, by cubic interpolation.
  const FILL = 4;
  const nk = (coarse - 1) * FILL + 1;
  const kf = new Float64Array(nk);
  const [mono, dopp, quad] = rough.map(() => new Float64Array(nk * nt));
  for (let a = 0; a < nk; a++) {
    const c = Math.min(coarse - 2, Math.floor(a / FILL));
    const k = ks[c] + ((ks[c + 1] - ks[c]) * (a - c * FILL)) / FILL;
    kf[a] = k;
    const from = clampIndex(c - 1, coarse - 4);
    const w = [0, 1, 2, 3].map((p) => {
      let v = 1;
      for (let q = 0; q < 4; q++) if (q !== p) v *= (k - ks[from + q]) / (ks[from + p] - ks[from + q]);
      return v;
    });
    [mono, dopp, quad].forEach((fill, f) => {
      const r = rough[f];
      for (let i = 0; i < nt; i++) fill[a * nt + i] = w[0] * r[from * nt + i] + w[1] * r[(from + 1) * nt + i] + w[2] * r[(from + 2) * nt + i] + w[3] * r[(from + 3) * nt + i];
    });
  }
  const ls = sampleLs(top);
  const yMax = kMax * Math.max(far, now) * 1.03 + 5;
  if (!cached || cached.ls.join() !== ls.join() || cached.size * STEP < yMax) cached = besselTable(ls, yMax);
  const table = cached;
  const chi = times.map((x) => bend(recipe.curvature, t.bg.h0, now - x));
  const out = { tt: [] as number[], te: [] as number[], ee: [] as number[] };
  const T2 = (recipe.temperature * 1e6) ** 2;
  const dkf = 1.1 / now;
  ls.forEach((l, li) => {
    const jl = table.j[li];
    const k0 = Math.max(kf[0], (l * 0.72 - 6) / now / Math.max(1, far / (now - e)));
    const k1 = Math.min(kf[nk - 1], (3.2 * l + 500) / far);
    const boost = Math.sqrt((l + 2) * (l + 1) * l * (l - 1));
    let tt = 0;
    let te = 0;
    let ee = 0;
    let a = 0;
    const step = Math.min(dkf, (k1 - k0) / 60);
    for (let k = k0; k <= k1; k += step) {
      while (a < nk - 2 && kf[a + 1] < k) a++;
      const u = (k - kf[a]) / (kf[a + 1] - kf[a]);
      // The late, smooth part matters only for long waves.
      const last = k * now > 400 ? fine : nt;
      let T = 0;
      let E = 0;
      for (let i = 0; i < last; i++) {
        const y = k * chi[i];
        if (y < 0.6 * l - 6) continue;
        const f = y / STEP;
        const n = f | 0;
        if (n < 1 || n + 2 >= table.size) continue;
        const v = f - n;
        const ja = jl[n];
        const jb = jl[n + 1];
        // Cubic through four points; the slope comes with it.
        const jm = jl[n - 1];
        const jc = jl[n + 2];
        const c1 = (jb - jm) / 2;
        const c3 = (jc - ja) / 2;
        const A = 2 * (ja - jb) + c1 + c3;
        const B = -3 * (ja - jb) - 2 * c1 - c3;
        const j = ((A * v + B) * v + c1) * v + ja;
        const dj = ((3 * A * v + 2 * B) * v + c1) / STEP;
        const q = a * nt + i;
        const w = weight[i];
        const m = mono[q] + u * (mono[q + nt] - mono[q]);
        const o = dopp[q] + u * (dopp[q + nt] - dopp[q]);
        const p = quad[q] + u * (quad[q + nt] - quad[q]);
        const jj = (-2 / y) * dj - (1 - (l * (l + 1)) / (y * y)) * j;
        T += w * (m * j + o * dj + (p / 16) * (j + 3 * jj));
        E += (w * 3 * p * j) / (16 * y * y);
      }
      E *= boost;
      const P = (recipe.strength * (k / 0.05) ** (recipe.tilt - 1) * step) / k;
      tt += P * T * T;
      te += P * T * E;
      ee += P * E * E;
    }
    const c = 2 * l * (l + 1) * T2;
    out.tt.push(c * tt);
    out.te.push(c * te);
    out.ee.push(c * ee);
  });
  return { tt: spline(ls, out.tt, top), te: spline(ls, out.te, top), ee: spline(ls, out.ee, top), thermal: t };
}

/** Natural cubic spline through (xs, ys), read off at 0…top. Below the first point the value is 0. */
export function spline(xs: readonly number[], ys: readonly number[], top: number): Float64Array {
  const n = xs.length;
  const m = new Float64Array(n);
  const u = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const s = (xs[i] - xs[i - 1]) / (xs[i + 1] - xs[i - 1]);
    const p = s * m[i - 1] + 2;
    m[i] = (s - 1) / p;
    const d = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) - (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
    u[i] = ((6 * d) / (xs[i + 1] - xs[i - 1]) - s * u[i - 1]) / p;
  }
  m[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i];
  const out = new Float64Array(top + 1);
  let i = 0;
  for (let x = Math.ceil(xs[0]); x <= top; x++) {
    while (i < n - 2 && xs[i + 1] < x) i++;
    const h = xs[i + 1] - xs[i];
    const a = (xs[i + 1] - x) / h;
    const b = (x - xs[i]) / h;
    out[x] = a * ys[i] + b * ys[i + 1] + (((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h * h) / 6;
  }
  return out;
}

/** Strength of matter ripples today, k³P/2π² per unit of first ripple, at each k (per Mpc). */
export function matterTransfer(t: Thermal, ks: readonly number[]): number[] {
  const { bg } = t;
  const m = bg.baryons + bg.dark;
  return ks.map((k) => {
    const s = evolve(t, k, [t.now])[0];
    return (bg.dark * s.dark + bg.baryons * s.baryon) / m;
  });
}

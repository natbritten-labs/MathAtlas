import { UNION3_INVERSE_COVARIANCE, UNION3_MU, UNION3_Z } from './data/union3';
import { DESI_DR2, CMB_ANGLE } from './data/desi-dr2';

/** An expanding universe: densities today as fractions of the critical density. */
export interface Universe {
  matter: number;
  radiation: number;
  dark: number;
  /** Dark energy's pressure over density today, and how fast it changes with the scale factor: w(a) = w0 + wa(1 − a). */
  w0: number;
  wa: number;
  /** Hubble constant, km/s/Mpc. */
  h0: number;
}
export const STANDARD: Universe = { matter: 0.315, radiation: 9.2e-5, dark: 0.6849, w0: -1, wa: 0, h0: 67.4 };
/** 1/H0 in billions of years, and c/H0 in billions of light-years (the same number). */
export const hubbleTime = (h0: number) => 977.792 / h0;
export const curvatureOf = (u: Universe) => 1 - u.matter - u.radiation - u.dark;

const darkDensity = (u: Universe, a: number) => a ** (-3 * (1 + u.w0 + u.wa)) * Math.exp(-3 * u.wa * (1 - a));
/** (H/H0)² at scale factor a. Negative means the universe never has this size. */
export function expansion2(u: Universe, a: number): number {
  return u.radiation / a ** 4 + u.matter / a ** 3 + curvatureOf(u) / (a * a) + u.dark * darkDensity(u, a);
}
/** ä/(aH0²) at scale factor a: gravity from density plus three times pressure. */
export function acceleration(u: Universe, a: number): number {
  const w = u.w0 + u.wa * (1 - a);
  return -u.radiation / a ** 4 - u.matter / (2 * a ** 3) - (u.dark * (1 + 3 * w) * darkDensity(u, a)) / 2;
}

export interface History {
  /** Time from now in units of 1/H0, and scale factor. */
  points: { t: number; a: number }[];
  beginning: 'bang' | 'bounce' | 'long ago';
  ending: 'crunch' | 'forever' | 'rip';
  /** Age now in units of 1/H0 (NaN without a beginning). */
  age: number;
  /** Time left before a crunch or rip, in 1/H0. */
  left: number;
}
/** Integrate ä both ways from today, when a = 1 and ȧ = 1. */
export function history(u: Universe, reach = 4): History {
  const f = (a: number) => a * acceleration(u, a);
  const run = (dir: 1 | -1) => {
    const out: { t: number; a: number }[] = [];
    let a = 1;
    let v = dir;
    let t = 0;
    let end: 'zero' | 'far' | 'huge' = 'far';
    for (let i = 0; i < 60000; i++) {
      // Steps are a small share of the time the universe is changing on.
      const rate = Math.max(Math.abs(v / a), Math.sqrt(Math.abs(f(a) / a)), 0.05);
      const h = Math.min(0.004 / rate, 0.02);
      const k1a = v;
      const k1v = f(a);
      const k2a = v + (h / 2) * k1v;
      const k2v = f(Math.max(1e-9, a + (h / 2) * k1a));
      const k3a = v + (h / 2) * k2v;
      const k3v = f(Math.max(1e-9, a + (h / 2) * k2a));
      const k4a = v + h * k3v;
      const k4v = f(Math.max(1e-9, a + h * k3a));
      a += (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      t += h;
      if (!(a > 2e-3)) {
        // What is left of the way to zero takes about a/|v| or less.
        t += Math.max(0, a) / Math.max(1, Math.abs(v)) / 2;
        out.push({ t: dir * t, a: 0 });
        end = 'zero';
        break;
      }
      out.push({ t: dir * t, a });
      if (a > 200) {
        end = 'huge';
        break;
      }
      if (t >= reach) break;
    }
    return { out, end, t };
  };
  const past = run(-1);
  const future = run(1);
  let turned = false;
  for (let i = 1; i < past.out.length; i++) if (past.out[i].a > past.out[i - 1].a) turned = true;
  const beginning = past.end === 'zero' ? 'bang' : turned ? 'bounce' : 'long ago';
  const phantom = u.dark > 0 && u.w0 + u.wa * (1 - 50) < -1.0001 && future.end === 'huge';
  // Past a = 200 a phantom universe reaches infinity in the time ∫ da/(a H).
  const ripIn = phantom ? future.t + tail(u, future.out[future.out.length - 1].a) : NaN;
  const ending = future.end === 'zero' ? 'crunch' : phantom && Number.isFinite(ripIn) ? 'rip' : 'forever';
  return {
    points: [...past.out.reverse(), { t: 0, a: 1 }, ...future.out],
    beginning,
    ending,
    age: past.end === 'zero' ? past.t : NaN,
    left: ending === 'crunch' ? future.t : ending === 'rip' ? ripIn : Infinity,
  };
}
function tail(u: Universe, a: number): number {
  const p = -3 * (1 + u.w0 + u.wa * (1 - a));
  return p > 0 ? 2 / (p * Math.sqrt(Math.max(1e-12, expansion2(u, a)))) : Infinity;
}

/** ∫₀^z dz/E(z) at each of the given redshifts (ascending), by Simpson's rule on ln(1+z). */
export function comoving(u: Universe, zs: readonly number[]): number[] {
  const out: number[] = [];
  let x = 0;
  let sum = 0;
  const f = (q: number) => Math.exp(q) / Math.sqrt(Math.max(1e-12, expansion2(u, Math.exp(-q))));
  for (const z of zs) {
    const end = Math.log1p(z);
    const n = 2 * Math.max(1, Math.ceil((end - x) / 0.06));
    const h = (end - x) / n;
    if (h > 0) {
      let s = f(x) + f(end);
      for (let k = 1; k < n; k++) s += f(x + k * h) * (k % 2 ? 4 : 2);
      sum += (s * h) / 3;
    }
    x = end;
    out.push(sum);
  }
  return out;
}
/** Bend a comoving distance (units c/H0) by the curvature of space: the "transverse" distance. */
export function transverse(u: Universe, chi: number): number {
  const k = curvatureOf(u);
  if (Math.abs(k) < 1e-9) return chi;
  const s = Math.sqrt(Math.abs(k));
  // A universe that never had this size gives an endless distance; keep it a number.
  return k > 0 ? Math.sinh(Math.min(300, s * chi)) / s : Math.sin(s * chi) / s;
}
/** Distance modulus up to a constant: 5 log₁₀[(1+z) D]. */
export function dimming(u: Universe, zs: readonly number[]): number[] {
  return comoving(u, zs).map((chi, i) => 5 * Math.log10((1 + zs[i]) * Math.abs(transverse(u, chi)) + 1e-12));
}

/** Union3's inverse covariance as a full symmetric matrix. */
const INVERSE = (() => {
  const n = UNION3_Z.length;
  const m = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) m[i][j] = m[j][i] = UNION3_INVERSE_COVARIANCE[k++];
  return m;
})();
/** χ² of the supernovae, with their unknown overall brightness fitted out. Also returns that offset. */
export function supernovaChi2(u: Universe): { chi2: number; offset: number } {
  const model = dimming(u, UNION3_Z);
  let A = 0;
  let B = 0;
  let D = 0;
  for (let i = 0; i < model.length; i++) {
    for (let j = 0; j < model.length; j++) {
      const w = INVERSE[i][j];
      const ri = UNION3_MU[i] - model[i];
      A += ri * w * (UNION3_MU[j] - model[j]);
      B += ri * w;
      D += w;
    }
  }
  return { chi2: A - (B * B) / D, offset: B / D };
}

/**
 * χ² of DESI's 13 distances, and optionally the angular size of the spots in the microwave
 * background, with one unknown overall length (c/H0 over the sound horizon) fitted out.
 */
export function rulerChi2(u: Universe, withCmb = false): { chi2: number; scale: number } {
  const zs = DESI_DR2.map((d) => d.z);
  const chi = comoving(u, withCmb ? [...zs, CMB_ANGLE.z] : zs);
  const model = DESI_DR2.map((d, i) => {
    const m = transverse(u, chi[i]);
    const h = 1 / Math.sqrt(Math.max(1e-12, expansion2(u, 1 / (1 + d.z))));
    return d.kind === 'DM' ? m : d.kind === 'DH' ? h : Math.cbrt(d.z * m * m * h);
  });
  let A = 0;
  let B = 0;
  let D = 0;
  const pair = (d: number, m: number, w: number, d2 = d, m2 = m) => {
    A += d * w * d2;
    B += (w * (d * m2 + d2 * m)) / 2;
    D += m * w * m2;
  };
  for (let i = 0; i < DESI_DR2.length; i++) {
    const a = DESI_DR2[i];
    // Neighbours measured at the same redshift are correlated in pairs.
    if (a.partner === undefined) pair(a.value, model[i], 1 / a.variance);
    else if (a.partner > i) {
      const b = DESI_DR2[a.partner];
      const det = a.variance * b.variance - a.covariance! ** 2;
      pair(a.value, model[i], b.variance / det);
      pair(b.value, model[a.partner], a.variance / det);
      pair(a.value, model[i], (-2 * a.covariance!) / det, b.value, model[a.partner]);
    }
  }
  if (withCmb) pair(CMB_ANGLE.value, transverse(u, chi[chi.length - 1]), 1 / CMB_ANGLE.error ** 2);
  return { chi2: A - (B * B) / D, scale: B / D };
}

export interface Evidence {
  supernovae: boolean;
  rulers: boolean;
  cmb: boolean;
}
export const totalChi2 = (u: Universe, e: Evidence) => (e.supernovae ? supernovaChi2(u).chi2 : 0) + (e.rulers ? rulerChi2(u, e.cmb).chi2 : 0);

/** A flat universe with the given matter share and dark energy. */
export const flat = (matter: number, w0 = -1, wa = 0): Universe => ({ matter, radiation: 9.2e-5, dark: 1 - matter - 9.2e-5, w0, wa, h0: 67.4 });
/** Best matter share for this dark energy (golden-section search). */
export function profileMatter(w0: number, wa: number, e: Evidence): { matter: number; chi2: number } {
  const f = (m: number) => totalChi2(flat(m, w0, wa), e);
  const g = (Math.sqrt(5) - 1) / 2;
  let a = 0.05;
  let b = 0.65;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = f(c);
  let fd = f(d);
  for (let i = 0; i < 22; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = f(d);
    }
  }
  const matter = (a + b) / 2;
  return { matter, chi2: f(matter) };
}
/** Best (w0, wa) by pattern search from a sensible start. */
export function bestDarkEnergy(e: Evidence): { w0: number; wa: number; matter: number; chi2: number } {
  let w0 = -0.8;
  let wa = -0.6;
  let best = profileMatter(w0, wa, e);
  for (let h = 0.3; h > 0.004; h /= 2) {
    for (let moved = true; moved; ) {
      moved = false;
      for (const [a, b] of [[h, 0], [-h, 0], [0, 3 * h], [0, -3 * h], [h, -3 * h], [-h, 3 * h]]) {
        if (Math.abs(w0 + a) > 3 || Math.abs(wa + b) > 6) continue;
        const q = profileMatter(w0 + a, wa + b, e);
        if (q.chi2 < best.chi2 - 1e-7) {
          best = q;
          w0 += a;
          wa += b;
          moved = true;
        }
      }
    }
  }
  return { w0, wa, ...best };
}
/** How many standard deviations a drop of Δχ² means when two extra numbers were fitted. */
export function sigmasForTwo(drop: number): number {
  const p = Math.exp(-Math.max(0, drop) / 2);
  // Solve erfc(x/√2) = p by bisection.
  let lo = 0;
  let hi = 9;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (erfc(m / Math.SQRT2) > p) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
function erfc(x: number): number {
  const t = 1 / (1 + 0.5 * x);
  return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}

/** The past light cone, horizons and galaxies, on a grid of times: everything the light-path demo draws. */
export function lightPaths(u: Universe) {
  const h = history(u, 6);
  const pts = h.points;
  // Conformal time η = ∫ dt/a from now; light covers comoving distance |Δη|.
  const now = pts.findIndex((p) => p.t === 0 && p.a === 1);
  const eta = new Array<number>(pts.length).fill(0);
  for (let i = now + 1; i < pts.length; i++) eta[i] = eta[i - 1] + ((pts[i].t - pts[i - 1].t) * (1 / Math.max(1e-6, pts[i].a) + 1 / Math.max(1e-6, pts[i - 1].a))) / 2;
  // Close to the bang a changes quickly, so average 1/a there as 2/√(a₁a₂)-like: use the exact mean for a power law through the two points.
  for (let i = now - 1; i >= 0; i--) {
    const a = Math.max(pts[i].a, 1e-6);
    const b = pts[i + 1].a;
    const dt = pts[i + 1].t - pts[i].t;
    eta[i] = eta[i + 1] - (pts[i].a === 0 ? (2 * dt) / b : (2 * dt) / (a + b));
  }
  return { points: pts, eta, now, history: h };
}

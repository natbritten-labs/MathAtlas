import { AU, GM_SUN, YEAR } from './units';

/**
 * Keplerian orbits on the sky, and a least-squares fit of one to astrometry and radial velocities,
 * used to weigh the black hole at the centre of the Milky Way from the orbit of the star S2.
 *
 * An orbit is described by its period P, time of pericentre T, eccentricity e, angular semi-major
 * axis a (arcseconds), inclination i, position angle of the ascending node Ω and argument of
 * pericentre ω. With the distance R₀ the semi-major axis becomes a length, and Kepler's third law
 * gives the mass: M = 4π² (aR₀)³ / (G P²).
 *
 * Sky positions use the Thiele–Innes constants, with x towards the east and y towards the north:
 *   y = A X + F Y,  x = B X + G Y,  X = cos E − e,  Y = √(1 − e²) sin E,
 * and the radial velocity (positive receding) is
 *   v = K [cos(ω + ν) + e cos ω],  K = 2π a R₀ sin i / (P √(1 − e²)).
 */

export interface OrbitElements {
  /** Period, years. */
  P: number;
  /** Epoch of pericentre, years. */
  T: number;
  e: number;
  /** Semi-major axis, arcseconds. */
  a: number;
  /** Inclination, ascending node and argument of pericentre, degrees. */
  i: number;
  node: number;
  peri: number;
  /** Distance, kiloparsecs. */
  R0: number;
}

const DEG = Math.PI / 180;

/** Solve Kepler's equation E − e sin E = M by Newton's method, robust up to e → 1. */
export function eccentricAnomaly(M: number, e: number): number {
  const m = ((M % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  let E = e < 0.8 ? m : Math.PI * Math.sign(m || 1);
  for (let k = 0; k < 60; k++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-14) break;
  }
  return E;
}

/** Position (mas east, mas north) and radial velocity (km/s) at time t (years). */
export function skyPosition(el: OrbitElements, t: number): { x: number; y: number; vr: number } {
  const n = (2 * Math.PI) / el.P;
  const E = eccentricAnomaly(n * (t - el.T), el.e);
  const s = Math.sqrt(1 - el.e * el.e);
  const X = Math.cos(E) - el.e;
  const Y = s * Math.sin(E);
  const w = el.peri * DEG;
  const O = el.node * DEG;
  const inc = el.i * DEG;
  const a = el.a * 1000; // mas
  const A = a * (Math.cos(w) * Math.cos(O) - Math.sin(w) * Math.sin(O) * Math.cos(inc));
  const B = a * (Math.cos(w) * Math.sin(O) + Math.sin(w) * Math.cos(O) * Math.cos(inc));
  const F = a * (-Math.sin(w) * Math.cos(O) - Math.cos(w) * Math.sin(O) * Math.cos(inc));
  const G = a * (-Math.sin(w) * Math.sin(O) + Math.cos(w) * Math.cos(O) * Math.cos(inc));
  const nu = 2 * Math.atan2(Math.sqrt(1 + el.e) * Math.sin(E / 2), Math.sqrt(1 - el.e) * Math.cos(E / 2));
  const aMetres = el.a * el.R0 * 1000 * AU; // 1″ at 1 pc is 1 au
  const K = (2 * Math.PI * aMetres * Math.sin(inc)) / (el.P * YEAR * s) / 1000;
  return { x: B * X + G * Y, y: A * X + F * Y, vr: K * (Math.cos(w + nu) + el.e * Math.cos(w)) };
}

/** Kepler's third law: the central mass in solar masses. */
export function keplerMass(el: Pick<OrbitElements, 'a' | 'P' | 'R0'>): number {
  const aMetres = el.a * el.R0 * 1000 * AU;
  const P = el.P * YEAR;
  return (4 * Math.PI * Math.PI * aMetres ** 3) / (P * P) / GM_SUN;
}

/** The period, in years, of an orbit with angular semi-major axis a at distance R0 around mass M (M☉). */
export function keplerPeriod(aArcsec: number, R0kpc: number, massSolar: number): number {
  const aMetres = aArcsec * R0kpc * 1000 * AU;
  return (2 * Math.PI * Math.sqrt(aMetres ** 3 / (massSolar * GM_SUN))) / YEAR;
}

/** Pericentre distance a(1 − e), in au and in Schwarzschild radii of the central mass. */
export function pericentre(el: OrbitElements): { au: number; schwarzschildRadii: number; speedKmS: number } {
  const aMetres = el.a * el.R0 * 1000 * AU;
  const rp = aMetres * (1 - el.e);
  const gm = (4 * Math.PI * Math.PI * aMetres ** 3) / (el.P * YEAR) ** 2;
  const rs = (2 * gm) / 299_792_458 ** 2;
  const v = Math.sqrt(gm * (2 / rp - 1 / aMetres));
  return { au: rp / AU, schwarzschildRadii: rp / rs, speedKmS: v / 1000 };
}

export interface Observations {
  astrometry: readonly (readonly [number, number, number, number, number])[];
  velocity: readonly (readonly [number, number, number])[];
}

const KEYS: (keyof OrbitElements)[] = ['P', 'T', 'e', 'a', 'i', 'node', 'peri', 'R0'];

/** Weighted residuals (data − model)/σ, with `floor` mas and `vFloor` km/s added in quadrature. */
function residuals(el: OrbitElements, obs: Observations, floor = 0.5, vFloor = 10): number[] {
  const out: number[] = [];
  for (const [t, x, sx, y, sy] of obs.astrometry) {
    const p = skyPosition(el, t);
    out.push((x - p.x) / Math.hypot(sx, floor), (y - p.y) / Math.hypot(sy, floor));
  }
  for (const [t, v, sv] of obs.velocity) out.push((v - skyPosition(el, t).vr) / Math.hypot(sv, vFloor));
  return out;
}

export function chiSquared(el: OrbitElements, obs: Observations): number {
  return residuals(el, obs).reduce((s, r) => s + r * r, 0);
}

function valid(el: OrbitElements): boolean {
  return el.P > 0.1 && el.e >= 0 && el.e < 0.999 && el.a > 0 && el.R0 > 0.1 && el.R0 < 100;
}

/** Solve a small dense linear system by Gaussian elimination with partial pivoting. */
function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let j = r + 1; j < n; j++) s -= M[r][j] * x[j];
    x[r] = s / M[r][r];
  }
  return x;
}

/**
 * The stages of a fit. A plain fit is one Levenberg–Marquardt run on all eight elements ('all').
 * Started far from the answer, that can settle in a false minimum (an orbit that lines up with the
 * data one lap out of step, say), so a searching fit first scans a grid of periods and
 * eccentricities ('scan'), then fits the timing ('timing'), scans the distance ('distance'), fits
 * the shape ('shape') and finally everything ('all').
 */
type FitStage = 'scan' | 'timing' | 'distance' | 'shape' | 'all';

const STAGE_FREE: Record<'timing' | 'shape' | 'all', readonly (keyof OrbitElements)[]> = {
  timing: ['P', 'T'],
  shape: ['P', 'T', 'e', 'a'],
  all: KEYS,
};
const NEXT_STAGE: Record<FitStage, FitStage> = { scan: 'timing', timing: 'distance', distance: 'shape', shape: 'all', all: 'all' };

/** The grid of the first stage, matching the ranges a reader can set. */
export const SCAN = { P: [10, 22], e: [0.5, 0.97], R0: [5, 11] } as const;
const SCAN_P_STEP = 0.1;
const SCAN_E_STEP = 0.02;
const SCAN_R0_STEP = 0.1;
/** Periods scanned per call, so a demo can spread the scan over several frames. */
const SCAN_ROWS_PER_STEP = 10;
/** At most this many iterations in each least-squares stage before moving on. */
const STAGE_ITERATIONS = 80;

export interface FitState {
  el: OrbitElements;
  chi2: number;
  lambda: number;
  iterations: number;
  converged: boolean;
  stage: FitStage;
  /** Iterations, or scan rows, done in the current stage. */
  stageSteps: number;
}

export function startFit(el: OrbitElements, obs: Observations, search = false): FitState {
  return { el: { ...el }, chi2: chiSquared(el, obs), lambda: 1e-2, iterations: 0, converged: false, stage: search ? 'scan' : 'all', stageSteps: 0 };
}

function nextStage(state: FitState): FitState {
  return { ...state, stage: NEXT_STAGE[state.stage], stageSteps: 0, lambda: 1e-2, converged: false };
}

/** Keep the best of `candidates` and the current elements. */
function bestOf(state: FitState, candidates: OrbitElements[], obs: Observations): FitState {
  let { el, chi2 } = state;
  for (const c of candidates) {
    const x = chiSquared(c, obs);
    if (Number.isFinite(x) && x < chi2) {
      chi2 = x;
      el = c;
    }
  }
  return { ...state, el, chi2 };
}

/**
 * One step of the fit: a slice of a scan, or one Levenberg–Marquardt iteration (numerical
 * Jacobian). Call repeatedly; the state says when it has converged. Split this way so a demo can
 * fit a few steps per animation frame. `free` overrides the elements a least-squares stage varies.
 */
export function fitStep(state: FitState, obs: Observations, free?: readonly (keyof OrbitElements)[]): FitState {
  if (state.converged) return state;
  if (state.stage === 'scan') {
    const candidates: OrbitElements[] = [];
    const rows = Math.round((SCAN.P[1] - SCAN.P[0]) / SCAN_P_STEP) + 1;
    for (let k = state.stageSteps; k < Math.min(rows, state.stageSteps + SCAN_ROWS_PER_STEP); k++) {
      for (let e = SCAN.e[0]; e <= SCAN.e[1] + 1e-9; e += SCAN_E_STEP) candidates.push({ ...state.el, P: SCAN.P[0] + k * SCAN_P_STEP, e });
    }
    const next = bestOf({ ...state, stageSteps: state.stageSteps + SCAN_ROWS_PER_STEP, iterations: state.iterations + 1 }, candidates, obs);
    return next.stageSteps >= rows ? nextStage(next) : next;
  }
  if (state.stage === 'distance') {
    const candidates: OrbitElements[] = [];
    for (let R0 = SCAN.R0[0]; R0 <= SCAN.R0[1] + 1e-9; R0 += SCAN_R0_STEP) candidates.push({ ...state.el, R0 });
    return nextStage(bestOf({ ...state, iterations: state.iterations + 1 }, candidates, obs));
  }
  const next = lmStep(state, obs, free ?? STAGE_FREE[state.stage]);
  if (state.stage !== 'all' && (next.converged || next.stageSteps >= STAGE_ITERATIONS)) return nextStage(next);
  return next;
}

function lmStep(state: FitState, obs: Observations, free: readonly (keyof OrbitElements)[]): FitState {
  const el = state.el;
  const r0 = residuals(el, obs);
  const steps: Record<keyof OrbitElements, number> = { P: 1e-3, T: 1e-4, e: 1e-5, a: 1e-6, i: 1e-3, node: 1e-3, peri: 1e-3, R0: 1e-4 };
  const J: number[][] = free.map((k) => {
    const h = steps[k];
    const r1 = residuals({ ...el, [k]: el[k] + h }, obs);
    return r1.map((v, j) => (v - r0[j]) / h);
  });
  const n = free.length;
  const JTJ = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => J[a].reduce((s, v, j) => s + v * J[b][j], 0)));
  const JTr = J.map((row) => -row.reduce((s, v, j) => s + v * r0[j], 0));
  let lambda = state.lambda;
  const stepped = { iterations: state.iterations + 1, stageSteps: state.stageSteps + 1 };
  for (let attempt = 0; attempt < 12; attempt++) {
    const A = JTJ.map((row, a) => row.map((v, b) => (a === b ? v * (1 + lambda) : v)));
    const delta = solve(A, JTr);
    if (delta) {
      const next = { ...el };
      free.forEach((k, idx) => (next[k] += delta[idx]));
      if (valid(next)) {
        const chi2 = chiSquared(next, obs);
        if (Number.isFinite(chi2) && chi2 < state.chi2) {
          const converged = state.chi2 - chi2 < 1e-6 * state.chi2;
          return { ...state, ...stepped, el: next, chi2, lambda: Math.max(1e-9, lambda / 5), converged };
        }
      }
    }
    lambda *= 8;
  }
  return { ...state, ...stepped, lambda, converged: true };
}

/** Run the fit to convergence (or maxIterations). */
export function fitOrbit(el: OrbitElements, obs: Observations, maxIterations = 200, free?: readonly (keyof OrbitElements)[], search = false): FitState {
  let s = startFit(el, obs, search);
  for (let k = 0; k < maxIterations && !s.converged; k++) s = fitStep(s, obs, free);
  return s;
}

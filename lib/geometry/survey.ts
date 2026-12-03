/**
 * Measuring the world: heights from angles of elevation, the size of the
 * Earth from a shadow, distances across a country by a chain of triangles,
 * and a position from distances to beacons.
 *
 * Conventions: angles are in radians; lengths are in whatever unit the
 * caller uses (metres for heights, kilometres for the Earth and for maps).
 * Functions that cannot give an answer (an angle of 0° or 90°, two equal
 * angles, beacons in a line) return null or a `degenerate` result, never NaN.
 *
 * Error propagation for heights. With one angle θ measured at distance d,
 * the height above eye level is h′ = d tan θ, so dh′/dθ = d sec²θ, and since
 * sec²θ = 1 + tan²θ = (d² + h′²)/d², a small reading error δ moves the height
 * by about (d² + h′²) δ / d. That is smallest where its derivative in d,
 * (d² − h′²) δ / d², is zero: at d = h′, standing as far from the tower as
 * its top is above your eye (an elevation of 45°), where the error is 2h′δ.
 */
import { type Vec, add, angleAt, cross, dist, rotate, scale, sub, unit, vec } from './core';
import { solveTriangle } from './solve';

/* ------------------------------------------------------------------ */
/* Heights from the ground                                             */
/* ------------------------------------------------------------------ */

/** The height of the observer's eye above the ground, metres. */
export const EYE_HEIGHT = 1.6;

/** Angles this close to 0° or 90° are treated as unusable (radians). */
const ANGLE_EDGE = 1e-9;

const usableAngle = (a: number) => Number.isFinite(a) && a > ANGLE_EDGE && a < Math.PI / 2 - ANGLE_EDGE;

/** The angle of elevation from an eye at `eye` to a top `height` up, `distance` away; null if the top is not above the eye. */
export function elevationAngle(distance: number, height: number, eye = EYE_HEIGHT): number | null {
  if (!(distance > 0) || !Number.isFinite(height) || !(height - eye > 0)) return null;
  return Math.atan2(height - eye, distance);
}

/** Height = eye height + distance × tan(angle); null for an angle outside (0°, 90°) or a distance that is not positive. */
export function heightFromOneAngle(distance: number, angle: number, eye = EYE_HEIGHT): number | null {
  if (!(distance > 0) || !usableAngle(angle)) return null;
  return eye + distance * Math.tan(angle);
}

/**
 * What a reading error of ±δ does to the one-angle height: the heights the
 * two extreme readings give (`high` is null when θ + δ reaches 90° and the
 * sightline never meets the tower's line), the derivative dh/dθ = d sec²θ,
 * and the linear estimate d sec²θ × δ.
 */
export function oneAngleError(distance: number, angle: number, error: number, eye = EYE_HEIGHT) {
  if (!(distance > 0) || !usableAngle(angle) || !(error >= 0)) return null;
  const h = (a: number) => (a <= 0 ? eye : a >= Math.PI / 2 - ANGLE_EDGE ? null : eye + distance * Math.tan(a));
  const derivative = distance / (Math.cos(angle) * Math.cos(angle));
  return {
    low: h(angle - error) as number,
    high: h(angle + error),
    derivative,
    linear: derivative * error,
  };
}

/**
 * The linear height error (d² + h′²) δ / d for a top h′ above the eye seen
 * from distance d with a reading error δ (radians); null for d ≤ 0.
 */
export function linearHeightError(distance: number, heightAboveEye: number, error: number): number | null {
  if (!(distance > 0) || !Number.isFinite(heightAboveEye) || !Number.isFinite(error)) return null;
  return ((distance * distance + heightAboveEye * heightAboveEye) * error) / distance;
}

/** Where to stand for the smallest linear error, and that error: d = h′, error 2h′δ. */
export function bestStandingDistance(heightAboveEye: number, error: number): { distance: number; error: number } | null {
  if (!(heightAboveEye > 0) || !(error >= 0)) return null;
  return { distance: heightAboveEye, error: 2 * heightAboveEye * error };
}

/**
 * Two sightings of a top whose foot cannot be reached: α from the far
 * station, β from the near one, d apart on a straight line towards it.
 * The height above the eye is h′ = d / (cot α − cot β), and the near
 * station is h′ cot β from the point under the top. Null unless
 * 0 < α < β < 90° and d > 0.
 */
export function heightFromTwoAngles(d: number, alpha: number, beta: number, eye = EYE_HEIGHT) {
  if (!(d > 0) || !usableAngle(alpha) || !usableAngle(beta)) return null;
  const gap = 1 / Math.tan(alpha) - 1 / Math.tan(beta);
  // Written as sin(β − α) / (sin α sin β) to keep its digits when α and β are close.
  const stable = Math.sin(beta - alpha) / (Math.sin(alpha) * Math.sin(beta));
  if (!(beta - alpha > ANGLE_EDGE) || !(stable > 0) || !(gap > 0)) return null;
  const above = d / stable;
  return { height: eye + above, aboveEye: above, nearDistance: above / Math.tan(beta), farDistance: above / Math.tan(alpha) };
}

/**
 * How reading errors of ±δ in α and β move the two-angle height: the
 * partial derivatives ∂h/∂α = d csc²α / (cot α − cot β)² and
 * ∂h/∂β = −d csc²β / (cot α − cot β)², and the worst-case linear error
 * (|∂h/∂α| + |∂h/∂β|) δ. It grows without bound as β − α shrinks.
 */
export function twoAngleError(d: number, alpha: number, beta: number, error: number) {
  const sol = heightFromTwoAngles(d, alpha, beta, 0);
  if (!sol || !(error >= 0)) return null;
  const gap = Math.sin(beta - alpha) / (Math.sin(alpha) * Math.sin(beta));
  const dAlpha = d / (Math.sin(alpha) * Math.sin(alpha) * gap * gap);
  const dBeta = -d / (Math.sin(beta) * Math.sin(beta) * gap * gap);
  return { dAlpha, dBeta, linear: (Math.abs(dAlpha) + Math.abs(dBeta)) * error };
}

/* ------------------------------------------------------------------ */
/* The size of the Earth                                               */
/* ------------------------------------------------------------------ */

/** Eratosthenes' figures as Cleomedes reports them: a fiftieth of a circle, 5000 stadia; and the 252,000 stadia he later used. */
export const ERATOSTHENES = { angle: (7.2 * Math.PI) / 180, stadia: 5000, laterCircumference: 252_000 } as const;

/** Lengths proposed for the stadion, metres. */
export const STADION_OPTIONS = [157.5, 176, 185] as const;

/** The Earth's circumference round the poles, km. */
export const MERIDIAN_KM = 40_008;

/** The Earth's mean radius, km. */
export const EARTH_RADIUS_KM = 6371;

/** Circumference = distance × 360° ÷ angle (angle in radians, so × 2π ÷ angle); null for an angle of zero, or a full turn or more. */
export function circumferenceFromShadow(angle: number, distance: number): number | null {
  if (!(angle > 0) || !(angle < 2 * Math.PI) || !(distance > 0)) return null;
  return (distance * 2 * Math.PI) / angle;
}

/** Stadia to kilometres for a stadion of `stadionMetres`. */
export const stadiaToKm = (stadia: number, stadionMetres: number): number => (stadia * stadionMetres) / 1000;

/** (value − truth) ÷ truth as a percentage. */
export const percentError = (value: number, truth: number): number => ((value - truth) / truth) * 100;

/**
 * The round-Earth figure: centre O at the origin, Syene at the top with the
 * Sun overhead, sunlight travelling straight down, and Alexandria `theta`
 * further round anticlockwise. A stick of length `stick` stands at
 * Alexandria pointing away from the centre. The shadow angle (between the
 * stick and the ray past its tip) and the angle at the centre are measured
 * separately from the points, so their agreement is the theorem.
 */
export function shadowFigure(radius: number, theta: number, stick: number) {
  if (!(radius > 0) || !Number.isFinite(theta) || !(stick > 0)) return null;
  const O = vec(0, 0);
  const syene = vec(0, radius);
  const alexandria = rotate(syene, theta);
  const up = unit(alexandria) ?? vec(0, 1);
  const tip = add(alexandria, scale(up, stick));
  const rayward = add(tip, vec(0, -1));
  // The ray past the tip meets the line along the ground (the tangent at Alexandria).
  const along = vec(-up.y, up.x);
  const denom = cross(vec(0, -1), along);
  const shadowEnd =
    Math.abs(denom) < 1e-12 ? null : add(alexandria, scale(along, cross(sub(alexandria, tip), vec(0, -1)) / denom));
  return {
    syene,
    alexandria,
    tip,
    shadowEnd,
    shadowLength: shadowEnd ? dist(alexandria, shadowEnd) : null,
    /** The angle at the tip between the stick and the sunlight going past it. */
    shadowAngle: angleAt(alexandria, tip, rayward),
    /** The angle Syene–O–Alexandria. */
    centralAngle: angleAt(syene, O, alexandria),
    /** The distance along the ground from Syene to Alexandria. */
    arc: radius * Math.abs(theta),
  };
}

/** Flat Earth, Sun straight above Syene: the Sun's height that casts a shadow angle `shadow` at `distance` away; null outside (0°, 90°). */
export function flatEarthSunHeight(shadow: number, distance: number): number | null {
  if (!usableAngle(shadow) || !(distance > 0)) return null;
  return distance / Math.tan(shadow);
}

/** The shadow angle `distance` from Syene under a Sun `sunHeight` above Syene on a flat Earth. */
export function flatEarthShadow(sunHeight: number, distance: number): number | null {
  if (!(sunHeight > 0) || !(distance >= 0)) return null;
  return Math.atan2(distance, sunHeight);
}

/** The shadow angle `distance` (along the ground) from Syene on a round Earth of `radius`, with the Sun far away. */
export function roundEarthShadow(radius: number, distance: number): number | null {
  if (!(radius > 0) || !(distance >= 0)) return null;
  return distance / radius;
}

/* ------------------------------------------------------------------ */
/* Random numbers, seeded so a run can be repeated                     */
/* ------------------------------------------------------------------ */

/** A seeded uniform generator on [0, 1) (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A standard normal draw (Box–Muller) from a uniform generator. */
export function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* ------------------------------------------------------------------ */
/* Triangulation                                                       */
/* ------------------------------------------------------------------ */

/**
 * One triangle of a chain: stations k and k + 1 are known, k + 2 is new.
 * α is the angle at station k between the known side and the sightline to
 * the new station, β the angle at station k + 1, and `turn` (+1 or −1) says
 * whether the new station is to the left or the right of k → k + 1.
 */
export interface ChainAngle {
  alpha: number;
  beta: number;
  turn: 1 | -1;
}

/** Triangles with an angle under this are refused: the chain is ill-conditioned and drawing it would mislead (radians). */
const MIN_CHAIN_ANGLE = (5 * Math.PI) / 180;

/**
 * The true angles of a chain of triangles through `stations`: triangle k is
 * stations k, k + 1, k + 2. Null if any triangle is flat or has an angle
 * under 5°.
 */
export function chainAngles(stations: readonly Vec[]): ChainAngle[] | null {
  if (stations.length < 3) return null;
  const out: ChainAngle[] = [];
  for (let k = 0; k + 2 < stations.length; k++) {
    const [P, Q, R] = [stations[k], stations[k + 1], stations[k + 2]];
    const alpha = angleAt(Q, P, R);
    const beta = angleAt(P, Q, R);
    const gamma = Math.PI - alpha - beta;
    const c = cross(sub(Q, P), sub(R, P));
    if (Math.min(alpha, beta, gamma) < MIN_CHAIN_ANGLE || c === 0) return null;
    out.push({ alpha, beta, turn: c > 0 ? 1 : -1 });
  }
  return out;
}

interface ChainStep {
  /** The known side, from station k to station k + 1. */
  base: number;
  alpha: number;
  beta: number;
  /** The angle at the new station, 180° − α − β. */
  gamma: number;
  /** Station k to the new station, by the law of sines: base × sin β ÷ sin γ. */
  fromFirst: number;
  /** Station k + 1 to the new station: base × sin α ÷ sin γ. This is the next triangle's base. */
  fromSecond: number;
  /** The working, from `solveTriangle`. */
  text: string[];
}

/**
 * Rebuild a chain from the two ends of the baseline and the measured
 * angles, each new station from the two before it by the law of sines.
 * Null if any triangle's angles leave nothing for the third.
 */
export function solveChain(P0: Vec, P1: Vec, measured: readonly ChainAngle[], unitName = 'km'): { stations: Vec[]; steps: ChainStep[] } | null {
  if (!(dist(P0, P1) > 0)) return null;
  const stations = [P0, P1];
  const steps: ChainStep[] = [];
  for (let k = 0; k < measured.length; k++) {
    const { alpha, beta, turn } = measured[k];
    const P = stations[k];
    const Q = stations[k + 1];
    const base = dist(P, Q);
    // Triangle with A at P, B at Q, C new: ASA with the side c = PQ between the angles.
    const s = solveTriangle({ kind: 'ASA', A: alpha, B: beta, c: base }, { unit: unitName, sideDigits: 3 });
    if (s.kind !== 'solved') return null;
    const m = s.solutions[0].m;
    const dir = unit(sub(Q, P));
    if (!dir) return null;
    stations.push(add(P, scale(rotate(dir, turn * alpha), m.b)));
    steps.push({ base, alpha, beta, gamma: m.C, fromFirst: m.b, fromSecond: m.a, text: s.solutions[0].steps.map((x) => x.text) });
  }
  return { stations, steps };
}

/**
 * Many surveys of the same chain, each angle read with a random error
 * (normal, standard deviation `sigma` radians), the baseline exact. For
 * each station, the mean and standard deviation of its distance from the
 * first end of the baseline, and the simulated positions. Seeded, so the
 * same inputs give the same spread.
 */
export function chainSpread(stations: readonly Vec[], sigma: number, trials: number, seed = 1) {
  const truth = chainAngles(stations);
  if (!truth || !(sigma >= 0) || !(trials >= 2)) return null;
  const rand = seededRandom(seed);
  const clouds: Vec[][] = stations.map(() => []);
  for (let t = 0; t < trials; t++) {
    const noisy = truth.map((a) => ({ alpha: a.alpha + sigma * gaussian(rand), beta: a.beta + sigma * gaussian(rand), turn: a.turn }));
    const sol = solveChain(stations[0], stations[1], noisy);
    if (!sol) continue;
    sol.stations.forEach((p, k) => clouds[k].push(p));
  }
  const used = clouds[0].length;
  if (used < 2) return null;
  // Two passes (mean, then squared deviations), so a spread of zero comes out as zero.
  const perStation = clouds.map((cloud) => {
    const r = cloud.map((p) => dist(stations[0], p));
    const mean = r.reduce((s, x) => s + x, 0) / used;
    return { mean, sd: Math.sqrt(r.reduce((s, x) => s + (x - mean) ** 2, 0) / (used - 1)) };
  });
  return { perStation, clouds, trials: used };
}

/* ------------------------------------------------------------------ */
/* Trilateration                                                       */
/* ------------------------------------------------------------------ */

/** The distance light travels in a microsecond, km (about 300 m). */
export const LIGHT_KM_PER_MICROSECOND = 0.299792458;

type Degenerate = { kind: 'degenerate'; reason: 'too-few' | 'collinear' | 'singular'; message: string };
export type Fix =
  | {
      kind: 'fix';
      position: Vec;
      /** The common error in every range (the clock error times the speed of light); 0 when it was not solved for. */
      bias: number;
      /** Measured range minus fitted range, one per beacon. */
      residuals: number[];
      /** Root-mean-square residual. */
      rms: number;
    }
  | Degenerate;

/**
 * How far the beacons are from lying on one line: the square root of the
 * ratio of the smaller to the larger spread of their positions about the
 * centroid (0 for a line, 1 for a symmetric spread).
 */
export function beaconSpread(beacons: readonly Vec[]): number {
  if (beacons.length < 2) return 0;
  const n = beacons.length;
  const cx = beacons.reduce((s, p) => s + p.x, 0) / n;
  const cy = beacons.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of beacons) {
    sxx += (p.x - cx) ** 2;
    syy += (p.y - cy) ** 2;
    sxy += (p.x - cx) * (p.y - cy);
  }
  const tr = sxx + syy;
  if (!(tr > 0)) return 0;
  const disc = Math.sqrt(Math.max(0, ((sxx - syy) / 2) ** 2 + sxy * sxy));
  const big = tr / 2 + disc;
  const small = Math.max(0, tr / 2 - disc);
  return Math.sqrt(small / big);
}

/** Beacons spread less than this (see `beaconSpread`) count as in a line. */
const COLLINEAR = 0.02;

/** Solve the small linear system M x = v by Gaussian elimination with pivoting; null if singular. */
function solveLinear(M: number[][], v: number[]): number[] | null {
  const n = v.length;
  const A = M.map((row, i) => [...row, v[i]]);
  const size = Math.max(1e-300, ...M.flat().map(Math.abs));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12 * size) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = A[r][n];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x.every(Number.isFinite) ? x : null;
}

/** Least squares by the normal equations: minimise |J x − f|². */
function leastSquares(J: number[][], f: number[]): number[] | null {
  const n = J[0].length;
  const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0)));
  const v = Array.from({ length: n }, (_, i) => J.reduce((s, row, r) => s + row[i] * f[r], 0));
  return solveLinear(M, v);
}

/**
 * The position that best fits measured ranges to beacons, in the least-
 * squares sense, optionally with a common bias in every range (a receiver
 * clock that is off). A linear solution (each circle's equation minus the
 * first's) starts Gauss–Newton iterations on the true distances. Beacons
 * in a line, too few beacons (3 for a position, 4 with the bias) or a
 * singular geometry are reported, not returned as NaN.
 */
export function trilaterate(beacons: readonly Vec[], ranges: readonly number[], options: { solveBias?: boolean } = {}): Fix {
  const withBias = options.solveBias ?? false;
  const need = withBias ? 4 : 3;
  if (beacons.length !== ranges.length || beacons.length < need || !ranges.every(Number.isFinite))
    return { kind: 'degenerate', reason: 'too-few', message: `At least ${need} beacons are needed${withBias ? ' to find the clock error as well' : ''}.` };
  if (beaconSpread(beacons) < COLLINEAR)
    return {
      kind: 'degenerate',
      reason: 'collinear',
      message: 'The beacons are in a line (or nearly): a point and its mirror image in that line are the same distances from every beacon, so the ranges cannot tell them apart.',
    };

  const n = beacons.length;
  const B0 = beacons[0];
  const r0 = ranges[0];
  // Linear start: |p − Bᵢ|² − |p − B₀|² = (rᵢ − b)² − (r₀ − b)².
  const rows: number[][] = [];
  const rhs: number[] = [];
  for (let i = 1; i < n; i++) {
    const Bi = beacons[i];
    const ri = ranges[i];
    const k = Bi.x * Bi.x + Bi.y * Bi.y - B0.x * B0.x - B0.y * B0.y - ri * ri + r0 * r0;
    rows.push(withBias ? [2 * (Bi.x - B0.x), 2 * (Bi.y - B0.y), -2 * (ri - r0)] : [2 * (Bi.x - B0.x), 2 * (Bi.y - B0.y)]);
    rhs.push(k);
  }
  const lin = leastSquares(rows, rhs);
  const cx = beacons.reduce((s, p) => s + p.x, 0) / n;
  const cy = beacons.reduce((s, p) => s + p.y, 0) / n;
  let u = lin ?? (withBias ? [cx, cy, 0] : [cx, cy]);

  const residualsAt = (x: number[]) => beacons.map((Bi, i) => Math.hypot(x[0] - Bi.x, x[1] - Bi.y) + (withBias ? x[2] : 0) - ranges[i]);
  const cost = (x: number[]) => residualsAt(x).reduce((s, r) => s + r * r, 0);
  const scaleLen = Math.max(1e-9, ...beacons.map((p) => Math.hypot(p.x - cx, p.y - cy)));
  let current = cost(u);
  let lambda = 1e-6;
  for (let it = 0; it < 60; it++) {
    const f = residualsAt(u);
    const J = beacons.map((Bi) => {
      const dx = u[0] - Bi.x;
      const dy = u[1] - Bi.y;
      const rho = Math.hypot(dx, dy);
      const row = rho > 1e-12 * scaleLen ? [dx / rho, dy / rho] : [0, 0];
      return withBias ? [...row, 1] : row;
    });
    const m = J[0].length;
    const JtJ = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0)));
    const Jtf = Array.from({ length: m }, (_, i) => J.reduce((s, row, r) => s - row[i] * f[r], 0));
    let improved = false;
    for (let tries = 0; tries < 12; tries++) {
      const damped = JtJ.map((row, i) => row.map((x, j) => x + (i === j ? lambda * (JtJ[i][i] + 1e-12) : 0)));
      const step = solveLinear(damped, Jtf);
      if (!step) break;
      const next = u.map((x, i) => x + step[i]);
      const c = cost(next);
      if (c <= current) {
        const moved = Math.hypot(...step);
        u = next;
        current = c;
        lambda = Math.max(1e-12, lambda / 10);
        improved = moved > 1e-13 * scaleLen;
        break;
      }
      lambda *= 10;
    }
    if (!improved) break;
  }

  // The fitted geometry must pin the answer down: JᵀJ well-conditioned.
  const J = beacons.map((Bi) => {
    const rho = Math.hypot(u[0] - Bi.x, u[1] - Bi.y);
    const row = rho > 1e-12 * scaleLen ? [(u[0] - Bi.x) / rho, (u[1] - Bi.y) / rho] : [0, 0];
    return withBias ? [...row, 1] : row;
  });
  const m = J[0].length;
  const JtJ = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0)));
  const det = m === 2 ? JtJ[0][0] * JtJ[1][1] - JtJ[0][1] * JtJ[1][0] : det3(JtJ);
  if (!(det > 1e-6 * n ** m) || !u.every(Number.isFinite))
    return {
      kind: 'degenerate',
      reason: 'singular',
      message: 'From where the receiver is, the beacons lie in directions that cannot fix the answer: moving it a little hardly changes the ranges.',
    };
  const residuals = residualsAt(u).map((r) => -r);
  return {
    kind: 'fix',
    position: vec(u[0], u[1]),
    bias: withBias ? u[2] : 0,
    residuals,
    rms: Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / n),
  };
}

function det3(M: number[][]): number {
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
    M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
    M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

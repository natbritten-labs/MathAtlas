/**
 * High-dimensional geometry helpers.
 *
 * Everything here works in log space where it can, because the quantities
 * involved overflow and underflow fast: the volume of a unit ball peaks at
 * dimension 5 and then collapses toward zero, while packing densities fall
 * like 2^(-n).
 */

import { KL_EXPONENT, LP_CEILING_EXPONENT } from './constants';

const LANCZOS_G = 7;
const LANCZOS_COEFFICIENTS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/**
 * Natural log of the gamma function, via the Lanczos approximation.
 * Accurate to ~15 significant figures for the arguments used here.
 */
export function logGamma(x: number): number {
  if (x < 0.5) {
    // Reflection formula, so the approximation is only used for x >= 0.5.
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  const z = x - 1;
  let series = LANCZOS_COEFFICIENTS[0];
  for (let i = 1; i < LANCZOS_G + 2; i++) {
    series += LANCZOS_COEFFICIENTS[i] / (z + i);
  }
  const t = z + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(series);
}

/** Natural log of the volume of the unit n-ball. */
export function logUnitBallVolume(n: number): number {
  return (n / 2) * Math.log(Math.PI) - logGamma(n / 2 + 1);
}

/**
 * Volume of the unit n-ball, π^(n/2) / Γ(n/2 + 1).
 * Rises to a maximum at n = 5 and then falls to zero.
 */
export function unitBallVolume(n: number): number {
  return Math.exp(logUnitBallVolume(n));
}

/**
 * Volume of a ball of radius r in n dimensions.
 */
export function ballVolume(n: number, radius: number): number {
  return Math.exp(logUnitBallVolume(n) + n * Math.log(radius));
}

/**
 * The dimension where the unit ball is largest. The volume is only defined
 * for integer dimensions in our demos, and 5 is the winner at ≈ 5.264.
 */
export const PEAK_BALL_VOLUME_DIMENSION = 5;

/**
 * Fraction of the unit cube [-1,1]^n taken up by the inscribed ball.
 * Falls off a cliff — by dimension 10 the ball is under 0.3% of the cube.
 */
export function ballToCubeRatio(n: number): number {
  return Math.exp(logUnitBallVolume(n) - n * Math.log(2));
}

/**
 * The radius of the inner sphere in the classic nested-spheres construction:
 * a cube of side 4 centred at the origin, with 2^n unit spheres centred at the
 * points (±1, ±1, …, ±1) — each touching its neighbours and the cube's faces —
 * and one more sphere at the centre touching them all.
 *
 * The corner centres sit at distance √n from the origin, so the inner sphere
 * has radius √n − 1. It reaches the cube's half-width of 2 at dimension 9, and
 * past that the "inner" sphere pokes outside the box that contains it.
 */
export function innerSphereRadius(n: number): number {
  return Math.sqrt(n) - 1;
}

/**
 * The Riemann zeta function for integer s >= 2, by direct summation.
 * Converges quickly and is only ever called with s >= 2 here.
 */
export function zeta(s: number): number {
  if (s < 2) return Number.POSITIVE_INFINITY;
  let sum = 0;
  for (let k = 1; k <= 20000; k++) {
    sum += Math.pow(k, -s);
  }
  return sum;
}

/**
 * Density of a lattice packing given the determinant of its basis and the
 * minimum distance between lattice points. Spheres have radius half the
 * minimum distance, and one sphere sits in each fundamental cell.
 */
export function latticeDensity(
  dimension: number,
  determinant: number,
  minDistance: number,
): number {
  const radius = minDistance / 2;
  return ballVolume(dimension, radius) / Math.abs(determinant);
}

/**
 * Center density: density divided by the volume of the unit ball. This is the
 * dimension-independent way to compare lattices, and it is what tables in the
 * literature usually list.
 */
export function centerDensity(density: number, dimension: number): number {
  return density / unitBallVolume(dimension);
}

/**
 * Every bound below is asymptotic. Each is really a statement about the
 * exponent as n → ∞, carrying either an unspecified constant or a (1 + o(1))
 * in the exponent, so none of them is a literal numeric claim in low
 * dimensions. Evaluated at n = 24, for instance, the Kabatianskii–Levenshtein
 * formula returns a number well below the Leech lattice's actual density — the
 * formula is not wrong, it simply says nothing at n = 24.
 *
 * Plot them against each other only from here upward, and prefer
 * `boundExponent` to raw densities when comparing.
 */
export const ASYMPTOTIC_REGIME_START = 100;

/**
 * The comparable quantity across all bounds: c in density = 2^(−c·n).
 * Lower bounds of the form poly(n)·2^(−n) all tend to c = 1, which is exactly
 * why the polynomial prefactor is where the fighting happens.
 *
 * Takes a log2 density rather than a density: the raw values underflow to zero
 * past dimension ~1074, and these curves are most interesting well beyond that.
 * Pair it with the `log2*Bound` functions below.
 */
export function boundExponent(log2Value: number, n: number): number {
  return -log2Value / n;
}

/**
 * Minkowski's 1905 lower bound, ζ(n)·2^(1−n). Pure existence — it proves some
 * lattice is this good without producing one.
 */
export function minkowskiLowerBound(n: number): number {
  return zeta(n) * Math.pow(2, 1 - n);
}

/**
 * Rogers' 1947 lower bound, of the form c·n·2^(−n). The literature leaves the
 * constant implicit; 2/e reproduces the usual asymptotic statement and is what
 * we plot.
 */
export function rogersLowerBound(n: number): number {
  return (2 / Math.E) * n * Math.pow(2, -n);
}

/**
 * Klartag's 2025 lower bound, c·n²·2^(−n) — a whole extra factor of n over
 * everything before it.
 *
 * The published theorem states the bound with an unspecified absolute constant
 * c > 0, so no numeric value here is claimed by the paper. We plot c = 1/2
 * purely to give the curve a position; what the demos actually read off it is
 * the *shape* — the extra factor of n relative to Rogers — never the value.
 */
export const KLARTAG_DISPLAY_CONSTANT = 0.5;

export function klartagLowerBound(n: number): number {
  return KLARTAG_DISPLAY_CONSTANT * n * n * Math.pow(2, -n);
}

/*
 * Log base 2 of each bound. These are the safe versions for plotting: the
 * densities themselves underflow to zero past dimension ~1074, and the
 * interesting behaviour continues far beyond that.
 */

export function log2MinkowskiLowerBound(n: number): number {
  return Math.log2(zeta(n)) + 1 - n;
}

export function log2RogersLowerBound(n: number): number {
  return Math.log2(2 / Math.E) + Math.log2(n) - n;
}

export function log2BallLowerBound(n: number): number {
  return Math.log2(2 * (n - 1) * zeta(n)) - n;
}

export function log2KlartagLowerBound(n: number): number {
  return Math.log2(KLARTAG_DISPLAY_CONSTANT) + 2 * Math.log2(n) - n;
}

export function log2KabatianskiiLevenshteinUpperBound(n: number): number {
  return -KL_EXPONENT * n;
}

export function log2LpCeilingUpperBound(n: number): number {
  return -LP_CEILING_EXPONENT * n;
}

/**
 * The Kabatianskii–Levenshtein upper bound, 2^(−0.5990558·n).
 * Asymptotic: the true statement carries a (1 + o(1)) in the exponent.
 */
export function kabatianskiiLevenshteinUpperBound(n: number): number {
  return Math.pow(2, -KL_EXPONENT * n);
}

/**
 * The 2026 upper bound, 2^(−0.6044005·n), from pinning the exact asymptotics
 * of the Cohn–Elkies linear programming method.
 */
export function lpCeilingUpperBound(n: number): number {
  return Math.pow(2, -LP_CEILING_EXPONENT * n);
}

/**
 * How many times denser Klartag's bound is than Rogers' in dimension n.
 * This is the "d times more spheres" headline: the ratio grows linearly.
 */
export function klartagGainOverRogers(n: number): number {
  return Math.pow(2, log2KlartagLowerBound(n) - log2RogersLowerBound(n));
}

/**
 * The width of the gap between the best upper and lower bounds, expressed as
 * the exponent of 2 separating them. Even after 2025 and 2026 this grows
 * linearly in n — the central open problem of the subject.
 */
export function boundGapExponent(n: number): number {
  return log2LpCeilingUpperBound(n) - log2KlartagLowerBound(n);
}

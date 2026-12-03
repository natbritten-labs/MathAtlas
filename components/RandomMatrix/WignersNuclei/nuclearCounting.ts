/**
 * How big the problem Wigner walked away from actually was.
 *
 * A counting model, deliberately: place A indistinguishable fermions among N
 * available single-particle states and the number of basis states is the
 * binomial coefficient C(N, A). It is a binomial coefficient rather than N^A
 * precisely because of Pauli exclusion — no two fermions in the same state.
 *
 * This is not a reproduction of any published nuclear structure calculation.
 * Real ones separate protons from neutrons and project onto fixed angular
 * momentum, which changes the constants. What it does capture, exactly, is the
 * shape: the count peaks at half filling and grows faster than exponentially in
 * the particle number.
 *
 * Everything is returned as a natural logarithm, because the interesting values
 * overflow a double long before the reader is finished sliding.
 */

const SECONDS_PER_YEAR = 3.156e7;
export const AGE_OF_UNIVERSE_YEARS = 13.8e9;
/** An exascale machine: 10^18 floating point operations per second. */
const EXASCALE_OPS_PER_SECOND = 1e18;
/** Eight bytes per double-precision matrix entry. */
const BYTES_PER_ENTRY = 8;

/** log(n!), summed directly. */
export function lnFactorial(n: number): number {
  let total = 0;
  for (let i = 2; i <= n; i++) total += Math.log(i);
  return total;
}

/** log C(n, k). Returns -Infinity when the coefficient is zero. */
export function lnChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k);
}

interface Cost {
  /** log of the number of basis states. */
  lnDimension: number;
  /** log of the operation count for a dense diagonalisation, taken as d^3. */
  lnOperations: number;
  lnSeconds: number;
  lnYears: number;
  /** log of the number of present universe lifetimes the run would take. */
  lnUniverses: number;
  /** log of the bytes needed just to hold the matrix. */
  lnBytes: number;
}

/**
 * The cost of diagonalising the Hamiltonian of a system with C(N, A) states.
 *
 * Dense symmetric diagonalisation is O(d^3), so the operation count is taken as
 * d^3 exactly — the constant is not the point when the exponent is this large.
 */
export function diagonalisationCost(states: number, particles: number): Cost {
  const lnDimension = lnChoose(states, particles);
  const lnOperations = 3 * lnDimension;
  const lnSeconds = lnOperations - Math.log(EXASCALE_OPS_PER_SECOND);
  const lnYears = lnSeconds - Math.log(SECONDS_PER_YEAR);
  return {
    lnDimension,
    lnOperations,
    lnSeconds,
    lnYears,
    lnUniverses: lnYears - Math.log(AGE_OF_UNIVERSE_YEARS),
    lnBytes: 2 * lnDimension + Math.log(BYTES_PER_ENTRY),
  };
}

/**
 * Render exp(ln) for display: plainly if it fits, otherwise as `m.mm × 10^e`.
 * The caret is turned into a real superscript by the component.
 */
export function formatFromLn(ln: number): string {
  if (!Number.isFinite(ln)) return '0';
  const log10 = ln / Math.LN10;
  if (log10 < 12) return Math.round(Math.exp(ln)).toLocaleString();
  const exponent = Math.floor(log10);
  const mantissa = Math.pow(10, log10 - exponent);
  return `${mantissa.toFixed(2)} × 10^${exponent}`;
}

/**
 * Exact counting for the Set Theory demos, on BigInt so the numbers never round.
 *
 * Factorials, binomial coefficients, falling factorials (injections), Stirling numbers of the second
 * kind (partitions into k blocks, and with k! the surjections), Bell numbers (all partitions),
 * derangements and Catalan numbers. All take ordinary non-negative integers and return BigInt; use
 * `formatBig` to show one with thin grouping.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);

function checkNat(n: number, name = 'n'): void {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`${name} must be a non-negative integer`);
}

export function factorial(n: number): bigint {
  checkNat(n);
  let r = ONE;
  for (let i = 2; i <= n; i++) r *= BigInt(i);
  return r;
}

/** n(n − 1)…(n − k + 1): the number of injections from a k-set into an n-set (0 when k > n). */
export function fallingFactorial(n: number, k: number): bigint {
  checkNat(n);
  checkNat(k, 'k');
  if (k > n) return ZERO;
  let r = ONE;
  for (let i = 0; i < k; i++) r *= BigInt(n - i);
  return r;
}

/** n choose k (0 when k > n). */
export function binomial(n: number, k: number): bigint {
  checkNat(n);
  checkNat(k, 'k');
  if (k > n) return ZERO;
  const kk = Math.min(k, n - k);
  let r = ONE;
  for (let i = 1; i <= kk; i++) r = (r * BigInt(n - kk + i)) / BigInt(i);
  return r;
}

/** mⁿ: the number of functions from an n-set to an m-set (0⁰ = 1, the empty function). */
export function functionCount(n: number, m: number): bigint {
  checkNat(n);
  checkNat(m, 'm');
  let r = ONE;
  for (let i = 0; i < n; i++) r *= BigInt(m);
  return r;
}

/**
 * Stirling numbers of the second kind S(n, k) for 0 ≤ k ≤ n, as a triangle: row n holds
 * S(n, 0), …, S(n, n). S(n, k) counts the ways to split an n-set into k non-empty blocks.
 * Recurrence: S(n, k) = k·S(n − 1, k) + S(n − 1, k − 1).
 */
function stirling2Triangle(maxN: number): bigint[][] {
  checkNat(maxN);
  const rows: bigint[][] = [[ONE]];
  for (let n = 1; n <= maxN; n++) {
    const prev = rows[n - 1];
    const row: bigint[] = [ZERO];
    for (let k = 1; k <= n; k++) row.push(BigInt(k) * (prev[k] ?? ZERO) + prev[k - 1]);
    rows.push(row);
  }
  return rows;
}

export function stirling2(n: number, k: number): bigint {
  checkNat(n);
  checkNat(k, 'k');
  if (k > n) return ZERO;
  return stirling2Triangle(n)[n][k];
}

/** The number of surjections from an n-set onto an m-set: m!·S(n, m). */
export function surjectionCount(n: number, m: number): bigint {
  return factorial(m) * stirling2(n, m);
}

/** Bell number B(n): the number of partitions of an n-set (equivalently, of equivalence relations on it). */
export function bell(n: number): bigint {
  checkNat(n);
  const row = stirling2Triangle(n)[n];
  return row.reduce((a, b) => a + b, ZERO);
}

/** The number of derangements of n things (permutations with no fixed point): !n. */
export function derangements(n: number): bigint {
  checkNat(n);
  if (n === 0) return ONE;
  let a = ONE; // !0
  let b = ZERO; // !1
  for (let i = 2; i <= n; i++) {
    const c = BigInt(i - 1) * (a + b);
    a = b;
    b = c;
  }
  return b;
}

/** The nth Catalan number C(2n, n)/(n + 1). */
export function catalan(n: number): bigint {
  checkNat(n);
  return binomial(2 * n, n) / BigInt(n + 1);
}

/** A BigInt (or integer) with thin-space grouping: 1 307 674 368 000. */
export function formatBig(x: bigint | number): string {
  const s = typeof x === 'number' ? String(Math.trunc(x)) : x.toString();
  const neg = s.startsWith('-');
  const digits = neg ? s.slice(1) : s;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return neg ? `−${grouped}` : grouped;
}

/** BigInt to a JavaScript number (may lose precision above 2⁵³; Infinity beyond the double range). */
export function bigToNumber(x: bigint): number {
  return Number(x);
}

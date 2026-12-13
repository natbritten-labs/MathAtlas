/**
 * Irrationality by contradiction, run on numbers.
 *
 * √n: if √n = p/q with a = ⌊√n⌋ < √n, then also √n = (nq − ap)/(p − aq), and the new denominator
 * p − aq = q(√n − a) is a smaller positive integer. Repeating this forever would give an endless
 * decreasing list of positive integers, which cannot exist. Run on a fraction that is only close to
 * √n, the same step keeps the quantity p² − nq² nonzero (it is multiplied by −(n − a²) each time),
 * and the descent stops after finitely many steps.
 *
 * log_a b: if log_a b = p/q then a^p = b^q, which unique factorisation forbids unless a and b are
 * powers of one common base.
 */

/** ⌊√n⌋ for a non-negative BigInt, by Newton's method. */
export function isqrt(n: bigint): bigint {
  if (n < BigInt(0)) throw new RangeError('isqrt of a negative number');
  if (n < BigInt(2)) return n;
  // Start above √n and let Newton's method come down; it stops at ⌊√n⌋.
  let x = BigInt(1) << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const y = (x + n / x) / BigInt(2);
    if (y >= x) return x;
    x = y;
  }
}

export const isPerfectSquare = (n: bigint) => n >= BigInt(0) && isqrt(n) ** BigInt(2) === n;

interface DescentStep {
  p: bigint;
  q: bigint;
  /** p² − n q²: zero exactly when p/q = √n. */
  gap: bigint;
}

type DescentEnd =
  /** n is a perfect square and p/q equals √n: there is nothing to contradict. */
  | 'square'
  /** The fraction left the interval (a, a + 1), so the next denominator is not smaller and positive. */
  | 'left-interval'
  /** Ran the maximum number of steps. */
  | 'cap';

export interface Descent {
  n: bigint;
  a: bigint;
  steps: DescentStep[];
  end: DescentEnd;
}

/**
 * Run the descent p/q ↦ (nq − ap)/(p − aq) on the candidate fraction for √n, until the new
 * denominator stops being a smaller positive integer. Requires p, q ≥ 1 and n ≥ 1.
 */
export function rootDescent(n: bigint, p: bigint, q: bigint, maxSteps = 200): Descent {
  if (n < BigInt(1) || p < BigInt(1) || q < BigInt(1)) throw new RangeError('rootDescent needs n, p, q ≥ 1');
  const a = isqrt(n);
  const steps: DescentStep[] = [{ p, q, gap: p * p - n * q * q }];
  if (a * a === n) return { n, a, steps, end: 'square' };
  for (let i = 0; i < maxSteps; i++) {
    const nextQ = p - a * q;
    if (nextQ <= BigInt(0) || nextQ >= q) return { n, a, steps, end: 'left-interval' };
    const nextP = n * q - a * p;
    if (nextP <= BigInt(0)) return { n, a, steps, end: 'left-interval' };
    p = nextP;
    q = nextQ;
    steps.push({ p, q, gap: p * p - n * q * q });
  }
  return { n, a, steps, end: 'cap' };
}

/**
 * The convergents p/q of the continued fraction of √n with q ≤ maxQ: the best rational
 * approximations, each with p² − nq² small. For a perfect square, just √n/1.
 */
export function sqrtConvergents(n: bigint, maxQ: bigint): { p: bigint; q: bigint }[] {
  const a0 = isqrt(n);
  if (a0 * a0 === n) return [{ p: a0, q: BigInt(1) }];
  const out: { p: bigint; q: bigint }[] = [];
  // Standard recurrence for the continued fraction of √n: m, d, a.
  let m = BigInt(0);
  let d = BigInt(1);
  let a = a0;
  let [p0, p1] = [BigInt(1), a0];
  let [q0, q1] = [BigInt(0), BigInt(1)];
  while (q1 <= maxQ) {
    out.push({ p: p1, q: q1 });
    m = d * a - m;
    d = (n - m * m) / d;
    a = (a0 + m) / d;
    [p0, p1] = [p1, a * p1 + p0];
    [q0, q1] = [q1, a * q1 + q0];
  }
  return out;
}

/* ------------------------------------ log_a b ------------------------------------ */

/** If a = c^s and b = c^t for a common base c, the rational value t/s of log_a b (lowest terms); else null. */
export function rationalLog(a: number, b: number): { p: number; q: number } | null {
  if (a < 2 || b < 1) return null;
  if (b === 1) return { p: 0, q: 1 };
  // log_a b = p/q exactly when a^p = b^q. Compare prime exponent vectors.
  const factor = (x: number) => {
    const out = new Map<number, number>();
    for (let p = 2; p * p <= x; p++) {
      while (x % p === 0) {
        out.set(p, (out.get(p) ?? 0) + 1);
        x /= p;
      }
    }
    if (x > 1) out.set(x, (out.get(x) ?? 0) + 1);
    return out;
  };
  const fa = factor(a);
  const fb = factor(b);
  if (fa.size !== fb.size) return null;
  let ratio: { p: number; q: number } | null = null;
  for (const [prime, ea] of fa) {
    const eb = fb.get(prime);
    if (!eb) return null;
    // Need ea·p = eb·q, so p/q = eb/ea for every prime.
    const g = gcdNum(ea, eb);
    const r = { p: eb / g, q: ea / g };
    if (ratio && (ratio.p !== r.p || ratio.q !== r.q)) return null;
    ratio = r;
  }
  return ratio;
}

function gcdNum(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

export interface PowerRace {
  p: number;
  q: number;
  ap: bigint;
  bq: bigint;
  /** a^p compared with b^q: −1, 0 or 1. */
  compare: -1 | 0 | 1;
}

/** a^p and b^q exactly, for the reader's guess p/q at log_a b. */
export function powerRace(a: number, b: number, p: number, q: number): PowerRace {
  const ap = BigInt(a) ** BigInt(p);
  const bq = BigInt(b) ** BigInt(q);
  return { p, q, ap, bq, compare: ap < bq ? -1 : ap > bq ? 1 : 0 };
}

/**
 * For each denominator q up to maxQ, the numerator p making p/q closest to log_a b, and the
 * record-setting ones among them (each closer than every earlier q): the fractions that make
 * a^p and b^q nearly equal, such as 2¹⁹ ≈ 3¹² behind twelve-note equal temperament.
 */
export function bestLogApproximations(a: number, b: number, maxQ: number): { p: number; q: number; error: number }[] {
  const target = Math.log(b) / Math.log(a);
  const out: { p: number; q: number; error: number }[] = [];
  let best = Number.POSITIVE_INFINITY;
  for (let q = 1; q <= maxQ; q++) {
    const p = Math.round(target * q);
    const error = Math.abs(target - p / q);
    if (error < best - 1e-15) {
      best = error;
      out.push({ p, q, error });
    }
  }
  return out;
}

/** log₁₀ of a positive BigInt of any size, from its leading digits and its length. */
export function log10Big(x: bigint): number {
  const s = x.toString();
  return Math.log10(Number(s.slice(0, 15))) + (s.length - Math.min(15, s.length));
}

/** Parity of a BigInt: the contradiction for 2^p = 3^q is that one side is even and the other odd. */
export const isEven = (x: bigint) => (x & BigInt(1)) === BigInt(0);

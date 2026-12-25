/** The four and six exponentials: when can aᵗ and bᵗ be whole numbers together? */

/** n as [prime, exponent] pairs, for a small whole number n ≥ 2. */
export function factor(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let k = 0;
    while (n % p === 0) [n, k] = [n / p, k + 1];
    if (k) out.push([p, k]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** r/s in lowest terms with n = a^(r/s), or null if no fraction does it. */
export function ratioOfLogs(n: number, a: number): [number, number] | null {
  const [f, g] = [factor(n), factor(a)];
  if (f.length !== g.length || f.some(([p], i) => g[i][0] !== p)) return null;
  const [r, s] = [f[0][1], g[0][1]];
  if (f.some(([, k], i) => k * s !== g[i][1] * r)) return null;
  const d = gcd(r, s);
  return [r / d, s / d];
}
/** Is b^(r/s) a whole number? */
const wholePower = (b: number, [r, s]: readonly [number, number]) => factor(b).every(([, k]) => (k * r) % s === 0);

/* Fixed-point logarithms and exponentials with 120 bits after the point. Doubles are not enough here: 10^t passes 10^16. */
const W = BigInt(120);
const ONE = BigInt(1) << W;
const B0 = BigInt(0);
const B2 = BigInt(2);
const STEP = BigInt(7);
const logs: bigint[] = [B0, B0];
/** log n, built up from log n = log(n − 1) + 2 atanh(1/(2n − 1)). */
function bigLog(n: number): bigint {
  for (let k = logs.length; k <= n; k++) {
    const q = BigInt(2 * k - 1);
    let power = ONE / q;
    let sum = B0;
    for (let j = 1; power; j += 2, power /= q * q) sum += power / BigInt(j);
    logs.push(logs[k - 1] + B2 * sum);
  }
  return logs[n];
}
function taylor(x: bigint): bigint {
  let [sum, term] = [ONE, ONE];
  for (let k = 1; term; k++) sum += term = (term * x >> W) / BigInt(k);
  return sum;
}
let tables: [bigint[], bigint[]] | null = null;
/** The distance of e^x from the nearest whole number, for 0 ≤ x < 60. */
function offWhole(x: bigint): number {
  tables ??= [1, 2].map((k) => Array.from({ length: 128 }, (_, i) => taylor(BigInt(i) << (W - BigInt(k) * STEP)))) as [bigint[], bigint[]];
  const ln2 = bigLog(2);
  const doublings = x / ln2;
  const rest = x - doublings * ln2;
  const [i, low] = [rest >> (W - STEP), rest & ((ONE >> STEP) - BigInt(1))];
  const [j, small] = [low >> (W - B2 * STEP), low & ((ONE >> (B2 * STEP)) - BigInt(1))];
  const v = ((((tables[0][Number(i)] * tables[1][Number(j)]) >> W) * taylor(small)) >> W) << doublings;
  const part = v & (ONE - BigInt(1));
  const off = part * B2 > ONE ? ONE - part : part;
  return Number(off >> BigInt(60)) / 2 ** 60;
}

export interface Try {
  /** aᵗ, a whole number that fixes t. */
  n: number;
  t: number;
  /** Distance of the worst of the other powers from a whole number. */
  off: number;
  /** All of them are whole numbers, exactly. */
  hit: boolean;
}
/** Let aᵗ run through 2, 3, 4, …, and look at bᵗ for the other bases. */
export function togetherWhole(a: number, others: readonly number[], most: number): Try[] {
  const out: Try[] = [];
  for (let n = 2; n <= most; n++) {
    const t = Math.log(n) / Math.log(a);
    // If n is no rational power of a, then a whole bᵗ would need b^t = m with log n · log b = log m · log a.
    // That can only be ruled out in general by the theorem; an exact hit is found when b is itself tied to a or n.
    const link = ratioOfLogs(n, a);
    const hit = others.every((b) => {
      if (link) return wholePower(b, link);
      const tie = ratioOfLogs(b, a);
      return !!tie && wholePower(n, tie);
    });
    const off = hit ? 0 : Math.max(...others.map((b) => {
      const v = Math.exp(t * Math.log(b));
      return v < 1e6 ? Math.abs(v - Math.round(v)) : offWhole((bigLog(n) * bigLog(b)) / bigLog(a));
    }));
    out.push({ n, t, off, hit });
  }
  return out;
}

export interface LogPoint {
  m: number;
  n: number;
  /** The points on one exact ray share a key. */
  key: string;
  slope: number;
}
/** The points (log m, log n) for 2 ≤ m < n ≤ size, ordered by the slope of their ray. */
export function logPoints(size: number): LogPoint[] {
  const out: LogPoint[] = [];
  for (let m = 2; m <= size; m++)
    for (let n = m + 1; n <= size; n++) {
      const tie = ratioOfLogs(n, m);
      let key = tie ? tie.join('/') : '';
      if (!tie) {
        const g = [...factor(m), ...factor(n)].reduce((s, [, k]) => gcd(s, k), 0);
        key = `${Math.round(m ** (1 / g))},${Math.round(n ** (1 / g))}`;
      }
      out.push({ m, n, key, slope: Math.log(n) / Math.log(m) });
    }
  return out.sort((p, q) => p.slope - q.slope || p.m - q.m);
}
/** The two points on different rays whose rays are closest, by angle. */
export function closestRays(points: readonly LogPoint[], keep = 5): { p: LogPoint; q: LogPoint; angle: number }[] {
  const out: { p: LogPoint; q: LogPoint; angle: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    if (p.key !== q.key) out.push({ p, q, angle: Math.atan(q.slope) - Math.atan(p.slope) });
  }
  return out.sort((a, b) => a.angle - b.angle).slice(0, keep);
}

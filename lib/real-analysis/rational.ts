/** Exact fractions of whole numbers of any size, and the tree that lists them all. */
export interface Q {
  n: bigint;
  /** Always positive, and in lowest terms with n. */
  d: bigint;
}

export const big = (v: number | string) => BigInt(v);
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);
export const absBig = (a: bigint) => (a < ZERO ? -a : a);
export const gcd = (a: bigint, b: bigint): bigint => {
  let [x, y] = [absBig(a), absBig(b)];
  while (y !== ZERO) [x, y] = [y, x % y];
  return x;
};
/** base to a whole power that is not negative (the ** operator is not available for this build target). */
export function powBig(base: bigint | number, k: number): bigint {
  let r = ONE;
  let b = BigInt(base);
  for (let e = k; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) r *= b;
    b *= b;
  }
  return r;
}
export const bitLength = (a: bigint) => (a === ZERO ? 0 : absBig(a).toString(16).length * 4 - Math.clz32(parseInt(absBig(a).toString(16)[0], 16)) + 28);
/** Division rounded towards −∞. */
export const floorDiv = (a: bigint, b: bigint) => {
  const q = a / b;
  return a % b !== ZERO && a < ZERO !== b < ZERO ? q - ONE : q;
};

export function q(n: bigint | number, d: bigint | number = 1): Q {
  const [a, b] = [BigInt(n), BigInt(d)];
  if (b === ZERO) throw new Error('A fraction cannot have 0 underneath');
  const g = gcd(a, b) * (b < ZERO ? -ONE : ONE);
  return { n: a / g, d: b / g };
}
export const addQ = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const subQ = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mulQ = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
export const divQ = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
export const cmpQ = (a: Q, b: Q) => {
  const t = a.n * b.d - b.n * a.d;
  return t > ZERO ? 1 : t < ZERO ? -1 : 0;
};
export const mediant = (a: Q, b: Q) => q(a.n + b.n, a.d + b.d);
export const textQ = (a: Q) => (a.d === ONE ? String(a.n) : `${a.n}/${a.d}`).replace('-', '−');

/** The nearest double, or very close to it, for fractions of any size. */
export function toNumber(a: Q): number {
  if (a.n === ZERO) return 0;
  const shift = 64 - bitLength(a.n) + bitLength(a.d);
  const m = shift >= 0 ? (a.n << BigInt(shift)) / a.d : a.n / (a.d << BigInt(-shift));
  const half = Math.trunc(-shift / 2);
  return Number(m) * 2 ** half * 2 ** (-shift - half);
}

/** The exact value of a double, or of a decimal such as "0.1" when given as text. */
export function exact(x: number | string): Q {
  if (typeof x === 'string') {
    const m = /^([-−]?)(\d*)\.?(\d*)$/.exec(x.trim());
    if (!m || !(m[2] + m[3])) throw new Error(`“${x}” is not a decimal`);
    const v = q(BigInt(m[2] + m[3]), powBig(10, m[3].length));
    return m[1] ? { n: -v.n, d: v.d } : v;
  }
  if (!Number.isFinite(x)) throw new Error('not a finite number');
  if (x === 0) return q(0);
  const e = Math.floor(Math.log2(Math.abs(x)));
  const s = 60 - e;
  const m = BigInt(s > 1000 ? x * 2 ** 1000 * 2 ** (s - 1000) : x * 2 ** s);
  return s >= 0 ? q(m, ONE << BigInt(s)) : q(m << BigInt(-s));
}

/** Decimal digits of a fraction, cut off (not rounded) after `places`. */
export function decimalQ(a: Q, places: number): string {
  const t = (absBig(a.n) * powBig(10, places)) / a.d;
  const s = t.toString().padStart(places + 1, '0');
  return (a.n < ZERO && t !== ZERO ? '−' : '') + s.slice(0, s.length - places) + (places ? `.${s.slice(-places)}` : '');
}

/** The digits of a fraction before and after they start to repeat. */
export function repeating(a: Q, limit = 2000): { whole: string; start: string; cycle: string } | null {
  const n = absBig(a.n);
  let r = n % a.d;
  const seen = new Map<bigint, number>();
  let digits = '';
  while (r !== ZERO && !seen.has(r)) {
    if (digits.length >= limit) return null;
    seen.set(r, digits.length);
    r *= TEN;
    digits += r / a.d;
    r %= a.d;
  }
  const at = r === ZERO ? digits.length : seen.get(r)!;
  return { whole: (a.n < ZERO ? '−' : '') + n / a.d, start: digits.slice(0, at), cycle: digits.slice(at) };
}

/** The fraction with the smallest denominator strictly between two others: the first one the Stern–Brocot tree meets there. */
export function simplestBetween(a: Q, b: Q): Q {
  if (cmpQ(a, b) >= 0) throw new Error('the first number must be the smaller');
  const whole = floorDiv(a.n, a.d);
  const next = q(whole + ONE);
  if (cmpQ(next, b) < 0) {
    // several whole numbers may fit; take the one nearest 0
    if (a.n < ZERO && b.n > ZERO) return q(0);
    if (b.n <= ZERO) {
      const top = -floorDiv(-b.n, b.d) - ONE;
      return q(top);
    }
    return next;
  }
  const f0 = subQ(a, q(whole));
  const f1 = subQ(b, q(whole));
  // both lie in [whole, whole + 1]: turn them over, 1/f1 < 1/x < 1/f0
  if (f0.n === ZERO) return addQ(q(whole), q(ONE, floorDiv(f1.d, f1.n) + ONE));
  return addQ(q(whole), divQ(q(1), simplestBetween(divQ(q(1), f1), divQ(q(1), f0))));
}

/** Whole numbers a₀; a₁, a₂, … of the continued fraction of a fraction. */
export function continuedQ(a: Q, limit = 200): bigint[] {
  const out: bigint[] = [];
  let [n, d] = [a.n, a.d];
  while (d !== ZERO && out.length < limit) {
    const w = floorDiv(n, d);
    out.push(w);
    [n, d] = [d, n - w * d];
  }
  return out;
}

export function convergents(terms: readonly bigint[]): Q[] {
  let [p0, q0, p1, q1] = [ZERO, ONE, ONE, ZERO];
  return terms.map((t) => {
    [p0, q0, p1, q1] = [p1, q1, t * p1 + p0, t * q1 + q0];
    return { n: p1, d: q1 };
  });
}

/** Every fraction in [lo, hi] with denominator at most `most`, in order. Gives up (complete: false) after `limit`. */
export function fractionsBetween(lo: Q, hi: Q, most: bigint, limit = 4000): { list: Q[]; complete: boolean } {
  const list: Q[] = [];
  let complete = true;
  const inside = (x: Q) => cmpQ(x, lo) >= 0 && cmpQ(x, hi) <= 0;
  // neighbours a < b in the tree; everything between them has denominator at least a.d + b.d
  const go = (a: Q, b: Q, depth: number) => {
    if (a.d + b.d > most || cmpQ(b, lo) <= 0 || cmpQ(a, hi) >= 0) return;
    if (list.length >= limit || depth > 4000) {
      complete = false;
      return;
    }
    let m = mediant(a, b);
    // where the window lies far along a run of mediants, step along the run in one go
    if (cmpQ(m, lo) < 0) {
      const k = runTo(a, b, lo);
      if (k > ONE) {
        const a2 = { n: a.n + k * b.n, d: a.d + k * b.d };
        if (a2.d > most) return;
        go(a2, b, depth + 1);
        return;
      }
    } else if (cmpQ(m, hi) > 0) {
      const k = runTo({ n: -b.n, d: b.d }, { n: -a.n, d: a.d }, { n: -hi.n, d: hi.d });
      if (k > ONE) {
        const b2 = { n: b.n + k * a.n, d: b.d + k * a.d };
        if (b2.d > most) return;
        go(a, b2, depth + 1);
        return;
      }
    }
    m = { n: a.n + b.n, d: a.d + b.d };
    go(a, m, depth + 1);
    if (inside(m)) list.push(m);
    go(m, b, depth + 1);
  };
  const first = floorDiv(lo.n, lo.d);
  const last = -floorDiv(-hi.n, hi.d);
  for (let w = first; w <= last && complete; w += ONE) {
    if (inside(q(w))) list.push(q(w));
    if (w < last) go(q(w), q(w + ONE), 0);
  }
  return { list, complete };
}
/** The most steps k with (a + k·b) still below x, moving a towards b. */
function runTo(a: Q, b: Q, x: Q): bigint {
  const gain = b.n * x.d - x.n * b.d;
  if (gain <= ZERO) return ONE;
  return (x.n * a.d - a.n * x.d - ONE) / gain;
}

/** Multiplying whole numbers: splitting them into parts, and doing it through values at points. */

/** Parse up to `max` digits, or say what is wrong. */
export function readDigits(text: string, max: number): { digits: string } | { error: string } {
  const t = text.replace(/[\s,]/g, '');
  if (!t) return { error: 'type a whole number' };
  if (!/^\d+$/.test(t)) return { error: 'use the digits 0 to 9 only' };
  if (t.length > max) return { error: `use at most ${max} digits` };
  return { digits: t.replace(/^0+(?=\d)/, '') };
}

export interface KaratsubaNode {
  x: bigint;
  y: bigint;
  product: bigint;
  /** Length in digits of the longer factor. */
  digits: number;
  /** Digits below the cut. */
  cut: number;
  /** High × high, low × low, and (high + low)(high + low); empty for a leaf. */
  children: KaratsubaNode[];
}

const POW = (k: number) => BigInt(10) ** BigInt(k);
const length = (x: bigint) => x.toString().length;

/**
 * The whole tree of products Karatsuba's method makes, down to `stop`-digit factors. A sum such as
 * 56 + 78 = 134 can carry one digit past the cut; that leading 1 only adds shifted copies of the other
 * factor, so the product below works on the last `cut` digits and the tree keeps three branches per level.
 */
export function karatsubaTree(x: bigint, y: bigint, stop = 1, width = Math.max(length(x), length(y))): KaratsubaNode {
  const digits = width;
  if (digits <= Math.max(1, stop)) return { x, y, product: x * y, digits, cut: 0, children: [] };
  const cut = Math.ceil(digits / 2);
  const base = POW(cut);
  const [x1, x0, y1, y0] = [x / base, x % base, y / base, y % base];
  const [sx, sy] = [x1 + x0, y1 + y0];
  const [cx, cy, lx, ly] = [sx / base, sy / base, sx % base, sy % base];
  const children = [karatsubaTree(x1, y1, stop, cut), karatsubaTree(x0, y0, stop, cut), karatsubaTree(lx, ly, stop, cut)];
  const [high, low, small] = children.map((c) => c.product);
  const both = cx * cy * base * base + (cx * ly + cy * lx) * base + small;
  return { x, y, digits, cut, children, product: high * base * base + (both - high - low) * base + low };
}

export const leaves = (t: KaratsubaNode): number => (t.children.length ? t.children.reduce((s, c) => s + leaves(c), 0) : 1);

/** An exact fraction. */
export interface Fraction {
  n: bigint;
  d: bigint;
}
const gcd = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < BigInt(0) ? -a : a, b < BigInt(0) ? -b : b];
  while (y) [x, y] = [y, x % y];
  return x || BigInt(1);
};
export function fraction(n: bigint | number, d: bigint | number = 1): Fraction {
  let [a, b] = [BigInt(n), BigInt(d)];
  if (!b) throw new Error('division by zero');
  if (b < BigInt(0)) [a, b] = [-a, -b];
  const g = gcd(a, b);
  return { n: a / g, d: b / g };
}
export const plus = (x: Fraction, y: Fraction) => fraction(x.n * y.d + y.n * x.d, x.d * y.d);
export const times = (x: Fraction, y: Fraction) => fraction(x.n * y.n, x.d * y.d);
export const showFraction = ({ n, d }: Fraction) => (d === BigInt(1) ? `${n}` : `${n}/${d}`);
export const toNumber = ({ n, d }: Fraction) => Number(n) / Number(d);

/** Cut a number into `parts` pieces of equal length, lowest first. */
export function cutDigits(x: bigint, parts: number, size: number): bigint[] {
  const base = POW(size);
  return Array.from({ length: parts }, (_, i) => (x / base ** BigInt(i)) % base);
}

/** Andrei Toom's points: 0, 1, −1, 2, −2, … */
export const toomPoints = (parts: number): number[] => Array.from({ length: 2 * parts - 1 }, (_, i) => (i % 2 ? (i + 1) / 2 : -i / 2) + 0);

export interface ToomStep {
  size: number;
  a: bigint[];
  b: bigint[];
  /** The value of each piece-polynomial at each point, and the 2·parts − 1 products. */
  values: { at: number; a: bigint; b: bigint; product: bigint }[];
  /** Coefficients of the product polynomial, recovered from the values. */
  c: bigint[];
  product: bigint;
}

/** Multiply by cutting into `parts` pieces, taking values at 2·parts − 1 points, and interpolating exactly. */
export function toomCook(x: bigint, y: bigint, parts: number): ToomStep {
  const size = Math.max(1, Math.ceil(Math.max(length(x), length(y)) / parts));
  const a = cutDigits(x, parts, size);
  const b = cutDigits(y, parts, size);
  const value = (c: bigint[], t: number) => c.reduceRight((s, v) => s * BigInt(t) + v, BigInt(0));
  const values = toomPoints(parts).map((at) => {
    const [va, vb] = [value(a, at), value(b, at)];
    return { at, a: va, b: vb, product: va * vb };
  });
  const c = interpolate(values.map((v) => ({ at: v.at, value: v.product })));
  return { size, a, b, values, c, product: c.reduceRight((s, v) => s * POW(size) + v, BigInt(0)) };
}

/** The whole-number coefficients of the polynomial through some points, by Lagrange's formula in fractions. */
export function interpolate(points: readonly { at: number; value: bigint }[]): bigint[] {
  const out = points.map(() => fraction(0));
  points.forEach((p, i) => {
    let basis = [fraction(1)];
    let below = 1;
    points.forEach((q, j) => {
      if (i === j) return;
      below *= p.at - q.at;
      basis = Array.from({ length: basis.length + 1 }, (_, k) => plus(k ? basis[k - 1] : fraction(0), times(fraction(-q.at), basis[k] ?? fraction(0))));
    });
    const scale = fraction(p.value, below);
    basis.forEach((c, k) => (out[k] = plus(out[k], times(c, scale))));
  });
  return out.map((f) => {
    if (f.d !== BigInt(1)) throw new Error('not whole');
    return f.n;
  });
}

/** Cutting in k pieces makes 2k − 1 products of size 1/k. */
export const toomExponent = (parts: number): number => Math.log(2 * parts - 1) / Math.log(parts);

/** Number transform modulo a prime: powers of a root of unity take the place of points on a circle. */
export interface Transform {
  prime: number;
  root: number;
  size: number;
}
export const SEVENTEEN: Transform = { prime: 257, root: 249, size: 16 };
/** Sixteen points modulo 65,537, roomy enough for the digit sums of two 8-digit numbers. */
export const CLOCK: Transform = { prime: 65537, root: 64, size: 16 };

export const powMod = (b: number, e: number, m: number): number => {
  let r = 1;
  for (let x = b % m; e > 0; e = Math.floor(e / 2), x = (x * x) % m) if (e % 2) r = (r * x) % m;
  return r;
};

/** Values of a polynomial at 1, r, r², …, modulo the prime. */
export function transform(c: readonly number[], { prime, root, size }: Transform): number[] {
  return Array.from({ length: size }, (_, k) => {
    const x = powMod(root, k, prime);
    let v = 0;
    for (let i = c.length - 1; i >= 0; i--) v = (v * x + c[i]) % prime;
    return v;
  });
}
export function untransform(v: readonly number[], t: Transform): number[] {
  const back = transform(v, { ...t, root: powMod(t.root, t.size - 1, t.prime) });
  const inv = powMod(t.size, t.prime - 2, t.prime);
  return back.map((x) => (x * inv) % t.prime);
}

/**
 * Upper bounds on the steps a multitape Turing machine needs to multiply two n-bit numbers, written as
 * n × overhead, with every constant set to 1. L = log₂ n may be enormous, so it is what these take.
 */
export const OVERHEADS = {
  karatsuba: (L: number) => 2 ** Math.min(1000, (Math.log2(3) - 1) * L),
  schonhageStrassen: (L: number) => L * Math.max(1, Math.log2(Math.max(2, L))),
  harveyHoeven: (L: number) => L,
  root: (L: number) => Math.sqrt(L),
} as const;

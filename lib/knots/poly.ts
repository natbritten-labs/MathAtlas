/**
 * Laurent polynomials with integer coefficients in one variable: c[0]·x^low + c[1]·x^(low+1) + ….
 *
 * Coefficients are JavaScript numbers. Every operation checks that they stay safe integers
 * (below 2⁵³), so a result is either exact or an error, never silently rounded.
 */

export interface Laurent {
  /** Exponent of c[0]. */
  readonly low: number;
  /** Coefficients from x^low upwards; no zero at either end (the zero polynomial is []). */
  readonly c: readonly number[];
}

export class PolynomialOverflowError extends Error {
  constructor() {
    super('A coefficient grew beyond exact integer range.');
  }
}

function safe(v: number): number {
  if (!Number.isSafeInteger(v)) throw new PolynomialOverflowError();
  return v === 0 ? 0 : v; // turn −0 into 0
}

/** Strips zeros from both ends and normalises the zero polynomial. */
export function lp(low: number, c: readonly number[]): Laurent {
  let a = 0;
  let b = c.length;
  while (a < b && c[a] === 0) a++;
  while (b > a && c[b - 1] === 0) b--;
  if (a === b) return ZERO;
  return { low: low + a, c: c.slice(a, b).map(safe) };
}

export const ZERO: Laurent = { low: 0, c: [] };
export const ONE: Laurent = { low: 0, c: [1] };

/** The monomial k·x^e. */
export const mono = (e: number, k = 1): Laurent => lp(e, [k]);

export const isZero = (p: Laurent) => p.c.length === 0;

/** Highest exponent (−∞ for the zero polynomial). */
export const high = (p: Laurent) => (p.c.length ? p.low + p.c.length - 1 : -Infinity);

export function add(p: Laurent, q: Laurent): Laurent {
  if (isZero(p)) return q;
  if (isZero(q)) return p;
  const low = Math.min(p.low, q.low);
  const top = Math.max(high(p), high(q));
  const c = new Array(top - low + 1).fill(0);
  p.c.forEach((v, i) => (c[p.low - low + i] += v));
  q.c.forEach((v, i) => (c[q.low - low + i] += v));
  return lp(low, c);
}

export const scale = (p: Laurent, k: number): Laurent => lp(p.low, p.c.map((v) => v * k));
export const neg = (p: Laurent): Laurent => scale(p, -1);
export const sub = (p: Laurent, q: Laurent): Laurent => add(p, neg(q));
/** Multiplies by x^e. */
export const shift = (p: Laurent, e: number): Laurent => (isZero(p) ? p : { low: p.low + e, c: p.c });

export function mul(p: Laurent, q: Laurent): Laurent {
  if (isZero(p) || isZero(q)) return ZERO;
  const c = new Array(p.c.length + q.c.length - 1).fill(0);
  for (let i = 0; i < p.c.length; i++) {
    const a = p.c[i];
    if (a === 0) continue;
    for (let j = 0; j < q.c.length; j++) c[i + j] += a * q.c[j];
  }
  return lp(p.low + q.low, c);
}

export function pow(p: Laurent, n: number): Laurent {
  let out = ONE;
  for (let i = 0; i < n; i++) out = mul(out, p);
  return out;
}

export const equals = (p: Laurent, q: Laurent) => p.low === q.low && p.c.length === q.c.length && p.c.every((v, i) => v === q.c[i]);

/** Replaces x by x^k (k may be negative: k = −1 is the mirror substitution x → 1/x). */
export function substitutePower(p: Laurent, k: number): Laurent {
  if (isZero(p)) return p;
  if (k === 0) return lp(0, [p.c.reduce((s, v) => s + v, 0)]);
  const terms = p.c.map((v, i) => [(p.low + i) * k, v] as const);
  const low = Math.min(...terms.map((t) => t[0]));
  const top = Math.max(...terms.map((t) => t[0]));
  const c = new Array(top - low + 1).fill(0);
  for (const [e, v] of terms) c[e - low] += v;
  return lp(low, c);
}

/** Exact division by x^k ± ... is not needed here; dividing every exponent by d is. */
export function divideExponents(p: Laurent, d: number): Laurent {
  if (isZero(p)) return p;
  const c: number[] = [];
  let low = Infinity;
  p.c.forEach((v, i) => {
    if (v === 0) return;
    const e = p.low + i;
    if (e % d !== 0) throw new Error(`Exponent ${e} is not divisible by ${d}`);
    low = Math.min(low, e / d);
  });
  p.c.forEach((v, i) => {
    if (v === 0) return;
    const e = (p.low + i) / d - low;
    while (c.length <= e) c.push(0);
    c[e] += v;
  });
  return lp(low, c);
}

/** Value at x = v (floating point). */
export function evaluate(p: Laurent, v: number): number {
  let s = 0;
  p.c.forEach((k, i) => (s += k * Math.pow(v, p.low + i)));
  return s;
}

/** Sum of coefficients, i.e. the value at x = 1, exactly. */
export const atOne = (p: Laurent) => p.c.reduce((s, v) => s + v, 0);

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Superscript digits with a superscript minus, e.g. −3 → ⁻³. */
export function superscript(n: number): string {
  const digits = String(Math.abs(n))
    .split('')
    .map((d) => SUPERSCRIPT[Number(d)])
    .join('');
  return n < 0 ? `⁻${digits}` : digits;
}

/**
 * Formats with the highest power first, e.g. "−t⁻⁴ + t⁻³ + t⁻¹". `half` treats the exponents as
 * halves (for polynomials in t^½, written with a fraction slash).
 */
export function format(p: Laurent, variable = 't', { ascending = false, half = false }: { ascending?: boolean; half?: boolean } = {}): string {
  if (isZero(p)) return '0';
  const idx = p.c.map((_, i) => i);
  if (!ascending) idx.reverse();
  let out = '';
  for (const i of idx) {
    const k = p.c[i];
    if (k === 0) continue;
    const e = p.low + i;
    let power: string;
    if (e === 0) power = '';
    else if (half && e % 2 !== 0) power = `${variable}${e < 0 ? '⁻' : ''}${superscript(Math.abs(e))}ᐟ²`;
    else {
      const ee = half ? e / 2 : e;
      power = ee === 1 ? variable : `${variable}${superscript(ee)}`;
    }
    const mag = Math.abs(k);
    const body = power === '' ? String(mag) : mag === 1 ? power : `${mag}${power}`;
    if (out === '') out = k < 0 ? `−${body}` : body;
    else out += k < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out;
}

/** Span: highest minus lowest exponent (0 for monomials and zero). */
export const span = (p: Laurent) => (isZero(p) ? 0 : p.c.length - 1);

// ---------------------------------------------------------------------------
// Two-variable Laurent polynomials, for HOMFLY-PT: keys "a,z" → coefficient.
// ---------------------------------------------------------------------------

export type Laurent2 = ReadonlyMap<string, number>;

const key2 = (a: number, z: number) => `${a},${z}`;
const unkey2 = (k: string) => k.split(',').map(Number) as [number, number];

export function l2(entries: Iterable<[number, number, number]>): Laurent2 {
  const m = new Map<string, number>();
  for (const [a, z, k] of entries) {
    const key = key2(a, z);
    const v = safe((m.get(key) ?? 0) + k);
    if (v === 0) m.delete(key);
    else m.set(key, v);
  }
  return m;
}

export const terms2 = (p: Laurent2): [number, number, number][] => [...p].map(([k, v]) => [...unkey2(k), v]);

export const add2 = (p: Laurent2, q: Laurent2): Laurent2 => l2([...terms2(p), ...terms2(q)]);

export function mul2(p: Laurent2, q: Laurent2): Laurent2 {
  const out: [number, number, number][] = [];
  for (const [a1, z1, k1] of terms2(p)) for (const [a2, z2, k2] of terms2(q)) out.push([a1 + a2, z1 + z2, k1 * k2]);
  return l2(out);
}

export const monomial2 = (a: number, z: number, k = 1): Laurent2 => l2([[a, z, k]]);

export function equals2(p: Laurent2, q: Laurent2): boolean {
  if (p.size !== q.size) return false;
  for (const [k, v] of p) if (q.get(k) !== v) return false;
  return true;
}

/**
 * Formats a polynomial in a and z, grouped by powers of z, e.g. "(2a² − a⁴) + a²z²". `names` sets the
 * two variable names.
 */
export function format2(p: Laurent2, names: [string, string] = ['a', 'z']): string {
  if (p.size === 0) return '0';
  const byZ = new Map<number, [number, number][]>();
  for (const [a, z, k] of terms2(p)) {
    if (!byZ.has(z)) byZ.set(z, []);
    byZ.get(z)!.push([a, k]);
  }
  const zs = [...byZ.keys()].sort((x, y) => x - y);
  const parts = zs.map((z) => {
    const inner = byZ.get(z)!.sort((x, y) => x[0] - y[0]);
    const low = inner[0][0];
    const c = new Array(inner[inner.length - 1][0] - low + 1).fill(0);
    for (const [a, k] of inner) c[a - low] = k;
    const poly = format(lp(low, c), names[0], { ascending: true });
    const zp = z === 0 ? '' : z === 1 ? names[1] : `${names[1]}${superscript(z)}`;
    if (zp === '') return inner.length > 1 ? `(${poly})` : poly;
    if (inner.length > 1) return `(${poly})${zp}`;
    if (poly === '1') return zp;
    if (poly === '−1') return `−${zp}`;
    return `${poly}${zp}`;
  });
  return parts.join(' + ').replace(/\+ −/g, '− ');
}

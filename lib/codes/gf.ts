/**
 * Arithmetic in the finite fields GF(2^m), 2 ≤ m ≤ 8. Elements are the integers 0 … 2^m − 1, read as
 * polynomials over GF(2): bit i is the coefficient of x^i. Addition is XOR. Multiplication is
 * polynomial multiplication reduced by a fixed polynomial of degree m.
 */

/** Multiply without carries: long multiplication where columns are added by XOR. */
export function carrylessMultiply(a: number, b: number): number {
  let r = 0;
  for (let i = 0; b >> i; i++) if ((b >> i) & 1) r ^= a << i;
  return r;
}

export const degree = (p: number): number => (p === 0 ? -1 : 31 - Math.clz32(p));

/** Remainder of a on division by the polynomial m, over GF(2). */
export function reduce(a: number, m: number): number {
  const d = degree(m);
  let r = a;
  while (degree(r) >= d) r ^= m << (degree(r) - d);
  return r;
}

export const multiplyMod = (a: number, b: number, m: number): number => reduce(carrylessMultiply(a, b), m);

/** Smallest-degree nontrivial factor of a polynomial over GF(2), or null when it is irreducible. */
export function smallestFactor(p: number): number | null {
  const d = degree(p);
  for (let f = 2; degree(f) * 2 <= d; f++) if (reduce(p, f) === 0) return f;
  return null;
}

/** The powers 1, x, x², … modulo p until one repeats: the full list has 2^m − 1 entries when x is a generator. */
export function powersOfX(p: number): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  let v = 1;
  while (!seen.has(v) && out.length < 256) {
    seen.add(v);
    out.push(v);
    v = multiplyMod(v, 2, p);
  }
  return out;
}

export interface Field {
  m: number;
  /** Number of elements, 2^m. */
  size: number;
  modulus: number;
  /** exp[i] = x^i, repeated once so sums of two logs need no reduction. */
  exp: readonly number[];
  /** log[a] for a ≠ 0. log[0] is −1 and must not be used. */
  log: readonly number[];
  mul: (a: number, b: number) => number;
  div: (a: number, b: number) => number;
  inv: (a: number) => number;
  /** x^e for any integer e. */
  pow: (e: number) => number;
}

/** Build a field from a polynomial for which x is a generator. Throws for any other polynomial. */
export function makeField(m: number, modulus: number): Field {
  const size = 1 << m;
  const powers = powersOfX(modulus);
  if (degree(modulus) !== m || powers.length !== size - 1 || powers.includes(0)) throw new Error('x does not generate a field for this polynomial');
  const n = size - 1;
  const exp = [...powers, ...powers];
  const log: number[] = new Array<number>(size).fill(-1);
  powers.forEach((v, i) => (log[v] = i));
  const inv = (a: number) => {
    if (a === 0) throw new Error('zero has no inverse');
    return exp[(n - log[a]) % n];
  };
  const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : exp[log[a] + log[b]]);
  return { m, size, modulus, exp, log, mul, inv, div: (a, b) => mul(a, inv(b)), pow: (e) => exp[((e % n) + n) % n] };
}

/** The field QR codes use: x⁸ + x⁴ + x³ + x² + 1. */
export const GF256 = makeField(8, 0x11d);
/** The sixteen-element field, for demos small enough to show whole. */
export const GF16 = makeField(4, 0b10011);

/* Polynomials over a field, lowest-degree coefficient first. */

export function polyEval(f: Field, p: readonly number[], x: number): number {
  let v = 0;
  for (let i = p.length - 1; i >= 0; i--) v = f.mul(v, x) ^ p[i];
  return v;
}

export function polyMul(f: Field, a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] ^= f.mul(x, y))));
  return out;
}

/** "x⁴ + x + 1" for the bits of p. */
export function polyText(p: number, variable = 'x'): string {
  if (p === 0) return '0';
  const parts: string[] = [];
  for (let i = degree(p); i >= 0; i--) if ((p >> i) & 1) parts.push(i === 0 ? '1' : i === 1 ? variable : `${variable}${String(i).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`);
  return parts.join(' + ');
}

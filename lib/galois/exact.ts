/** Exact fractions and polynomials over them. Coefficients run from the constant term up. */
export const Z0 = BigInt(0);
export const Z1 = BigInt(1);
export const big = (n: number): bigint => BigInt(n);
export const absB = (a: bigint): bigint => (a < Z0 ? -a : a);
export function gcdB(a: bigint, b: bigint): bigint {
  [a, b] = [absB(a), absB(b)];
  while (b !== Z0) [a, b] = [b, a % b];
  return a;
}
export interface Rat { readonly n: bigint; readonly d: bigint }
export function rat(n: bigint | number, d: bigint | number = 1): Rat {
  const [a, b] = [BigInt(n), BigInt(d)];
  if (b === Z0) throw new Error('Division by zero');
  const g = gcdB(a, b) || Z1;
  return b < Z0 ? { n: -a / g, d: -b / g } : { n: a / g, d: b / g };
}
export const R0: Rat = rat(0);
export const R1: Rat = rat(1);
export const isZero = (a: Rat) => a.n === Z0;
export const same = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const addR = (a: Rat, b: Rat): Rat => (isZero(a) ? b : isZero(b) ? a : rat(a.n * b.d + b.n * a.d, a.d * b.d));
export const negR = (a: Rat): Rat => ({ n: -a.n, d: a.d });
export const subR = (a: Rat, b: Rat): Rat => addR(a, negR(b));
export const mulR = (a: Rat, b: Rat): Rat => (isZero(a) || isZero(b) ? R0 : rat(a.n * b.n, a.d * b.d));
export const divR = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
/** The nearest ordinary number, also for very long numerators and denominators. */
export function num(a: Rat): number {
  const cut = Math.max(0, Math.max(absB(a.n).toString(2).length, a.d.toString(2).length) - 1000);
  if (!cut) return Number(a.n) / Number(a.d);
  return Number(a.n >> BigInt(cut)) / Number(a.d >> BigInt(cut));
}
export const showR = (a: Rat): string => `${a.n < Z0 ? '−' : ''}${absB(a.n)}${a.d === Z1 ? '' : `/${a.d}`}`;
export function readR(text: string): Rat | null {
  const m = /^\s*([-−+]?)\s*(\d{1,30})(?:\s*\/\s*(\d{1,30})|\.(\d{1,20}))?\s*$/.exec(text);
  if (!m || (m[3] && /^0+$/.test(m[3]))) return null;
  const v = m[4] ? rat(BigInt(m[2] + m[4]), BigInt(10) ** BigInt(m[4].length)) : rat(BigInt(m[2]), BigInt(m[3] ?? 1));
  return /[-−]/.test(m[1]) ? negR(v) : v;
}

export type Poly = readonly Rat[];
export const poly = (...c: number[]): Rat[] => trim(c.map((v) => rat(v)));
export function trim(p: readonly Rat[]): Rat[] {
  let n = p.length;
  while (n && isZero(p[n - 1])) n--;
  return p.slice(0, n);
}
export const deg = (p: Poly) => p.length - 1;
export const addP = (a: Poly, b: Poly): Rat[] => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => addR(a[i] ?? R0, b[i] ?? R0)));
export const scaleP = (a: Poly, k: Rat): Rat[] => trim(a.map((c) => mulR(c, k)));
export const subP = (a: Poly, b: Poly): Rat[] => addP(a, b.map(negR));
export function mulP(a: Poly, b: Poly): Rat[] {
  if (!a.length || !b.length) return [];
  const out = new Array<Rat>(a.length + b.length - 1).fill(R0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = addR(out[i + j], mulR(x, y)))));
  return trim(out);
}
export function divP(a: Poly, b: Poly): { q: Rat[]; r: Rat[] } {
  const r = a.slice();
  const n = deg(b);
  const q = new Array<Rat>(Math.max(0, a.length - n)).fill(R0);
  for (let i = r.length - 1; i >= n; i--) {
    const c = divR(r[i], b[n]);
    q[i - n] = c;
    if (!isZero(c)) for (let j = 0; j <= n; j++) r[i - n + j] = subR(r[i - n + j], mulR(c, b[j]));
  }
  return { q: trim(q), r: trim(r.slice(0, n)) };
}
export const monic = (p: Poly): Rat[] => (p.length ? p.map((c) => divR(c, p[p.length - 1])) : []);
export function gcdP(a: Poly, b: Poly): Rat[] {
  while (b.length) [a, b] = [b, monic(divP(a, b).r)];
  return monic(a);
}
export const slopeP = (p: Poly): Rat[] => trim(p.slice(1).map((c, i) => mulR(c, rat(i + 1))));
export const evalP = (p: Poly, x: Rat): Rat => p.reduceRight((s, c) => addR(mulR(s, x), c), R0);
export const eqP = (a: Poly, b: Poly) => a.length === b.length && a.every((c, i) => same(c, b[i]));

/** Determinant of a matrix of fractions. */
export function det(m: readonly (readonly Rat[])[]): Rat {
  const a = m.map((r) => r.slice());
  let out = R1;
  for (let k = 0; k < a.length; k++) {
    const p = a.findIndex((r, i) => i >= k && !isZero(r[k]));
    if (p < 0) return R0;
    if (p !== k) { [a[k], a[p]] = [a[p], a[k]]; out = negR(out); }
    out = mulR(out, a[k][k]);
    for (let i = k + 1; i < a.length; i++) {
      const f = divR(a[i][k], a[k][k]);
      if (!isZero(f)) for (let j = k; j < a.length; j++) a[i][j] = subR(a[i][j], mulR(f, a[k][j]));
    }
  }
  return out;
}
/** Reduced row echelon form. */
export function reduceRows(m: readonly (readonly Rat[])[]): { rows: Rat[][]; pivots: number[] } {
  const a = m.map((r) => r.slice());
  const pivots: number[] = [];
  const width = a[0]?.length ?? 0;
  let row = 0;
  for (let c = 0; c < width && row < a.length; c++) {
    const p = a.findIndex((r, i) => i >= row && !isZero(r[c]));
    if (p < 0) continue;
    [a[row], a[p]] = [a[p], a[row]];
    const lead = a[row][c];
    a[row] = a[row].map((v) => divR(v, lead));
    for (let i = 0; i < a.length; i++) {
      const f = a[i][c];
      if (i !== row && !isZero(f)) for (let j = c; j < width; j++) a[i][j] = subR(a[i][j], mulR(f, a[row][j]));
    }
    pivots.push(c);
    row++;
  }
  return { rows: a.slice(0, row), pivots };
}
/** A basis of the solutions v of m v = 0. */
export function nullspace(m: readonly (readonly Rat[])[], width: number): Rat[][] {
  const { rows, pivots } = reduceRows(m);
  const at = new Set(pivots);
  return Array.from({ length: width }, (_, c) => c).filter((c) => !at.has(c)).map((free) => {
    const v = new Array<Rat>(width).fill(R0);
    v[free] = R1;
    pivots.forEach((p, i) => (v[p] = negR(rows[i][free])));
    return v;
  });
}
/** The square of the product of all differences of roots, times the usual power of the leading coefficient. */
export function discriminant(p: Poly): Rat {
  const n = deg(p);
  if (n < 1) return R0;
  if (n === 1) return R1;
  const d = slopeP(p);
  const size = 2 * n - 1;
  const at = (q: Poly, shift: number) => Array.from({ length: size }, (_, k) => q[deg(q) - (k - shift)] ?? R0);
  const m = [...Array.from({ length: n - 1 }, (_, i) => at(p, i)), ...Array.from({ length: n }, (_, i) => at(d, i))];
  const r = divR(det(m), p[n]);
  return (n * (n - 1)) / 2 % 2 ? negR(r) : r;
}
export function isqrt(n: bigint): bigint {
  if (n < BigInt(2)) return n < Z0 ? -Z1 : n;
  let x = Z1 << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const y = (x + n / x) >> Z1;
    if (y >= x) return x;
    x = y;
  }
}
/** The square root of a fraction, if it is a fraction. */
export function sqrtR(a: Rat): Rat | null {
  if (a.n < Z0) return null;
  const [n, d] = [isqrt(a.n), isqrt(a.d)];
  return n * n === a.n && d * d === a.d ? { n, d } : null;
}
/** a = k² · m with m a whole number without small square factors; big leftovers are kept as they are. */
export function squareOut(a: Rat): { k: Rat; m: bigint } {
  let m = a.n * a.d;
  let k = rat(1, a.d);
  if (m === Z0) return { k: R1, m };
  const root = isqrt(absB(m));
  if (root * root === absB(m)) return { k: mulR(k, rat(root)), m: m < Z0 ? -Z1 : Z1 };
  for (let p = 2; p < 2000; p++) {
    const s = big(p * p);
    while (m % s === Z0) { m /= s; k = mulR(k, rat(p)); }
  }
  for (let c = 2; c < 2000; c++) if (m % big(c) === Z0) {
    const rest = absB(m / big(c));
    const s = isqrt(rest);
    if (s > Z1 && s * s === rest) { k = mulR(k, rat(s)); m = m < Z0 ? -big(c) : big(c); break; }
  }
  return { k, m };
}

/** "x^{3} − 2x + 1/2". Braces are for MathText; `plain` turns them into raised digits for canvases. */
export function showP(p: Poly, x = 'x'): string {
  let out = '';
  for (let i = p.length - 1; i >= 0; i--) {
    if (isZero(p[i])) continue;
    const minus = p[i].n < Z0;
    const size = showR({ n: absB(p[i].n), d: p[i].d });
    const c = i && size === '1' ? '' : i && size.includes('/') ? `(${size})` : size;
    out += `${out ? (minus ? ' − ' : ' + ') : minus ? '−' : ''}${c}${i === 0 ? '' : i === 1 ? x : `${x}^{${i}}`}`;
  }
  return out || '0';
}
const UP: Record<string, string> = { '-': '⁻', '−': '⁻', ...Object.fromEntries([...'⁰¹²³⁴⁵⁶⁷⁸⁹'].map((c, i) => [String(i), c])) };
const DOWN = '₀₁₂₃₄₅₆₇₈₉';
export const plain = (s: string): string => s.replace(/\^\{?([-−]?\d+)\}?/g, (_, e: string) => [...e].map((c) => UP[c]).join('')).replace(/_\{?(\d+)\}?/g, (_, e: string) => [...e].map((c) => DOWN[Number(c)]).join(''));

/** Reads a polynomial in x with rational coefficients: "x^5 - x - 1", "2x³ + x/2", "(x^2-2)(x^2-3)". */
export function readPoly(text: string, maxDegree = 12): { p: Rat[] } | { error: string } {
  const s = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) => `^${[...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}`).replace(/[−–]/g, '-').replace(/[·×*]/g, '*').replace(/X/g, 'x').replace(/\s+/g, '');
  if (!s) return { error: 'Type a polynomial, such as x^3 - 2.' };
  if (s.length > 200) return { error: 'That is too long to read.' };
  const odd = /[^0-9x+\-*/^().]/.exec(s);
  if (odd) return { error: `“${odd[0]}” does not belong here. Use x, whole numbers or fractions, + − * / ^ and brackets.` };
  let i = 0;
  class Fault extends Error {}
  const sum = (): Rat[] => {
    let out: Rat[] = [];
    let first = true;
    for (;;) {
      let minus = false;
      let signed = false;
      while (s[i] === '+' || s[i] === '-') { if (s[i] === '-') minus = !minus; signed = true; i++; }
      if (!first && !signed) return out;
      const t = product();
      out = minus ? subP(out, t) : addP(out, t);
      first = false;
    }
  };
  const product = (): Rat[] => {
    let out = power();
    for (;;) {
      if (s[i] === '*') { i++; out = mulP(out, power()); }
      else if (s[i] === '/') {
        i++;
        const d = power();
        if (deg(d) !== 0) throw new Fault(d.length ? 'Divide by numbers only.' : 'That divides by zero.');
        out = scaleP(out, divR(R1, d[0]));
      } else if (i < s.length && /[0-9x(]/.test(s[i])) out = mulP(out, power());
      else return out;
      if (deg(out) > maxDegree) throw new Fault(`Keep the degree at ${maxDegree} or below.`);
    }
  };
  const power = (): Rat[] => {
    let base: Rat[];
    if (s[i] === '(') {
      i++;
      base = sum();
      if (s[i] !== ')') throw new Fault('A bracket is not closed.');
      i++;
    } else if (s[i] === 'x') { i++; base = [R0, R1]; }
    else {
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (!m) throw new Fault(i >= s.length ? 'Something is missing at the end.' : `Something is missing before “${s.slice(i, i + 3)}”.`);
      if (m[0].length > 15) throw new Fault('Keep each number below 16 digits.');
      i += m[0].length;
      base = trim([readR(m[0])!]);
    }
    if (s[i] === '^') {
      const m = /^\^\(?(\d+)\)?/.exec(s.slice(i));
      if (!m) throw new Fault('Powers have to be whole numbers.');
      i += m[0].length;
      const e = Number(m[1]);
      if (deg(base) * e > maxDegree || e > 40) throw new Fault(`Keep the degree at ${maxDegree} or below.`);
      let out: Rat[] = [R1];
      for (let k = 0; k < e; k++) out = mulP(out, base);
      return out;
    }
    return base;
  };
  try {
    const p = sum();
    if (i < s.length) return { error: s[i] === ')' ? 'There is a closing bracket too many.' : `I cannot read “${s.slice(i, i + 4)}”.` };
    return { p };
  } catch (e) {
    if (e instanceof Fault) return { error: e.message };
    throw e;
  }
}
/** Whole-number coefficients without a common factor and a positive leading one, with the same roots. */
export function primitive(p: Poly): bigint[] {
  const d = p.reduce((m, c) => (m * c.d) / gcdB(m, c.d), Z1);
  const c = p.map((v) => (v.n * d) / v.d);
  const g = c.reduce(gcdB, Z0) || Z1;
  const s = c[c.length - 1] < Z0 ? -g : g;
  return c.map((v) => v / s);
}

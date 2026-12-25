/** Polynomials in several variables with exact rational coefficients. */
import { B0, B1, babs, bgcd, Q0, Q1, q, qadd, qdiv, qfrom, qmul, qneg, qnum, qtext, qzero, type Q } from './rational';

export interface Term {
  readonly e: readonly number[];
  readonly c: Q;
}
/** `n` variables; the terms are keyed by their exponents, and none is zero. */
export interface Poly {
  readonly n: number;
  readonly t: ReadonlyMap<string, Term>;
}

const key = (e: readonly number[]) => e.join();

export function make(n: number, terms: Iterable<Term>): Poly {
  const t = new Map<string, Term>();
  for (const { e, c } of terms) {
    const k = key(e);
    const old = t.get(k);
    const sum = old ? qadd(old.c, c) : c;
    if (qzero(sum)) t.delete(k);
    else t.set(k, { e, c: sum });
  }
  return { n, t };
}
export const terms = (p: Poly): Term[] => [...p.t.values()];
export const constant = (n: number, c: Q | number): Poly => make(n, [{ e: new Array(n).fill(0), c: typeof c === 'number' ? qfrom(c) : c }]);
export const variable = (n: number, i: number): Poly => make(n, [{ e: Array.from({ length: n }, (_, k) => +(k === i)), c: Q1 }]);
export const isZero = (p: Poly) => p.t.size === 0;
export const add = (a: Poly, b: Poly) => make(a.n, [...a.t.values(), ...b.t.values()]);
export const scale = (a: Poly, c: Q) => make(a.n, terms(a).map((t) => ({ e: t.e, c: qmul(t.c, c) })));
export const sub = (a: Poly, b: Poly) => add(a, scale(b, qneg(Q1)));
export function mul(a: Poly, b: Poly): Poly {
  const out: Term[] = [];
  for (const s of a.t.values()) for (const t of b.t.values()) out.push({ e: s.e.map((v, i) => v + t.e[i]), c: qmul(s.c, t.c) });
  return make(a.n, out);
}
export function pow(a: Poly, k: number): Poly {
  let [out, base] = [constant(a.n, Q1), a];
  for (let e = k; e > 0; e >>= 1) {
    if (e & 1) out = mul(out, base);
    if (e > 1) base = mul(base, base);
  }
  return out;
}
export const degree = (p: Poly) => terms(p).reduce((m, t) => Math.max(m, t.e.reduce((a, b) => a + b, 0)), -1);
export const degreeIn = (p: Poly, i: number) => terms(p).reduce((m, t) => Math.max(m, t.e[i]), -1);
export const coefficient = (p: Poly, e: readonly number[]): Q => p.t.get(key(e))?.c ?? Q0;
export const equal = (a: Poly, b: Poly) => isZero(sub(a, b));

export const diff = (p: Poly, i: number) =>
  make(p.n, terms(p).filter((t) => t.e[i] > 0).map((t) => ({ e: t.e.map((v, k) => v - +(k === i)), c: qmul(t.c, q(t.e[i])) })));

/** Put a polynomial in place of each variable. */
export function substitute(p: Poly, by: readonly Poly[]): Poly {
  const n = by[0].n;
  const powers = by.map((b) => [constant(n, Q1), b]);
  const out: Term[] = [];
  for (const { e, c } of p.t.values()) {
    let m = constant(n, c);
    e.forEach((k, i) => {
      while (powers[i].length <= k) powers[i].push(mul(powers[i][powers[i].length - 1], by[i]));
      if (k) m = mul(m, powers[i][k]);
    });
    out.push(...m.t.values());
  }
  return make(n, out);
}

/** One more variable, last, raising every term to the full degree. */
export function homogenize(p: Poly, d = degree(p)): Poly {
  return make(p.n + 1, terms(p).map((t) => ({ e: [...t.e, d - t.e.reduce((a, b) => a + b, 0)], c: t.c })));
}

/** The same polynomial scaled to whole-number coefficients without a common factor. */
export function primitive(p: Poly): Poly {
  if (isZero(p)) return p;
  let [l, g] = [B1, B0];
  for (const { c } of p.t.values()) l = (l / bgcd(l, c.d)) * c.d;
  for (const { c } of p.t.values()) g = bgcd(g, c.n * (l / c.d));
  return scale(p, q(l, g));
}

/** An evaluator in ordinary floating point. */
export function compile(p: Poly): (...x: number[]) => number {
  const ts = terms(p).map((t) => ({ e: t.e, c: qnum(t.c) }));
  const top = Math.max(0, ...ts.flatMap((t) => t.e));
  const table = Array.from({ length: p.n }, () => new Float64Array(top + 1).fill(1));
  return (...x) => {
    for (let i = 0; i < p.n; i++) for (let k = 1; k <= top; k++) table[i][k] = table[i][k - 1] * x[i];
    let s = 0;
    for (const { e, c } of ts) {
      let m = c;
      for (let i = 0; i < e.length; i++) m *= table[i][e[i]];
      s += m;
    }
    return s;
  };
}

/** Graded order, high degree first: how people write a polynomial. */
const reading = (a: Term, b: Term) => {
  const d = b.e.reduce((x, y) => x + y, 0) - a.e.reduce((x, y) => x + y, 0);
  if (d) return d;
  for (let i = 0; i < a.e.length; i++) if (a.e[i] !== b.e[i]) return b.e[i] - a.e[i];
  return 0;
};

export const monomialText = (e: readonly number[], names: string | readonly string[]) =>
  e.map((k, i) => (k ? (k === 1 ? names[i] : `${names[i]}^{${k}}`) : '')).join('') || '1';

/** Readable text, with exponents written x^{2} for MathText. Long results are cut off with a count of what is missing. */
export function text(p: Poly, names: string | readonly string[], { order = reading, max = 40 }: { order?: (a: Term, b: Term) => number; max?: number } = {}): string {
  if (isZero(p)) return '0';
  const all = terms(p).sort(order);
  const shown = all.slice(0, max).map(({ e, c }, i) => {
    const m = monomialText(e, names);
    const size = { n: babs(c.n), d: c.d };
    const num = size.n === B1 && size.d === B1 && m !== '1' ? '' : m !== '1' && size.d !== B1 ? `(${qtext(size)})` : qtext(size);
    const sign = c.n < B0 ? (i ? ' − ' : '−') : i ? ' + ' : '';
    return sign + num + (m === '1' ? '' : m);
  });
  return shown.join('') + (all.length > max ? ` + … (${all.length - max} more terms)` : '');
}

export type Parsed = { ok: true; poly: Poly } | { ok: false; message: string };

const SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
class Refusal extends Error {}

/**
 * Reads a polynomial as people type it: 2xy, x^2, x², (x+1)(y−1), 3/4 x, and an equation with one
 * equals sign, which is moved to one side. Anything else gets a sentence saying what is wrong.
 */
export function parsePoly(source: string, names: string, { maxDegree = 12, maxTerms = 400 }: { maxDegree?: number; maxTerms?: number } = {}): Parsed {
  const n = names.length;
  const s = source.replace(/[−–—]/g, '-').replace(/[·×⋅]/g, '*').replace(/\*\*/g, '^').replace(new RegExp(`[${SUPERS}]+`, 'g'), (m) => '^' + [...m].map((c) => SUPERS.indexOf(c)).join(''));
  let i = 0;
  let depth = 0;
  const peek = () => {
    while (/\s/.test(s[i] ?? '')) i++;
    return s[i];
  };
  const check = (p: Poly) => {
    if (degree(p) > maxDegree) throw new Refusal(`The degree is above ${maxDegree}, the most this picture handles.`);
    if (p.t.size > maxTerms) throw new Refusal('That has too many terms.');
    return p;
  };
  const atom = (): Poly => {
    const c = peek();
    if (c === undefined) throw new Refusal('Something is missing at the end.');
    if (c === '(') {
      if (++depth > 40) throw new Refusal('Too many brackets.');
      i++;
      const p = sum();
      if (peek() !== ')') throw new Refusal('A closing bracket is missing.');
      i++;
      depth--;
      return p;
    }
    const number = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (number) {
      if (number[0].length > 24) throw new Refusal('That number is too long.');
      i += number[0].length;
      const [w, f = ''] = number[0].split('.');
      return constant(n, q(BigInt(w + f || '0'), BigInt(10) ** BigInt(f.length)));
    }
    const v = names.indexOf(c.toLowerCase());
    if (v >= 0) {
      i++;
      return variable(n, v);
    }
    const list = names.length > 1 ? `${[...names].slice(0, -1).join(', ')} and ${names[n - 1]}` : names;
    throw new Refusal(/[a-z]/i.test(c) ? `Use only ${list} as letters: “${c}” is not one of them.` : `“${c}” is not expected here.`);
  };
  const power = (): Poly => {
    const base = atom();
    if (peek() !== '^') return base;
    i++;
    const braces = peek() === '{' || peek() === '(';
    if (braces) i++;
    peek();
    const m = /^\d+/.exec(s.slice(i));
    if (!m || /^\d+[.]/.test(s.slice(i))) throw new Refusal('An exponent has to be a whole number, 0 or more.');
    i += m[0].length;
    if (braces) {
      if (peek() !== '}' && peek() !== ')') throw new Refusal('A closing bracket is missing in an exponent.');
      i++;
    }
    const k = Number(m[0]);
    if (k > 60 || Math.max(0, degree(base)) * k > maxDegree) throw new Refusal(`The degree is above ${maxDegree}, the most this picture handles.`);
    return check(pow(base, k));
  };
  const product = (): Poly => {
    let p = signed();
    for (;;) {
      const c = peek();
      if (c === '*') {
        i++;
        p = check(mul(p, signed()));
      } else if (c === '/') {
        i++;
        const by = signed();
        if (degree(by) > 0) throw new Refusal('Divide by numbers only: a letter underneath would not be a polynomial.');
        if (isZero(by)) throw new Refusal('That divides by zero.');
        p = scale(p, qdiv(Q1, terms(by)[0].c));
      } else if (c !== undefined && /[\w.(]/.test(c)) p = check(mul(p, power()));
      else return p;
    }
  };
  const signed = (): Poly => {
    const c = peek();
    if (c === '-' || c === '+') {
      if (++depth > 40) throw new Refusal('Too many signs in a row.');
      i++;
      const p = signed();
      depth--;
      return c === '-' ? scale(p, qneg(Q1)) : p;
    }
    return power();
  };
  const sum = (): Poly => {
    let p = product();
    for (;;) {
      const c = peek();
      if (c !== '+' && c !== '-') return p;
      i++;
      const r = product();
      p = check(c === '+' ? add(p, r) : sub(p, r));
    }
  };
  try {
    if (!s.trim()) return { ok: false, message: 'Type a polynomial.' };
    if (s.length > 600) return { ok: false, message: 'That is too long.' };
    let p = sum();
    if (peek() === '=') {
      i++;
      p = sub(p, sum());
    }
    const rest = peek();
    if (rest !== undefined) throw new Refusal(rest === '=' ? 'Use one equals sign only.' : `“${rest}” is not expected here.`);
    return { ok: true, poly: p };
  } catch (e) {
    if (e instanceof Refusal) return { ok: false, message: e.message };
    throw e;
  }
}

/** For equations written in the code. Throws if there is a mistake in one. */
export function poly(source: string, names: string): Poly {
  const p = parsePoly(source, names, { maxDegree: 40, maxTerms: 4000 });
  if (!p.ok) throw new Error(`${source}: ${p.message}`);
  return p.poly;
}

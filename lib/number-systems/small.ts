/** Numbers with something infinitely small in them: dual numbers that carry derivatives, and fractions in an infinite N. */
import { parse, toText, type Expr } from '@/lib/calculus/expr';
import { addQ, cmpQ, mulQ, q, textQ, type Q } from '@/lib/real-analysis/rational';

export interface Dual { v: number; d: number }
export interface DualStep { text: string; value: Dual }
/** Runs a formula on x + ε and writes down what each step gives. */
export function runDual(e: Expr, x: number): { value: Dual; steps: DualStep[] } {
  const steps: DualStep[] = [];
  const seen = new Set<string>();
  const go = (t: Expr): Dual => {
    let r: Dual;
    switch (t.k) {
      case 'num': return { v: t.v, d: 0 };
      case 'const': return { v: t.n === 'e' ? Math.E : Math.PI, d: 0 };
      case 'var': r = { v: x, d: 1 }; break;
      case 'neg': { const a = go(t.a); r = { v: -a.v, d: -a.d }; break; }
      case 'add': { const [a, b] = [go(t.a), go(t.b)]; r = { v: a.v + b.v, d: a.d + b.d }; break; }
      case 'sub': { const [a, b] = [go(t.a), go(t.b)]; r = { v: a.v - b.v, d: a.d - b.d }; break; }
      case 'mul': { const [a, b] = [go(t.a), go(t.b)]; r = { v: a.v * b.v, d: a.v * b.d + a.d * b.v }; break; }
      case 'div': { const [a, b] = [go(t.a), go(t.b)]; r = { v: a.v / b.v, d: (a.d * b.v - a.v * b.d) / (b.v * b.v) }; break; }
      case 'pow': {
        const [a, b] = [go(t.a), go(t.b)];
        const v = a.v ** b.v;
        const [down, across] = [b.v === 0 ? 0 : b.v * a.v ** (b.v - 1) * a.d, b.d === 0 ? 0 : v * Math.log(a.v) * b.d];
        r = { v, d: down + across };
        break;
      }
      case 'fn': { const a = go(t.a); const [v, s] = applied(t.f, a.v); r = { v, d: s * a.d }; break; }
    }
    const text = toText(t);
    if (!seen.has(text)) { seen.add(text); steps.push({ text, value: r }); }
    return r;
  };
  return { value: go(e), steps };
}
/** A function and its slope. */
function applied(f: string, x: number): [number, number] {
  switch (f) {
    case 'sin': return [Math.sin(x), Math.cos(x)];
    case 'cos': return [Math.cos(x), -Math.sin(x)];
    case 'tan': return [Math.tan(x), 1 / Math.cos(x) ** 2];
    case 'exp': return [Math.exp(x), Math.exp(x)];
    case 'ln': return [Math.log(x), x > 0 ? 1 / x : NaN];
    case 'log10': return [Math.log10(x), x > 0 ? 1 / (x * Math.LN10) : NaN];
    case 'sqrt': return [Math.sqrt(x), 1 / (2 * Math.sqrt(x))];
    case 'cbrt': return [Math.cbrt(x), 1 / (3 * Math.cbrt(x) ** 2)];
    case 'sinh': return [Math.sinh(x), Math.cosh(x)];
    case 'cosh': return [Math.cosh(x), Math.sinh(x)];
    case 'tanh': return [Math.tanh(x), 1 / Math.cosh(x) ** 2];
    case 'atan': return [Math.atan(x), 1 / (1 + x * x)];
    case 'asin': return [Math.asin(x), 1 / Math.sqrt(1 - x * x)];
    case 'acos': return [Math.acos(x), -1 / Math.sqrt(1 - x * x)];
    case 'abs': return [Math.abs(x), x === 0 ? NaN : Math.sign(x)];
    case 'sec': return [1 / Math.cos(x), Math.tan(x) / Math.cos(x)];
    case 'csc': return [1 / Math.sin(x), -Math.cos(x) / Math.sin(x) ** 2];
    case 'cot': return [Math.cos(x) / Math.sin(x), -1 / Math.sin(x) ** 2];
    case 'sign': return [Math.sign(x), x === 0 ? NaN : 0];
    default: return [NaN, NaN];
  }
}

/* ------------------------------------------------------------------------- fractions in an infinite N */

/** Coefficients of N⁰, N¹, … */
type Poly = readonly Q[];
const trim = (p: Q[]): Q[] => { while (p.length && p[p.length - 1].n === BigInt(0)) p.pop(); return p; };
const addP = (a: Poly, b: Poly, s = 1): Q[] => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => addQ(a[i] ?? q(0), mulQ(q(s), b[i] ?? q(0)))));
const mulP = (a: Poly, b: Poly): Q[] => {
  const out = Array.from({ length: Math.max(0, a.length + b.length - 1) }, () => q(0));
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = addQ(out[i + j], mulQ(x, y)))));
  return trim(out);
};
const LONG = BigInt(10) ** BigInt(120);
/** Refuses at every step what would grow without end, such as a power of a power of a power. */
const fitting = (r: Ratio): Ratio => {
  if (r.top.length > 24 || r.bottom.length > 24) throw new Error('This has too high a power');
  if ([...r.top, ...r.bottom].some((c) => c.d > LONG || c.n > LONG || c.n < -LONG)) throw new Error('The numbers here have grown too long');
  return r;
};
export interface Ratio { top: Poly; bottom: Poly }
export function readRatio(source: string): Ratio | { problem: string } {
  const one: Poly = [q(1)];
  const go = (e: Expr): Ratio => fitting(step(e));
  const step = (e: Expr): Ratio => {
    switch (e.k) {
      case 'num': { const s = String(e.v); const m = /^(-?\d+)(?:\.(\d+))?$/.exec(s); if (!m) throw new Error('Use simpler numbers'); return { top: trim([q(BigInt(m[1] + (m[2] ?? '')), BigInt(10 ** (m[2]?.length ?? 0)))]), bottom: one }; }
      case 'var': return { top: [q(0), q(1)], bottom: one };
      case 'neg': { const a = go(e.a); return { top: a.top.map((c) => mulQ(c, q(-1))), bottom: a.bottom }; }
      case 'add': case 'sub': { const [a, b] = [go(e.a), go(e.b)]; return { top: addP(mulP(a.top, b.bottom), mulP(b.top, a.bottom), e.k === 'add' ? 1 : -1), bottom: mulP(a.bottom, b.bottom) }; }
      case 'mul': { const [a, b] = [go(e.a), go(e.b)]; return { top: mulP(a.top, b.top), bottom: mulP(a.bottom, b.bottom) }; }
      case 'div': { const [a, b] = [go(e.a), go(e.b)]; if (!b.top.length) throw new Error('This divides by zero'); return { top: mulP(a.top, b.bottom), bottom: mulP(a.bottom, b.top) }; }
      case 'pow': {
        const k = e.b.k === 'num' ? e.b.v : e.b.k === 'neg' && e.b.a.k === 'num' ? -e.b.a.v : NaN;
        if (!Number.isInteger(k) || Math.abs(k) > 8) throw new Error('Use whole powers up to 8');
        const a = go(e.a);
        if (k < 0 && !a.top.length) throw new Error('This divides by zero');
        let r: Ratio = { top: one, bottom: one };
        for (let i = 0; i < Math.abs(k); i++) r = fitting({ top: mulP(r.top, k < 0 ? a.bottom : a.top), bottom: mulP(r.bottom, k < 0 ? a.top : a.bottom) });
        return r;
      }
      default: throw new Error('Use N, whole numbers and + − × / ^ only');
    }
  };
  try {
    if (source.length > 60) return { problem: 'This is too long' };
    return go(parse(source, ['N']));
  } catch (err) {
    return { problem: err instanceof Error ? err.message : 'This is not understood' };
  }
}
type Size = 'zero' | 'tiny' | 'finite' | 'huge';
export interface Judged { size: Size; sign: number; /** The real number it is infinitely close to. */ near: Q | null; /** The leading term of what is left over: c·N^e. */ rest: { c: Q; e: number } | null; lead: { c: Q; e: number } | null }
const lead = ({ top, bottom }: Ratio): { c: Q; e: number } | null => {
  if (!top.length) return null;
  const [t, b] = [top[top.length - 1], bottom[bottom.length - 1]];
  return { c: q(t.n * b.d, t.d * b.n), e: top.length - bottom.length };
};
export function judge(r: Ratio): Judged {
  const l = lead(r);
  if (!l) return { size: 'zero', sign: 0, near: q(0), rest: null, lead: null };
  const sign = l.c.n > BigInt(0) ? 1 : -1;
  if (l.e > 0) return { size: 'huge', sign, near: null, rest: null, lead: l };
  const near = l.e < 0 ? q(0) : l.c;
  const rest = lead({ top: addP(r.top, mulP([near], r.bottom), -1), bottom: r.bottom });
  return { size: l.e < 0 ? 'tiny' : 'finite', sign, near, rest, lead: l };
}
export function compareRatios(a: Ratio, b: Ratio): number {
  return judge({ top: addP(mulP(a.top, b.bottom), mulP(b.top, a.bottom), -1), bottom: mulP(a.bottom, b.bottom) }).sign;
}
/** The value at an ordinary whole number, as one entry of the sequence that the number stands for. */
export function atN({ top, bottom }: Ratio, n: number): Q | null {
  const ev = (p: Poly) => p.reduceRight((s, c) => addQ(mulQ(s, q(n)), c), q(0));
  const b = ev(bottom);
  if (b.n === BigInt(0)) return null;
  const t = ev(top);
  return q(t.n * b.d, t.d * b.n);
}
/** From this n on, the ordinary values stand in the same order as the hyperreal ones. Looks no further than `most`. */
export function settlesAt(a: Ratio, b: Ratio, most = 400): number | null {
  const want = compareRatios(a, b);
  let from: number | null = null;
  for (let n = 1; n <= most; n++) {
    const [x, y] = [atN(a, n), atN(b, n)];
    if (x && y && cmpQ(x, y) === want) from ??= n; else from = null;
  }
  return from;
}
export const termText = ({ c, e }: { c: Q; e: number }): string => {
  const m = textQ({ n: c.n < BigInt(0) ? -c.n : c.n, d: c.d });
  const s = c.n < BigInt(0) ? '−' : '';
  if (e === 0) return `${s}${m}`;
  if (e > 0) return `${s}${m === '1' ? '' : m.includes('/') ? `(${m})` : m}N${e > 1 ? `^${e}` : ''}`;
  const [n, d] = m.split('/');
  return `${s}${n}/${d ? `(${d}N${e < -1 ? `^${-e}` : ''})` : `N${e < -1 ? `^${-e}` : ''}`}`;
};

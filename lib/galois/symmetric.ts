/** Polynomials in several letters: what shuffling the letters does, and how symmetric ones are built from the elementary ones. */
import { identity, type Perm } from '@/lib/group-theory/perm';

/** Exponents, joined by commas, against whole-number coefficients. */
export type Many = ReadonlyMap<string, number>;
export const LETTERS = 'abcde';
const plus = (out: Map<string, number>, k: string, c: number) => { const v = (out.get(k) ?? 0) + c; if (v) out.set(k, v); else out.delete(k); };
export function addM(a: Many, b: Many, k = 1): Map<string, number> { const out = new Map(a); b.forEach((c, e) => plus(out, e, k * c)); return out; }
export function mulM(a: Many, b: Many): Map<string, number> {
  const out = new Map<string, number>();
  a.forEach((x, e) => { const u = e.split(',').map(Number); b.forEach((y, f) => plus(out, f.split(',').map((v, i) => Number(v) + u[i]).join(), x * y)); });
  return out;
}
export const constant = (n: number, c: number): Map<string, number> => new Map(c ? [[new Array(n).fill(0).join(), c]] : []);
export const letter = (n: number, i: number): Map<string, number> => new Map([[identity(n).map((k) => (k === i ? 1 : 0)).join(), 1]]);
export const sameM = (a: Many, b: Many) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
const total = (e: string) => e.split(',').reduce((s, v) => s + Number(v), 0);
export const degreeM = (a: Many) => Math.max(0, ...[...a.keys()].map(total));
const byLex = (a: string, b: string) => { const [u, v] = [a.split(',').map(Number), b.split(',').map(Number)]; for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return v[i] - u[i]; return 0; };
export function showM(a: Many, names: readonly string[] = [...LETTERS]): string {
  const keys = [...a.keys()].sort((x, y) => total(y) - total(x) || byLex(x, y));
  let out = '';
  for (const k of keys) {
    const c = a.get(k)!;
    const m = k.split(',').map((e, i) => (Number(e) ? names[i] + (Number(e) > 1 ? `^{${e}}` : '') : '')).join('');
    const size = Math.abs(c) === 1 && m ? '' : String(Math.abs(c));
    out += `${out ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : ''}${size}${m}`;
  }
  return out || '0';
}
/** Reads "a^2 b + b^2 c - 2(a - c)^2" in the first n letters. */
export function readMany(text: string, n: number, maxDegree = 8): { m: Map<string, number> } | { error: string } {
  const s = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) => `^${[...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}`).replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/\s+/g, '').toLowerCase();
  const mine = LETTERS.slice(0, n);
  if (!s) return { error: `Type an expression in ${[...mine].join(', ')}, such as ab + c.` };
  if (s.length > 120) return { error: 'That is too long to read.' };
  let i = 0;
  class Fault extends Error {}
  const guard = (m: Map<string, number>) => { if (degreeM(m) > maxDegree || m.size > 400) throw new Fault(`Keep the total degree at ${maxDegree} or below.`); if ([...m.values()].some((v) => Math.abs(v) > 1e9)) throw new Fault('The numbers get too large.'); return m; };
  const sum = (): Map<string, number> => {
    let out = new Map<string, number>();
    for (let first = true; ; first = false) {
      let sign = 1;
      let signed = false;
      while (s[i] === '+' || s[i] === '-') { if (s[i++] === '-') sign = -sign; signed = true; }
      if (!first && !signed) return out;
      out = addM(out, product(), sign);
    }
  };
  const product = (): Map<string, number> => { let out = power(); while (i < s.length && (s[i] === '*' || /[0-9a-e(]/.test(s[i]))) { if (s[i] === '*') i++; out = guard(mulM(out, power())); } return out; };
  const power = (): Map<string, number> => {
    let base: Map<string, number>;
    if (s[i] === '(') { i++; base = sum(); if (s[i] !== ')') throw new Fault('A bracket is not closed.'); i++; }
    else if (/[a-z]/.test(s[i] ?? '')) { const k = mine.indexOf(s[i]); if (k < 0) throw new Fault(`There is no letter ${s[i]} here. Use ${[...mine].join(', ')}.`); i++; base = letter(n, k); }
    else { const m = /^\d{1,6}/.exec(s.slice(i)); if (!m) throw new Fault(i >= s.length ? 'Something is missing at the end.' : `I cannot read “${s.slice(i, i + 4)}”.`); i += m[0].length; base = constant(n, Number(m[0])); }
    if (s[i] !== '^') return base;
    const m = /^\^(\d{1,2})/.exec(s.slice(i));
    if (!m) throw new Fault('Powers have to be whole numbers.');
    i += m[0].length;
    if (Number(m[1]) > maxDegree) throw new Fault(`Keep the total degree at ${maxDegree} or below.`);
    let out = constant(n, 1);
    for (let k = 0; k < Number(m[1]); k++) out = guard(mulM(out, base));
    return out;
  };
  try {
    const m = guard(sum());
    return i < s.length ? { error: `I cannot read “${s.slice(i, i + 4)}”.` } : { m };
  } catch (e) { if (e instanceof Fault) return { error: e.message }; throw e; }
}
/** Letter i becomes letter p[i]. */
export function shuffle(a: Many, p: Perm): Map<string, number> {
  const out = new Map<string, number>();
  a.forEach((c, k) => { const e = k.split(',').map(Number); const f = new Array<number>(e.length); e.forEach((v, i) => (f[p[i]] = v)); plus(out, f.join(), c); });
  return out;
}
export function allPerms(n: number): number[][] {
  const out: number[][] = [];
  const go = (sofar: number[]) => { if (sofar.length === n) { out.push(sofar); return; } for (let i = 0; i < n; i++) if (!sofar.includes(i)) go([...sofar, i]); };
  go([]);
  return out;
}
/** The different expressions that shuffling the letters makes, each with the shuffles that lead to it. */
export function valuesOf(a: Many, n: number): { m: Map<string, number>; by: number[][] }[] {
  const out = new Map<string, { m: Map<string, number>; by: number[][] }>();
  for (const p of allPerms(n)) { const m = shuffle(a, p); const k = [...m].map(([e, c]) => `${e}:${c}`).sort().join(' '); if (!out.has(k)) out.set(k, { m, by: [] }); out.get(k)!.by.push(p); }
  return [...out.values()];
}
/** The k-th elementary symmetric polynomial in n letters, k ≥ 1. */
export function elementary(n: number, k: number): Map<string, number> {
  const out = new Map<string, number>();
  for (let mask = 0; mask < 1 << n; mask++) { const bits = identity(n).map((i) => (mask >> i) & 1); if (bits.reduce((s, b) => s + b, 0) === k) out.set(bits.join(), 1); }
  return out;
}
export interface Reduction { /** The leading term that is taken away, and what takes it away: exponents of e₁, e₂, … and a factor. */ take: number[]; factor: number; lead: string; left: Map<string, number> }
/** Writes a symmetric polynomial in terms of e₁, …, e_n, one leading term at a time. */
export function reduceSymmetric(a: Many, n: number): { steps: Reduction[]; result: Map<string, number> } {
  const e = Array.from({ length: n }, (_, k) => elementary(n, k + 1));
  const steps: Reduction[] = [];
  const result = new Map<string, number>();
  let left = new Map(a);
  while (left.size) {
    const lead = [...left.keys()].sort(byLex)[0];
    const x = lead.split(',').map(Number);
    if (x.some((v, i) => i && v > x[i - 1])) throw new Error('Not symmetric');
    const take = x.map((v, i) => v - (x[i + 1] ?? 0));
    const factor = left.get(lead)!;
    let block = constant(n, factor);
    take.forEach((k, i) => { for (let j = 0; j < k; j++) block = mulM(block, e[i]); });
    left = addM(left, block, -1);
    plus(result, take.join(), factor);
    steps.push({ take, factor, lead, left });
  }
  return { steps, result };
}

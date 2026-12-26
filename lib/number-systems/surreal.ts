/**
 * Surreal numbers in Conway's normal form: finite sums of r·ω^e, where r is a fraction and e is again such a
 * sum. That covers every number used in this module, with exact arithmetic. The definition by left and right
 * options is here too, for the numbers born on finite days, so that the two can be checked against each other.
 */
import { addQ, cmpQ, mulQ, q, textQ, type Q } from '@/lib/real-analysis/rational';
import { birthday, simplest } from '@/lib/game-theory/numbers';

const [B0, B1] = [BigInt(0), BigInt(1)];
export interface Term { e: Surreal; c: Q }
/** Terms with falling exponents and coefficients that are not zero. */
export type Surreal = readonly Term[];
const Q1 = q(1);
export const NONE: Surreal = [];
export const real = (c: Q): Surreal => (c.n === B0 ? NONE : [{ e: NONE, c }]);
export const whole = (n: number): Surreal => real(q(n));
export const power = (e: Surreal, c: Q = Q1): Surreal => (c.n === B0 ? NONE : [{ e, c }]);
export const OMEGA = power(whole(1));
export const EPSILON = power(whole(-1));

export const sign = (a: Surreal): number => (a.length === 0 ? 0 : a[0].c.n > B0 ? 1 : -1);
export const minusS = (a: Surreal): Surreal => a.map((t) => ({ e: t.e, c: { n: -t.c.n, d: t.c.d } }));
export function addS(a: Surreal, b: Surreal): Surreal {
  const out: Term[] = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const s = i >= a.length ? -1 : j >= b.length ? 1 : compareS(a[i].e, b[j].e);
    if (s > 0) out.push(a[i++]);
    else if (s < 0) out.push(b[j++]);
    else {
      const c = addQ(a[i].c, b[j].c);
      if (c.n !== B0) out.push({ e: a[i].e, c });
      i++;
      j++;
    }
  }
  return out;
}
export const subS = (a: Surreal, b: Surreal): Surreal => addS(a, minusS(b));
export const compareS = (a: Surreal, b: Surreal): number => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i >= a.length) return b[i].c.n > B0 ? -1 : 1;
    if (i >= b.length) return a[i].c.n > B0 ? 1 : -1;
    const s = compareS(a[i].e, b[i].e);
    if (s) return (s > 0 ? a[i].c.n > B0 : b[i].c.n < B0) ? 1 : -1;
    const t = cmpQ(a[i].c, b[i].c);
    if (t) return t;
  }
  return 0;
};
export function mulS(a: Surreal, b: Surreal): Surreal {
  let sum: Surreal = NONE;
  for (const s of a) sum = addS(sum, b.map((t) => ({ e: addS(s.e, t.e), c: mulQ(s.c, t.c) })));
  return sum;
}
const flip = (c: Q): Q => q(c.d, c.n);
export interface Quotient { value: Surreal; /** False when the division never ends and only its first terms are given. */ ends: boolean }
export function divS(a: Surreal, b: Surreal, terms = 5): Quotient {
  if (!b.length) throw new Error('Nothing can be divided by zero');
  let left = a;
  let value: Surreal = NONE;
  for (let k = 0; left.length; k++) {
    if (k === terms && b.length > 1) return { value, ends: false };
    const t = power(subS(left[0].e, b[0].e), mulQ(left[0].c, flip(b[0].c)));
    value = addS(value, t);
    left = subS(left, mulS(t, b));
    if (k > 200) throw new Error('This division is too long');
  }
  return { value, ends: true };
}
const bigRoot = (n: bigint): bigint | null => {
  if (n < B0) return null;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= B1;
  while ((x + B1) * (x + B1) <= n) x += B1;
  return x * x === n ? x : null;
};
const HALF = real(q(1, 2));
/** The root when it is a finite sum: first of the leading term, then term by term. */
export function sqrtS(a: Surreal, terms = 6): Surreal {
  if (!a.length) return NONE;
  if (sign(a) < 0) throw new Error('A negative number has no root here, since these numbers are in order');
  const [n, d] = [bigRoot(a[0].c.n), bigRoot(a[0].c.d)];
  if (n === null || d === null) throw new Error('This root needs a coefficient that is not a fraction');
  const lead = power(mulS(a[0].e, HALF), q(n, d));
  let r = lead;
  for (let k = 0; k < terms; k++) {
    const rest = subS(a, mulS(r, r));
    if (!rest.length) return r;
    r = addS(r, divS([rest[0]], addS(lead, lead)).value);
  }
  throw new Error('The root is an endless series');
}
export function powS(a: Surreal, b: Surreal): Surreal {
  // Only ω to any power, and whole powers of anything.
  if (a.length === 1 && cmpQ(a[0].c, Q1) === 0 && a[0].e.length) return power(mulS(a[0].e, b));
  if (b.length > 1 || (b.length === 1 && (b[0].e.length || b[0].c.d !== B1))) throw new Error('Only ω can be raised to this power here');
  const k = b.length ? Number(b[0].c.n) : 0;
  if (Math.abs(k) > 12) throw new Error('Choose a power between −12 and 12');
  let out = whole(1);
  for (let i = 0; i < Math.abs(k); i++) out = mulS(out, a);
  if (k < 0) {
    const r = divS(whole(1), out);
    if (!r.ends) throw new Error('This power is an endless series');
    out = r.value;
  }
  return out;
}
/** "3ω^2 − ω + 1/2 + ω^(−1)", for the page to typeset. */
export function textS(a: Surreal): string {
  if (!a.length) return '0';
  return a.map(({ e, c }, i) => {
    const negative = c.n < B0;
    const m: Q = negative ? { n: -c.n, d: c.d } : c;
    const one = m.n === B1 && m.d === B1;
    const isUnit = e.length === 1 && !e[0].e.length && cmpQ(e[0].c, Q1) === 0;
    const base = !e.length ? '' : isUnit ? 'ω' : `ω^{${textS(e)}}`;
    const body = !base ? textQ(m) : one ? base : m.d === B1 ? `${textQ(m)}${base}` : `(${textQ(m)})${base}`;
    return i ? `${negative ? ' − ' : ' + '}${body}` : `${negative ? '−' : ''}${body}`;
  }).join('');
}

/* ------------------------------------------------------------------ reading what is typed */

export type Read = { value: Surreal; ends: boolean; error: null } | { value: null; error: string };
/** Reads numbers, w or ω, e or ε, + − * / ^, brackets and sqrt. */
export function readSurreal(source: string): Read {
  const s = source.replace(/\s+/g, '').replace(/ω/g, 'w').replace(/ε|eps/g, 'e').replace(/−/g, '-').replace(/[×·]/g, '*').replace(/√/g, 'sqrt');
  let at = 0;
  let ends = true;
  let depth = 0;
  const fail = (m: string): never => { throw new Error(m); };
  const atom = (): Surreal => {
    if (++depth > 40) fail('This is nested too deeply');
    try {
      if (s[at] === '-') { at++; return minusS(raised()); }
      if (s[at] === '(') {
        at++;
        const v = sum();
        if (s[at] !== ')') fail('A bracket is not closed');
        at++;
        return v;
      }
      if (s.startsWith('sqrt', at)) { at += 4; return sqrtS(atom()); }
      if (s[at] === 'w') { at++; return OMEGA; }
      if (s[at] === 'e') { at++; return EPSILON; }
      const m = /^\d{1,9}(\.\d{1,6})?/.exec(s.slice(at));
      if (!m) return fail(at < s.length ? `“${s[at]}” is not understood here` : 'Something is missing at the end');
      at += m[0].length;
      const [a, b = ''] = m[0].split('.');
      return real(q(BigInt(a + b), BigInt(10 ** b.length)));
    } finally { depth--; }
  };
  const raised = (): Surreal => {
    const a = atom();
    if (s[at] !== '^') return a;
    at++;
    return powS(a, raised());
  };
  const product = (): Surreal => {
    let v = raised();
    for (;;) {
      if (s[at] === '*') { at++; v = mulS(v, raised()); }
      else if (s[at] === '/') { at++; const r = divS(v, raised()); ends &&= r.ends; v = r.value; }
      else if (at < s.length && /[wes(\d]/.test(s[at])) v = mulS(v, raised());
      else return v;
      if (v.length > 60) fail('This has too many terms');
    }
  };
  const sum = (): Surreal => {
    let v = product();
    while (s[at] === '+' || s[at] === '-') v = s[at++] === '+' ? addS(v, product()) : subS(v, product());
    return v;
  };
  try {
    if (!s) return { value: null, error: 'Type a number' };
    if (s.length > 60) return { value: null, error: 'This is too long' };
    const value = sum();
    if (at < s.length) return { value: null, error: `“${s[at]}” is not understood here` };
    return { value, ends, error: null };
  } catch (err) {
    return { value: null, error: err instanceof Error ? err.message : String(err) };
  }
}

/* ------------------------------------------------------------------ days and the tree */

/** The closest older numbers on either side of a dyadic number: its left and right options in the tree. */
export function parents(x: number): { left: number | null; right: number | null } {
  if (x === 0) return { left: null, right: null };
  if (Number.isInteger(x)) return x > 0 ? { left: x - 1, right: null } : { left: null, right: x + 1 };
  let d = 1;
  while (!Number.isInteger(x * d)) d *= 2;
  return { left: x - 1 / d, right: x + 1 / d };
}
/** Up for +, down for −: the way from 0 to a dyadic number. */
export function signsOf(x: number): string {
  let [lo, hi, at, out] = [-Infinity, Infinity, 0, ''];
  while (at !== x && out.length < 60) {
    if (x > at) { lo = at; out += '+'; } else { hi = at; out += '−'; }
    at = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
  }
  return out;
}
const sums = new Map<string, number>();
/** Conway's own definitions, applied to the options, all the way down. */
export function addByDefinition(x: number, y: number): number {
  const key = `+${x},${y}`;
  const known = sums.get(key);
  if (known !== undefined) return known;
  const [a, b] = [parents(x), parents(y)];
  const lows = [a.left === null ? null : addByDefinition(a.left, y), b.left === null ? null : addByDefinition(x, b.left)].filter((v) => v !== null);
  const highs = [a.right === null ? null : addByDefinition(a.right, y), b.right === null ? null : addByDefinition(x, b.right)].filter((v) => v !== null);
  const v = simplest(Math.max(-Infinity, ...lows), Math.min(Infinity, ...highs));
  sums.set(key, v);
  return v;
}
export function mulOptions(x: number, y: number): { left: number[]; right: number[] } {
  const [a, b] = [parents(x), parents(y)];
  const cross = (p: number | null, r: number | null): number[] => {
    if (p === null || r === null) return [];
    return [addByDefinition(addByDefinition(mulByDefinition(p, y), mulByDefinition(x, r)), -mulByDefinition(p, r))];
  };
  return { left: [...cross(a.left, b.left), ...cross(a.right, b.right)], right: [...cross(a.left, b.right), ...cross(a.right, b.left)] };
}
export function mulByDefinition(x: number, y: number): number {
  const key = `*${x},${y}`;
  const known = sums.get(key);
  if (known !== undefined) return known;
  const { left, right } = mulOptions(x, y);
  const v = simplest(Math.max(-Infinity, ...left), Math.min(Infinity, ...right)) + 0;
  sums.set(key, v);
  return v;
}

/** Runs of equal signs, whose lengths are ordinals c·ω^k. The sign expansion of c·ω^e by Gonshor's rule, for dyadic c and e. */
export interface Run { up: boolean; power: number; count: number }
export function runs(coefficient: number, exponent: number): Run[] {
  const out: Run[] = [];
  const push = (up: boolean, k: number) => {
    const last = out[out.length - 1];
    if (last && last.up === up && last.power === k) last.count++;
    // A shorter run before a longer one of the same sign is swallowed by it.
    else if (last && last.up === up && last.power < k) { out.pop(); push(up, k); }
    else out.push({ up, power: k, count: 1 });
  };
  const c = Math.abs(coefficient);
  push(true, 0);
  let ups = 0;
  for (const s of signsOf(exponent)) {
    if (s === '+') { ups++; push(true, ups); } else push(false, ups + 1);
  }
  for (const s of signsOf(c).slice(1)) push(s === '+', ups);
  return coefficient < 0 ? out.map((r) => ({ ...r, up: !r.up })) : out;
}

/* ------------------------------------------------------------------ the simplest number between two sets */

export interface Card { id: string; text: string; /** A single number, or an endless list of them. */ list: (k: number) => Surreal; endless: boolean; rises: boolean }
const single = (id: string, text: string, v: Surreal): Card => ({ id, text, list: () => v, endless: false, rises: true });
export const CARDS: readonly Card[] = [
  single('m1', '−1', whole(-1)),
  single('0', '0', NONE),
  single('half', '1/2', HALF),
  single('1', '1', whole(1)),
  single('2', '2', whole(2)),
  { id: 'n', text: '1, 2, 3, …', list: (k) => whole(k + 1), endless: true, rises: true },
  { id: 'halves', text: '1, 1/2, 1/4, …', list: (k) => real(q(1, 2 ** Math.min(50, k))), endless: true, rises: false },
  single('e', 'ε', EPSILON),
  single('w', 'ω', OMEGA),
  { id: 'wn', text: 'ω, ω − 1, ω − 2, …', list: (k) => subS(OMEGA, whole(k)), endless: true, rises: false },
];
/** Is x above every number on the card? For an endless list, compare with its limit behaviour far out. */
const FAR = 45;
const above = (x: Surreal, c: Card) => compareS(x, c.list(c.endless && c.rises ? FAR : 0)) > 0;
const below = (x: Surreal, c: Card) => compareS(x, c.list(c.endless && !c.rises ? FAR : 0)) < 0;
interface Candidate { value: Surreal; day: string }
/** Numbers in the order of their birthdays, enough for every choice of cards. */
export const CANDIDATES: readonly Candidate[] = (() => {
  const out: Candidate[] = [{ value: NONE, day: '0' }];
  const small: number[] = [];
  for (let n = -80; n <= 80; n++) small.push(n / 16);
  small.filter((v) => v).sort((a, b) => birthday(a) - birthday(b)).forEach((v) => out.push({ value: real(q(Math.round(v * 16), 16)), day: String(birthday(v)) }));
  const both = (v: Surreal, day: string) => out.push({ value: v, day }, { value: minusS(v), day });
  both(OMEGA, 'ω');
  for (const b of [0, 0.5, 1, 1.5, 2, 3]) for (const s of [EPSILON, minusS(EPSILON)]) if (b || sign(s) > 0) both(addS(real(q(2 * b, 2)), s), 'ω');
  for (let n = 1; n <= 4; n++) {
    both(addS(OMEGA, whole(n)), `ω + ${n}`);
    both(subS(OMEGA, whole(n)), `ω + ${n}`);
    if (n === 1) { both(mulS(EPSILON, HALF), 'ω + 1'); both(mulS(EPSILON, whole(2)), 'ω + 1'); }
  }
  both(mulS(OMEGA, HALF), 'ω·2');
  both(mulS(OMEGA, whole(2)), 'ω·2');
  return out;
})();
export type Born = { kind: 'number'; value: Surreal; day: string } | { kind: 'clash'; low: Card; high: Card } | { kind: 'unknown' };
export function born(left: readonly Card[], right: readonly Card[]): Born {
  for (const l of left) for (const r of right) {
    // Every left number must be below every right one: compare the far ends of both lists.
    const [x, y] = [l.list(l.endless && l.rises ? FAR : 0), r.list(r.endless && !r.rises ? FAR : 0)];
    const meets = compareS(x, y) >= 0;
    if (meets) return { kind: 'clash', low: l, high: r };
  }
  const hit = CANDIDATES.find(({ value }) => left.every((c) => above(value, c)) && right.every((c) => below(value, c)));
  return hit ? { kind: 'number', ...hit } : { kind: 'unknown' };
}

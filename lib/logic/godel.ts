/**
 * Codes for formulas, substitution as an operation on codes, sentences that speak about their own code, and a checker for
 * proofs written as one long number. Every symbol gets two decimal digits, so a code can be read by eye.
 */
import { type Formula, type Term, atom, fn, imp, isBinary, isQuantified, isUnary, key, parse, same, show, subst, v } from './formula';

/** The alphabet, in order; the first symbol has code 10. */
export const ALPHABET = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '·', '=', '<', '≤', '¬', '∧', '∨', '→', '↔', '∀', '∃', '(', ')', ',', 'S', 'D', 'x', 'y', 'z', 'u', 'w', 'Even', 'Prime', 'Prov', 'Long'] as const;
const CODE = new Map<string, number>(ALPHABET.map((s, i) => [s, 10 + i]));
/** Separates the lines of a proof. */
const BREAK = 99;
export const codeOfSymbol = (s: string): number | undefined => CODE.get(s);

const termText = (t: Term): string => {
  if (t.t === 'var') return t.name;
  if (t.args.length === 2 && (t.name === '+' || t.name === '·')) return `(${termText(t.args[0])}${t.name}${termText(t.args[1])})`;
  return t.args.length ? `${t.name}(${t.args.map(termText).join(',')})` : t.name;
};
/** One fixed way to write each formula, with a bracket pair for every two-place sign, so that codes are unambiguous. */
export function strict(f: Formula): string {
  if (f.k === 'atom') return f.args.length === 2 && ['=', '<', '≤'].includes(f.p) ? `${termText(f.args[0])}${f.p}${termText(f.args[1])}` : `${f.p}(${f.args.map(termText).join(',')})`;
  if (isBinary(f)) return `(${strict(f.a)}${{ and: '∧', or: '∨', imp: '→', iff: '↔' }[f.k]}${strict(f.b)})`;
  if (isQuantified(f)) return `${f.k === 'all' ? '∀' : '∃'}${f.v}${f.a.k === 'atom' ? `(${strict(f.a)})` : strict(f.a)}`;
  if (f.k === 'not') return `¬${strict(f.a)}`;
  throw new Error(`${isUnary(f) ? f.k : show(f)} is not part of this language`);
}
export function symbols(text: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; ) {
    const word = ['Even', 'Prime', 'Prov', 'Long'].find((w) => text.startsWith(w, i)) ?? text[i];
    if (!CODE.has(word)) throw new Error(`“${word}” has no code here`);
    out.push(word);
    i += word.length;
  }
  return out;
}
const joinCodes = (cs: readonly number[]): bigint => BigInt(cs.join('') || '0');
export const encodeText = (text: string): bigint => joinCodes(symbols(text).map((s) => CODE.get(s)!));
export const encode = (f: Formula): bigint => encodeText(strict(f));

/** The symbols of a code, with null for a pair of digits that stands for nothing. */
export function decodeSymbols(n: bigint | string): (string | null)[] {
  const s = String(n);
  const out: (string | null)[] = [];
  for (let i = 0; i < s.length; i += 2) out.push(s.length - i < 2 ? null : (ALPHABET[Number(s.slice(i, i + 2)) - 10] ?? null));
  return out;
}
export type Decoded = { ok: true; formula: Formula; text: string } | { ok: false; why: string };
export function decode(n: bigint | string): Decoded {
  const syms = decodeSymbols(n);
  const at = syms.indexOf(null);
  if (at >= 0) return { ok: false, why: String(n).length % 2 ? 'it has an odd number of digits, so it does not split into pairs' : `the pair ${String(n).slice(2 * at, 2 * at + 2)} is not the code of any symbol` };
  const text = syms.join('');
  const r = parse(text, 'first-order', 100_000, 100_000);
  if (!r.ok) return { ok: false, why: `${text.length > 60 ? `${text.slice(0, 60)}…` : text} is not a formula` };
  try {
    return strict(r.formula) === text ? { ok: true, formula: r.formula, text } : { ok: false, why: 'brackets are not placed the one way that is allowed' };
  } catch {
    return { ok: false, why: 'it uses signs outside this language' };
  }
}

/** Gödel's own way (1931): the first symbol is the power of 2, the second the power of 3, the third the power of 5, … */
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
export const MAX_PRIME_SYMBOLS = PRIMES.length;
/** Small codes for the few signs that the prime-power method is shown with. */
export const PRIME_SIGNS = ['0', 'S', '+', '·', '=', '(', ')', '¬', '→', '∀', 'x', 'y'] as const;
export function primeCode(signs: readonly string[]): bigint {
  if (signs.length > PRIMES.length) throw new Error('too many symbols');
  return signs.reduce((n, s, i) => {
    const e = PRIME_SIGNS.indexOf(s as '0') + 1;
    if (!e) throw new Error(`“${s}” has no code here`);
    return n * BigInt(PRIMES[i]) ** BigInt(e);
  }, BigInt(1));
}
export type Factored = { signs: string[]; powers: { prime: number; power: number }[]; left: bigint };
/** Take the number apart again. `left` is 1 when it was the code of a string. */
export function primeDecode(n: bigint): Factored {
  const powers: Factored['powers'] = [];
  let left = n;
  if (n > BigInt(0))
    for (const p of PRIMES) {
      let e = 0;
      while (left % BigInt(p) === BigInt(0)) {
        left /= BigInt(p);
        e++;
      }
      powers.push({ prime: p, power: e });
      if (left === BigInt(1)) break;
    }
  return { powers, signs: powers.map(({ power }) => PRIME_SIGNS[power - 1] ?? '?'), left };
}
export const nthPrime = (i: number): number => PRIMES[i];

/* ------------------------------------------------------------ self-reference */

export const numeral = (n: bigint | number): Term => fn(String(n));
/** D: from the code of a formula about x, the code of that formula with its own code put in for x. Works on codes alone. */
export function diagonal(n: bigint): bigint | null {
  const syms = decodeSymbols(n);
  if (syms.includes(null)) return null;
  const own = String(n).split('').map((d) => CODE.get(d)!);
  const d = decode(n);
  if (!d.ok) return null;
  // Replace x only where it is free.
  const out: number[] = [];
  const free = freePlaces(d.formula);
  let seen = -1;
  syms.forEach((s, i) => {
    if (s === 'x' && syms[i - 1] !== '∀' && syms[i - 1] !== '∃') {
      seen++;
      if (free[seen]) {
        out.push(...own);
        return;
      }
    }
    out.push(CODE.get(s!)!);
  });
  return joinCodes(out);
}
/** For each x in a term, in reading order, whether it is free. */
function freePlaces(f: Formula): boolean[] {
  const out: boolean[] = [];
  const term = (t: Term, b: boolean) => (t.t === 'var' ? t.name === 'x' && out.push(!b) : t.args.forEach((a) => term(a, b)));
  const go = (g: Formula, b: boolean) => {
    if (g.k === 'atom') g.args.forEach((a) => term(a, b));
    else if (isQuantified(g)) go(g.a, b || g.v === 'x');
    else {
      if ('a' in g) go(g.a, b);
      if ('b' in g) go(g.b, b);
    }
  };
  go(f, false);
  return out;
}

export interface SelfReference {
  /** φ(x), the reader's property. */
  property: Formula;
  /** φ(D(x)). */
  half: Formula;
  /** m, the code of the half. */
  m: bigint;
  /** φ(D(m)). */
  sentence: Formula;
  /** Its code, read off its own symbols. */
  code: bigint;
  /** D(m), worked out separately from the number m. */
  value: bigint;
}
/** The diagonal lemma, carried out: a sentence that has the property φ said of its own code. */
export function selfReference(property: Formula): SelfReference {
  const half = subst(property, 'x', fn('D', v('x')));
  const m = encode(half);
  const sentence = subst(half, 'x', numeral(m));
  return { property, half, m, sentence, code: encode(sentence), value: diagonal(m)! };
}

/* ------------------------------------------------------------ evaluating sentences about numbers */

export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  let out = BigInt(1);
  let x = b % m;
  for (let k = e; k > BigInt(0); k >>= BigInt(1)) {
    if (k & BigInt(1)) out = (out * x) % m;
    x = (x * x) % m;
  }
  return out;
}
/** Miller and Rabin's test. A “no” is certain; a “yes” for a long number is only overwhelmingly likely. */
export function probablyPrime(n: bigint): boolean {
  if (n < BigInt(2)) return false;
  const small = [BigInt(2), BigInt(3), BigInt(5), BigInt(7), BigInt(11), BigInt(13), BigInt(17), BigInt(19), BigInt(23), BigInt(29), BigInt(31), BigInt(37)];
  for (const p of small) if (n % p === BigInt(0)) return n === p;
  let d = n - BigInt(1);
  let r = 0;
  while (!(d & BigInt(1))) {
    d >>= BigInt(1);
    r++;
  }
  return small.every((a) => {
    let x = modPow(a, d, n);
    if (x === BigInt(1) || x === n - BigInt(1)) return true;
    for (let i = 1; i < r; i++) {
      x = (x * x) % n;
      if (x === n - BigInt(1)) return true;
    }
    return false;
  });
}
export function termNumber(t: Term): bigint | null {
  if (t.t === 'var') return null;
  if (!t.args.length) return /^\d+$/.test(t.name) ? BigInt(t.name) : null;
  const as = t.args.map(termNumber);
  if (as.some((a) => a === null)) return null;
  const [a, b] = as as bigint[];
  if (t.name === '+') return a + b;
  if (t.name === '·') return a * b;
  if (t.name === 'S') return a + BigInt(1);
  return t.name === 'D' ? diagonal(a) : null;
}
/** True, false, or null when working it out is not a finite calculation done here. */
export function decideByCounting(f: Formula): boolean | null {
  if (f.k === 'not') {
    const a = decideByCounting(f.a);
    return a === null ? null : !a;
  }
  if (isBinary(f)) {
    const a = decideByCounting(f.a);
    const b = decideByCounting(f.b);
    if (f.k === 'and') return a === false || b === false ? false : a === null || b === null ? null : true;
    if (f.k === 'or') return a || b ? true : a === null || b === null ? null : false;
    if (f.k === 'imp') return a === false || b ? true : a === null || b === null ? null : false;
    return a === null || b === null ? null : a === b;
  }
  if (f.k !== 'atom') return null;
  const xs = f.args.map(termNumber);
  if (xs.some((x) => x === null)) return null;
  const [a, b] = xs as bigint[];
  switch (f.p) {
    case '=': return a === b;
    case '<': return a < b;
    case '≤': return a <= b;
    case 'Even': return a % BigInt(2) === BigInt(0);
    case 'Prime': return probablyPrime(a);
    // Long(n): n has more than a hundred digits.
    case 'Long': return a >= BigInt(10) ** BigInt(100);
    default: return null;
  }
}

/* ------------------------------------------------------------ proofs as numbers */

const f = (s: string): Formula => {
  const r = parse(s, 'first-order');
  if (!r.ok) throw new Error(s);
  return r.formula;
};
/** Robinson's arithmetic Q (1950), without induction: already enough for Gödel's argument. */
export const Q: readonly { name: string; f: Formula }[] = [
  { name: 'Q1', f: f('∀x ¬S(x) = 0') },
  { name: 'Q2', f: f('∀x∀y (S(x) = S(y) → x = y)') },
  { name: 'Q3', f: f('∀x (¬x = 0 → ∃y x = S(y))') },
  { name: 'Q4', f: f('∀x x + 0 = x') },
  { name: 'Q5', f: f('∀x∀y x + S(y) = S(x + y)') },
  { name: 'Q6', f: f('∀x x · 0 = 0') },
  { name: 'Q7', f: f('∀x∀y x · S(y) = (x · y) + x') },
];

/** Is this an instance of “∀x φ(x) → φ(t)”? */
function isInstance(g: Formula): boolean {
  if (g.k !== 'imp' || g.a.k !== 'all') return false;
  const { v: x, a: body } = g.a;
  if (same(body, g.b)) return true;
  // The term, if there is one, sits where x is free: look for it by walking both together.
  let t: Term | null = null;
  const terms = (a: Term, b: Term): void => {
    if (a.t === 'var') {
      if (a.name === x) t ??= b;
      return;
    }
    if (b.t === 'fn' && b.args.length === a.args.length) a.args.forEach((c, i) => terms(c, b.args[i]));
  };
  const go = (a: Formula, b: Formula): void => {
    if (a.k !== b.k || (isQuantified(a) && a.v === x)) return;
    if (a.k === 'atom' && b.k === 'atom' && a.args.length === b.args.length) a.args.forEach((c, i) => terms(c, b.args[i]));
    if ('a' in a && 'a' in b) go(a.a, b.a);
    if ('b' in a && 'b' in b) go(a.b, b.b);
  };
  go(body, g.b);
  return t !== null && same(subst(body, x, t), g.b);
}
const eqn = (g: Formula): readonly [Term, Term] | null => (g.k === 'atom' && g.p === '=' ? [g.args[0], g.args[1]] : null);
const st = (a: Term, b: Term) => termText(a) === termText(b);
/** t = t;  a = b → S(a) = S(b);  a = b → (b = c → a = c). */
function isEquality(g: Formula): boolean {
  const e = eqn(g);
  if (e) return st(e[0], e[1]);
  if (g.k !== 'imp') return false;
  const p = eqn(g.a);
  if (!p) return false;
  const q = eqn(g.b);
  if (q) return q[0].t === 'fn' && q[1].t === 'fn' && q[0].name === 'S' && q[1].name === 'S' && q[0].args.length === 1 && q[1].args.length === 1 && st(q[0].args[0], p[0]) && st(q[1].args[0], p[1]);
  if (g.b.k !== 'imp') return false;
  const [r, s] = [eqn(g.b.a), eqn(g.b.b)];
  return !!r && !!s && st(r[0], p[1]) && st(s[0], p[0]) && st(s[1], r[1]);
}
export type LineVerdict = { text: string; ok: true; why: string; from: number[] } | { text: string; ok: false; why: string };
export interface ProofVerdict {
  lines: LineVerdict[];
  ok: boolean;
  proves: Formula | null;
}
export const encodeProof = (fs: readonly Formula[]): bigint => BigInt(fs.map((g) => String(encode(g))).join(String(BREAK)));
/** Read a number as a proof and judge it. This is the relation “p is the code of a proof of s”, computed. */
export function checkProofCode(n: bigint | string): ProofVerdict {
  const digits = String(n);
  const chunks: string[] = [''];
  for (let i = 0; i < digits.length; i += 2) {
    const pair = digits.slice(i, i + 2);
    if (pair === String(BREAK)) chunks.push('');
    else chunks[chunks.length - 1] += pair;
  }
  const known: Formula[] = [];
  const keys: string[] = [];
  const lines = chunks.map((c): LineVerdict => {
    const d = decode(c);
    if (!d.ok) {
      known.push(f('0 = 1'));
      keys.push('');
      return { text: decodeSymbols(c).map((s) => s ?? '?').join(''), ok: false, why: d.why };
    }
    const g = d.formula;
    const verdict = (): LineVerdict => {
      const q = Q.find((a) => same(a.f, g));
      if (q) return { text: d.text, ok: true, why: `axiom ${q.name}`, from: [] };
      if (isInstance(g)) return { text: d.text, ok: true, why: 'a “for all” put to use', from: [] };
      if (isEquality(g)) return { text: d.text, ok: true, why: 'a law of equality', from: [] };
      for (let i = 0; i < known.length; i++) {
        if (!keys[i]) continue;
        const j = keys.indexOf(key(imp(known[i], g)));
        if (j >= 0) return { text: d.text, ok: true, why: `from lines ${j + 1} and ${i + 1}`, from: [j, i] };
      }
      return { text: d.text, ok: false, why: 'it is not an axiom and does not follow from lines above it' };
    };
    const r = verdict();
    known.push(g);
    keys.push(r.ok ? key(g) : '');
    return r;
  });
  const ok = lines.every((l) => l.ok);
  return { lines, ok, proves: ok ? known[known.length - 1] : null };
}

const S = (t: Term): Term => fn('S', t);
/** The numeral S(S(…0)). */
export const strokes = (n: number): Term => (n ? S(strokes(n - 1)) : fn('0'));
/** A proof in Q that a + b = c for small numbers, line by line. */
export function proveSum(a: number, b: number): Formula[] {
  const out: Formula[] = [];
  const say = (g: Formula) => {
    if (!out.some((o) => same(o, g))) out.push(g);
    return g;
  };
  const eq = (s: Term, t: Term) => atom('=', s, t);
  const plus = (s: Term, t: Term) => fn('+', s, t);
  const instance = (g: Formula, t: Term): Formula => {
    if (g.k !== 'all') throw new Error('not a “for all”');
    const h = subst(g.a, g.v, t);
    say(imp(g, h));
    return say(h);
  };
  const A = strokes(a);
  // A + 0 = A
  let have = instance(say(Q[3].f), A);
  for (let k = 0; k < b; k++) {
    const step = instance(instance(say(Q[4].f), A), strokes(k));
    const sum = plus(A, strokes(k));
    const total = strokes(a + k);
    say(imp(have, eq(S(sum), S(total))));
    say(eq(S(sum), S(total)));
    const chain = imp(eq(S(sum), S(total)), eq(plus(A, strokes(k + 1)), S(total)));
    say(imp(step, chain));
    say(chain);
    have = say(eq(plus(A, strokes(k + 1)), S(total)));
  }
  return out;
}

/* ------------------------------------------------------------ where consistency enters */

/** A place on the list of all proofs, or null for “never”. */
export interface Race {
  proof: number | null;
  refutation: number | null;
}
export interface RaceStep {
  text: string;
  tone: 'fact' | 'inside' | 'clash';
}
export interface RaceVerdict {
  steps: RaceStep[];
  /** The theory proves a sentence and its denial. */
  inconsistent: boolean;
  /** Consistent, but it says that a number with a certain property exists while refuting it for 0, 1, 2, … */
  omegaInconsistent: boolean;
  /** Is the sentence true of the ordinary numbers? */
  sentenceTrue: boolean;
}
/** Suppose proof number p proves the sentence and proof number q refutes it. What follows for a theory that can check codes? */
export function race(kind: 'godel' | 'rosser', { proof: p, refutation: q }: Race): RaceVerdict {
  const steps: RaceStep[] = [];
  const fact = (text: string) => steps.push({ text, tone: 'fact' });
  const inside = (text: string) => steps.push({ text, tone: 'inside' });
  const clash = (text: string) => steps.push({ text, tone: 'clash' });
  let proves = p !== null;
  let refutes = q !== null;
  let omega = false;
  if (p !== null) fact(`Proof number ${p} proves the sentence.`);
  if (q !== null) fact(`Proof number ${q} refutes it.`);
  if (kind === 'godel') {
    if (p !== null) {
      inside(`Checking a proof is a calculation, so the theory proves “number ${p} is a proof of the sentence”.`);
      inside('So it proves “the sentence has a proof”, which is the denial of what the sentence says.');
      refutes = true;
    } else if (q !== null) {
      inside('Refuting the sentence means proving “the sentence has a proof”.');
      inside('Yet no number is a proof of it, and the theory can check each one: not 0, not 1, not 2, and so on.');
      omega = true;
    }
  } else if (p !== null && (q === null || p < q)) {
    inside(`The theory checks numbers 0 to ${p} and finds no refutation among them.`);
    inside(`So it proves “there is a proof, number ${p}, with no refutation before it”, which is the denial of what Rosser’s sentence says.`);
    refutes = true;
  } else if (q !== null) {
    inside(`The theory checks numbers 0 to ${q} and finds no proof among them.`);
    inside(`So it proves “any proof comes after number ${q}, which is a refutation”, which is exactly what Rosser’s sentence says.`);
    proves = true;
  }
  const inconsistent = proves && refutes;
  if (inconsistent) clash('The theory proves the sentence and its denial. It is inconsistent.');
  else if (omega) clash('No contradiction, but the theory claims that a proof exists while ruling out every number in turn. It is ω-inconsistent.');
  else fact('Neither the sentence nor its denial has a proof. The theory is incomplete.');
  // Gödel: “no proof of me”. Rosser: “every proof of me has a refutation before it”.
  const sentenceTrue = kind === 'godel' ? p === null : p === null || (q !== null && q <= p);
  return { steps, inconsistent, omegaInconsistent: omega && !inconsistent, sentenceTrue };
}

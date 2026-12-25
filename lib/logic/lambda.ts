/**
 * Proofs as programs (Curry 1934, Howard 1969): terms with their most general types, types read as formulas, programs read
 * off natural-deduction proofs, reduction one step at a time, and a machine that can go back on its word.
 */
import { type Formula, BOT, TOP, and, atom, imp, isBinary, not, or } from './formula';
import type { Context, Proof } from './kernel';

export type Lam =
  | { k: 'var'; x: string }
  | { k: 'lam'; x: string; a: Lam }
  | { k: 'app'; a: Lam; b: Lam }
  | { k: 'pair'; a: Lam; b: Lam }
  | { k: 'fst' | 'snd' | 'inl' | 'inr' | 'absurd'; a: Lam }
  | { k: 'case'; a: Lam; x: string; b: Lam; y: string; c: Lam }
  | { k: 'unit' };
export const lam = (x: string, a: Lam): Lam => ({ k: 'lam', x, a });
export const app = (a: Lam, b: Lam): Lam => ({ k: 'app', a, b });
export const ref = (x: string): Lam => ({ k: 'var', x });

export type ParsedLam = { ok: true; term: Lam } | { ok: false; error: string };
class Problem extends Error {}
const KEYWORDS = new Set(['fst', 'snd', 'inl', 'inr', 'absurd', 'case', 'of', 'unit']);
/** λx. body (or \x. body), f a, (a, b), fst p, snd p, inl a, inr b, absurd a, case s of x. a | y. b */
export function parseLam(src: string): ParsedLam {
  try {
    if (!src.trim()) throw new Problem('type a program');
    if (src.length > 200) throw new Problem('that is longer than the 200 characters read here');
    const ts: string[] = [];
    let rest = src;
    while ((rest = rest.trimStart())) {
      const m = /^(?:[a-z][a-z0-9]*′*|[λ\\().,|])/.exec(rest);
      if (!m) throw new Problem(`“${[...rest][0]}” is not a symbol this reads`);
      ts.push(m[0] === '\\' ? 'λ' : m[0]);
      rest = rest.slice(m[0].length);
    }
    let i = 0;
    const expect = (t: string) => {
      if (ts[i++] !== t) throw new Problem(ts[i - 1] === undefined ? `a “${t}” is missing at the end` : `expected “${t}” but found “${ts[i - 1]}”`);
    };
    const name = () => {
      const t = ts[i++];
      if (!t || !/^[a-z]/.test(t) || KEYWORDS.has(t)) throw new Problem('a small-letter name was expected');
      return t;
    };
    const starts = (t: string | undefined) => t !== undefined && (t === '(' || (/^[a-z]/.test(t) && t !== 'of'));
    const term = (): Lam => {
      if (ts[i] === 'λ') {
        i++;
        const xs = [name()];
        while (ts[i] !== '.' && ts[i] !== undefined) xs.push(name());
        expect('.');
        return xs.reduceRight((b, x) => lam(x, b), term());
      }
      if (ts[i] === 'case') {
        i++;
        const a = term();
        expect('of');
        const x = name();
        expect('.');
        const b = term();
        expect('|');
        const y = name();
        expect('.');
        return { k: 'case', a, x, b, y, c: term() };
      }
      let a = unary();
      while (starts(ts[i]) || ts[i] === 'λ') {
        if (ts[i] === 'λ' || ts[i] === 'case') return app(a, term());
        a = app(a, unary());
      }
      return a;
    };
    const unary = (): Lam => {
      const t = ts[i];
      if (t === 'fst' || t === 'snd' || t === 'inl' || t === 'inr' || t === 'absurd') {
        i++;
        return { k: t, a: unary() };
      }
      if (t === 'unit') {
        i++;
        return { k: 'unit' };
      }
      if (t === '(') {
        i++;
        const a = term();
        if (ts[i] === ',') {
          i++;
          const b = term();
          expect(')');
          return { k: 'pair', a, b };
        }
        expect(')');
        return a;
      }
      if (t === undefined) throw new Problem('something is missing at the end');
      if (!/^[a-z]/.test(t) || KEYWORDS.has(t)) throw new Problem(`“${t}” was not expected there`);
      i++;
      return ref(t);
    };
    const out = term();
    if (i < ts.length) throw new Problem(`“${ts[i]}” was not expected there`);
    return { ok: true, term: out };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.message };
    throw e;
  }
}
export function showLam(t: Lam, level = 0): string {
  const wrap = (s: string, min: number) => (level > min ? `(${s})` : s);
  switch (t.k) {
    case 'var': return t.x;
    case 'unit': return 'unit';
    case 'lam': {
      const xs = [t.x];
      let b = t.a;
      while (b.k === 'lam') {
        xs.push(b.x);
        b = b.a;
      }
      return wrap(`λ${xs.join(' ')}. ${showLam(b)}`, 0);
    }
    case 'app': return wrap(`${showLam(t.a, 1)} ${showLam(t.b, 2)}`, 1);
    case 'pair': return `(${showLam(t.a)}, ${showLam(t.b)})`;
    case 'case': return wrap(`case ${showLam(t.a)} of ${t.x}. ${showLam(t.b, 1)} | ${t.y}. ${showLam(t.c)}`, 0);
    default: return wrap(`${t.k} ${showLam(t.a, 2)}`, 1);
  }
}

export function freeIn(t: Lam, out = new Set<string>(), bound: readonly string[] = []): Set<string> {
  if (t.k === 'var') {
    if (!bound.includes(t.x)) out.add(t.x);
  } else if (t.k === 'lam') freeIn(t.a, out, [...bound, t.x]);
  else if (t.k === 'case') {
    freeIn(t.a, out, bound);
    freeIn(t.b, out, [...bound, t.x]);
    freeIn(t.c, out, [...bound, t.y]);
  } else {
    if ('a' in t) freeIn(t.a, out, bound);
    if ('b' in t) freeIn(t.b, out, bound);
  }
  return out;
}

/* ------------------------------------------------------------ types */

type Ty = { v: number; to?: Ty } | { op: 'imp' | 'and' | 'or'; a: Ty; b: Ty } | { op: 'top' | 'bot' };
const find = (t: Ty): Ty => ('v' in t && t.to ? find(t.to) : t);
const occurs = (x: Ty, t0: Ty): boolean => {
  const t = find(t0);
  return t === x || ('a' in t && (occurs(x, t.a) || occurs(x, t.b)));
};
function unify(a0: Ty, b0: Ty, where: Lam): void {
  const a = find(a0);
  const b = find(b0);
  if (a === b) return;
  if ('v' in a) {
    if (occurs(a, b)) throw new Problem(`${showLam(where)} would need a type that contains itself`);
    a.to = b;
  } else if ('v' in b) unify(b, a, where);
  else if (a.op !== b.op) throw new Problem(`in ${showLam(where)}, ${WORD[a.op]} meets ${WORD[b.op]}`);
  else if ('a' in a && 'a' in b) {
    unify(a.a, b.a, where);
    unify(a.b, b.b, where);
  }
}
const WORD = { imp: 'a function', and: 'a pair', or: 'a choice', top: 'the empty token', bot: 'the impossible' } as const;
export type Typed = { ok: true; type: Formula; inputs: { x: string; type: Formula }[]; /** The type of every part, by its path. */ parts: ReadonlyMap<LamPath, Formula> } | { ok: false; error: string };
/** The most general type (Hindley 1969, Milner 1978), read as a formula with letters A, B, C … Loose variables become assumptions. */
export function typeOf(t: Lam): Typed {
  let n = 0;
  const fresh = (): Ty => ({ v: n++ });
  const loose = new Map<string, Ty>();
  const at = new Map<LamPath, Ty>();
  const go = (e: Lam, env: ReadonlyMap<string, Ty>, path: LamPath = ''): Ty => {
    const ty = look(e, env, path);
    at.set(path, ty);
    return ty;
  };
  const look = (e: Lam, env: ReadonlyMap<string, Ty>, path: LamPath): Ty => {
    switch (e.k) {
      case 'var': {
        const known = env.get(e.x) ?? loose.get(e.x);
        if (known) return known;
        const ty = fresh();
        loose.set(e.x, ty);
        return ty;
      }
      case 'unit': return { op: 'top' };
      case 'lam': {
        const a = fresh();
        return { op: 'imp', a, b: go(e.a, new Map(env).set(e.x, a), `${path}a`) };
      }
      case 'app': {
        const f = go(e.a, env, `${path}a`);
        const a = go(e.b, env, `${path}b`);
        const b = fresh();
        unify(f, { op: 'imp', a, b }, e);
        return b;
      }
      case 'pair': return { op: 'and', a: go(e.a, env, `${path}a`), b: go(e.b, env, `${path}b`) };
      case 'fst':
      case 'snd': {
        const [a, b] = [fresh(), fresh()];
        unify(go(e.a, env, `${path}a`), { op: 'and', a, b }, e);
        return e.k === 'fst' ? a : b;
      }
      case 'inl': return { op: 'or', a: go(e.a, env, `${path}a`), b: fresh() };
      case 'inr': return { op: 'or', a: fresh(), b: go(e.a, env, `${path}a`) };
      case 'absurd':
        unify(go(e.a, env, `${path}a`), { op: 'bot' }, e);
        return fresh();
      case 'case': {
        const [a, b] = [fresh(), fresh()];
        unify(go(e.a, env, `${path}a`), { op: 'or', a, b }, e.a);
        const p = go(e.b, new Map(env).set(e.x, a), `${path}b`);
        unify(p, go(e.c, new Map(env).set(e.y, b), `${path}c`), e);
        return p;
      }
    }
  };
  try {
    const ty = go(t, new Map());
    const names = new Map<Ty, string>();
    const read = (x0: Ty): Formula => {
      const x = find(x0);
      if ('v' in x) {
        let s = names.get(x);
        if (!s) names.set(x, (s = names.size < 26 ? String.fromCharCode(65 + names.size) : `A${names.size}`));
        return atom(s);
      }
      if (x.op === 'top') return TOP;
      if (!('a' in x)) return BOT;
      const [a, b] = [read(x.a), read(x.b)];
      return x.op === 'imp' ? (b.k === 'bot' ? not(a) : imp(a, b)) : x.op === 'and' ? and(a, b) : or(a, b);
    };
    const inputs = [...loose].map(([x, y]) => ({ x, type: read(y) }));
    const type = read(ty);
    return { ok: true, type, inputs, parts: new Map([...at].map(([k, t]) => [k, read(t)])) };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.message };
    throw e;
  }
}
/** Can the letters of the general formula be filled in to give this one? ¬A counts as A → ⊥. */
export function isInstanceOf(f: Formula, general: Formula): boolean {
  const map = new Map<string, string>();
  const plain = (g: Formula): Formula => (g.k === 'not' ? imp(plain(g.a), BOT) : isBinary(g) ? (g.k === 'iff' ? and(imp(plain(g.a), plain(g.b)), imp(plain(g.b), plain(g.a))) : { ...g, a: plain(g.a), b: plain(g.b) }) : g);
  const go = (a: Formula, b: Formula): boolean => {
    if (b.k === 'atom') {
      const s = JSON.stringify(a);
      if (!map.has(b.p)) map.set(b.p, s);
      return map.get(b.p) === s;
    }
    if (isBinary(a) && isBinary(b)) return a.k === b.k && go(a.a, b.a) && go(a.b, b.b);
    return a.k === b.k;
  };
  return go(plain(f), plain(general));
}

/* ------------------------------------------------------------ running */

export function substLam(t: Lam, x: string, by: Lam): Lam {
  const danger = freeIn(by);
  const under = (y: string, body: Lam): [string, Lam] => {
    if (y === x) return [y, body];
    if (!danger.has(y) || !freeIn(body).has(x)) return [y, substLam(body, x, by)];
    const avoid = new Set([...danger, ...freeIn(body), x]);
    let z = y;
    while (avoid.has(z)) z += '′';
    return [z, substLam(substLam(body, y, ref(z)), x, by)];
  };
  switch (t.k) {
    case 'var': return t.x === x ? by : t;
    case 'unit': return t;
    case 'lam': {
      const [y, a] = under(t.x, t.a);
      return { ...t, x: y, a };
    }
    case 'case': {
      const [y, b] = under(t.x, t.b);
      const [z, c] = under(t.y, t.c);
      return { ...t, a: substLam(t.a, x, by), x: y, b, y: z, c };
    }
    case 'app':
    case 'pair': return { ...t, a: substLam(t.a, x, by), b: substLam(t.b, x, by) };
    default: return { ...t, a: substLam(t.a, x, by) };
  }
}
/** The result if the term itself is a detour: something built and at once taken apart. */
export function contract(t: Lam): Lam | null {
  if (t.k === 'app' && t.a.k === 'lam') return substLam(t.a.a, t.a.x, t.b);
  if (t.k === 'fst' && t.a.k === 'pair') return t.a.a;
  if (t.k === 'snd' && t.a.k === 'pair') return t.a.b;
  if (t.k === 'case' && t.a.k === 'inl') return substLam(t.b, t.x, t.a.a);
  if (t.k === 'case' && t.a.k === 'inr') return substLam(t.c, t.y, t.a.a);
  return null;
}
export type LamPath = string;
/** All detours, outermost and leftmost first. */
export function detours(t: Lam, path: LamPath = ''): LamPath[] {
  const out = contract(t) ? [path] : [];
  if ('a' in t) out.push(...detours(t.a, `${path}a`));
  if ('b' in t) out.push(...detours(t.b, `${path}b`));
  if ('c' in t) out.push(...detours(t.c, `${path}c`));
  return out;
}
export function reduceAt(t: Lam, path: LamPath): Lam {
  if (!path) return contract(t) ?? t;
  const k = path[0] as 'a';
  return { ...t, [k]: reduceAt((t as unknown as Record<string, Lam>)[k], path.slice(1)) } as Lam;
}
export function normalize(t: Lam, max = 500): { term: Lam; steps: number; done: boolean } {
  let now = t;
  for (let i = 0; i < max; i++) {
    const [d] = detours(now);
    if (d === undefined) return { term: now, steps: i, done: true };
    now = reduceAt(now, d);
    if (showLam(now).length > 4000) return { term: now, steps: i + 1, done: false };
  }
  return { term: now, steps: max, done: detours(now).length === 0 };
}
export const lamSize = (t: Lam): number => 1 + ('a' in t ? lamSize(t.a) : 0) + ('b' in t ? lamSize(t.b) : 0) + ('c' in t ? lamSize(t.c) : 0);

/** The program inside a proof that uses connectives only and no proof by contradiction. */
export function programOf(p: Proof, hyps: Context = []): Lam {
  const go = (q: Proof): Lam => programOf(q, hyps);
  switch (p.r) {
    case 'hyp': return ref(p.h);
    case 'topI': return { k: 'unit' };
    case 'botE': return { k: 'absurd', a: go(p.p) };
    case 'andI':
    case 'iffI': return { k: 'pair', a: go(p.p), b: go(p.q) };
    case 'andE1':
    case 'iffE1': return { k: 'fst', a: go(p.p) };
    case 'andE2':
    case 'iffE2': return { k: 'snd', a: go(p.p) };
    case 'orI1': return { k: 'inl', a: go(p.p) };
    case 'orI2': return { k: 'inr', a: go(p.p) };
    case 'orE': return { k: 'case', a: go(p.p), x: p.h, b: go(p.q), y: p.k, c: go(p.s) };
    case 'impI':
    case 'notI': return lam(p.h, go(p.p));
    case 'impE':
    case 'notE': return app(go(p.p), go(p.q));
    case 'have': return app(lam(p.h, go(p.q)), go(p.p));
    default: throw new Error('this proof has no program of this kind');
  }
}
/** Rename h1, h2, … to short letters, in the order they are introduced. */
export function prettyNames(t: Lam): Lam {
  const pool = 'xyzuvwabcdefgkmnst'.split('');
  let n = 0;
  const next = () => (n < pool.length ? pool[n++] : `x${n++}`);
  const go = (e: Lam, env: Readonly<Record<string, string>>): Lam => {
    if (e.k === 'var') return ref(env[e.x] ?? e.x);
    if (e.k === 'unit') return e;
    if (e.k === 'lam') {
      const x = next();
      return lam(x, go(e.a, { ...env, [e.x]: x }));
    }
    if (e.k === 'case') {
      const a = go(e.a, env);
      const x = next();
      const b = go(e.b, { ...env, [e.x]: x });
      const y = next();
      return { k: 'case', a, x, b, y, c: go(e.c, { ...env, [e.y]: y }) };
    }
    if (e.k === 'app' || e.k === 'pair') return { ...e, a: go(e.a, env), b: go(e.b, env) };
    return { ...e, a: go(e.a, env) };
  };
  return go(t, {});
}

/* ------------------------------------------------------------ a classical program */

/**
 * The program for “A or not A”. It cannot know which holds, so it answers “not A” and remembers the moment. If its customer
 * ever refutes that by handing it a proof of A, it goes back to that moment and answers “A” with the proof it was handed.
 * Griffin (1990) saw that this jump, call/cc in Scheme, is what proof by contradiction computes.
 */
export interface Deal {
  /** What the program says now. */
  answer: 'no' | 'yes';
  evidence: string | null;
  rewinds: number;
  log: string[];
}
export const openDeal = (): Deal => ({ answer: 'no', evidence: null, rewinds: 0, log: ['The program must answer “A” or “not A”. It has no evidence, so it says “not A” and saves this moment.'] });
export function challenge(d: Deal, evidence: string, good: boolean): Deal {
  if (d.answer === 'yes') return d;
  if (!good) return { ...d, log: [...d.log, `The customer offers ${evidence}. It is not evidence for A, so “not A” still stands.`] };
  return { answer: 'yes', evidence, rewinds: d.rewinds + 1, log: [...d.log, `The customer hands over ${evidence}, which proves A.`, `The program goes back to the saved moment and answers “A”, with ${evidence} as its evidence.`] };
}

/** Statements about numbers, tested on every small case. This can refute a statement. It can never prove one. */
import type { Binder, Expr } from './parser';

export interface World {
  /** Numbers from 0 to this are tried for the outermost variables. */
  bound: number;
  /** Variables inside those go this far, so that nothing depends on the edge: “beyond n there is a p” needs room for p. */
  reach: number;
  predicates: Record<string, (n: number) => boolean>;
}
export class CannotTest extends Error {}
const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
export const PREDICATES: World['predicates'] = { prime: isPrime, even: (n) => n % 2 === 0, odd: (n) => n % 2 === 1, square: (n) => Number.isInteger(Math.sqrt(n)) };
const FUNCTIONS: Record<string, (...xs: number[]) => number> = { 'Nat.succ': (n) => n + 1, succ: (n) => n + 1 };
/** Whole-number arithmetic as proof assistants have it: every sum has an answer, sensible or not. */
export const NAT_OPS: Record<string, (a: number, b: number) => number> = {
  '+': (a, b) => a + b, '*': (a, b) => a * b, '-': (a, b) => Math.max(0, a - b), '/': (a, b) => (b === 0 ? 0 : Math.floor(a / b)), '%': (a, b) => (b === 0 ? a : a % b), '^': (a, b) => a ** b,
};
const RELATIONS: Record<string, (a: number, b: number) => boolean> = {
  '=': (a, b) => a === b, '≠': (a, b) => a !== b, '≤': (a, b) => a <= b, '<': (a, b) => a < b, '≥': (a, b) => a >= b, '>': (a, b) => a > b, '∣': (a, b) => (a === 0 ? b === 0 : b % a === 0),
};
type Env = Record<string, number>;
const spineOf = (e: Expr): [Expr, Expr[]] => {
  const args: Expr[] = [];
  while (e.k === 'app') {
    args.unshift(e.a);
    e = e.f;
  }
  return [e, args];
};
export function value(e: Expr, env: Env): number {
  if (e.k === 'num') return e.n;
  if (e.k === 'op' && NAT_OPS[e.op]) {
    const v = NAT_OPS[e.op](value(e.a, env), value(e.b, env));
    if (!Number.isSafeInteger(v)) throw new CannotTest('a number here grows too large to test');
    return v;
  }
  const [h, args] = spineOf(e);
  if (h.k === 'name') {
    if (!args.length && Object.hasOwn(env, h.name)) return env[h.name];
    if (Object.hasOwn(FUNCTIONS, h.name) && args.length === 1) return FUNCTIONS[h.name](value(args[0], env));
    throw new CannotTest(`“${h.name}” is not a number known here`);
  }
  throw new CannotTest('a number is expected in one of these places');
}
export interface Counter {
  tested: number;
  /** For statements of the form “for all …, if … then …”: how often the “if” part held. */
  applied: number;
}
/** True or false in this world. Stops with CannotTest when it would take too long. */
export function holds(e: Expr, env: Env, w: World, budget = { left: 3_000_000 }, limit = w.bound): boolean {
  if (--budget.left < 0) throw new CannotTest('there are too many cases to test. Lower the limit, or use fewer variables');
  switch (e.k) {
    case 'not': return !holds(e.a, env, w, budget, limit);
    case 'arrow': return !holds(e.a, env, w, budget, limit) || holds(e.b, env, w, budget, limit);
    case 'all': return over(e.bs, env, limit, (v) => holds(e.body, v, w, budget, inner(e.body, 'all', limit, w)));
    case 'ex': return !over(e.bs, env, limit, (v) => !holds(e.body, v, w, budget, inner(e.body, 'ex', limit, w)));
    case 'as': return holds(e.a, env, w, budget, limit);
    case 'op': {
      if (e.op === '∧') return holds(e.a, env, w, budget, limit) && holds(e.b, env, w, budget, limit);
      if (e.op === '∨') return holds(e.a, env, w, budget, limit) || holds(e.b, env, w, budget, limit);
      if (e.op === '↔') return holds(e.a, env, w, budget, limit) === holds(e.b, env, w, budget, limit);
      if (RELATIONS[e.op]) return RELATIONS[e.op](value(e.a, env), value(e.b, env));
      break;
    }
    case 'name':
    case 'app': {
      const [h, args] = spineOf(e);
      if (h.k !== 'name') break;
      if (h.name === 'True' || h.name === 'False') return h.name === 'True';
      if (Object.hasOwn(w.predicates, h.name)) {
        if (args.length !== 1) throw new CannotTest(`“${h.name}” needs one number`);
        return w.predicates[h.name](value(args[0], env));
      }
      throw new CannotTest(`“${h.name}” is not a property known here. Try prime, even, odd or square`);
    }
  }
  throw new CannotTest('a statement is expected here, not a number');
}
/** A run of the same quantifier shares one limit. Anything further in gets the larger one. */
const inner = (body: Expr, kind: 'all' | 'ex', limit: number, w: World): number => (body.k === kind ? limit : w.reach);
function over(bs: readonly Binder[], env: Env, limit: number, test: (env: Env) => boolean): boolean {
  if (!bs.length) return test(env);
  for (const b of bs) if (b.type && !(b.type.k === 'name' && b.type.name === 'Nat')) throw new CannotTest('only variables of type Nat can be tested');
  const [b, ...rest] = bs;
  for (let n = 0; n <= limit; n++) if (!over(rest, { ...env, [b.x]: n }, limit, test)) return false;
  return true;
}
export interface Findings {
  ok: boolean;
  /** The first case that breaks a “for all”. */
  breaks?: Env;
  /** How often the condition held, of all the cases tried. Absent if there is no condition. */
  applied?: number;
  tested: number;
}
/** Test a statement case by case along its outermost “for all”. */
export function test(e: Expr, w: World): Findings {
  const budget = { left: 3_000_000 };
  const bs: Binder[] = [];
  let body = e;
  while (body.k === 'all') {
    bs.push(...body.bs);
    body = body.body;
  }
  if (!bs.length) return { ok: holds(e, {}, w, budget), tested: 1 };
  const out: Findings = { ok: true, tested: 0 };
  if (body.k === 'arrow') out.applied = 0;
  over(bs, {}, w.bound, (env) => {
    out.tested++;
    if (body.k === 'arrow') {
      if (!holds(body.a, env, w, budget, w.reach)) return true;
      out.applied!++;
      if (holds(body.b, env, w, budget, w.reach)) return true;
    } else if (holds(body, env, w, budget, w.reach)) return true;
    out.ok = false;
    out.breaks = env;
    return false;
  });
  return out;
}
/** False readings of a word. A statement that is really about primes should notice at least one of them. */
export const DISGUISES: readonly { id: string; label: string; is: (n: number) => boolean }[] = [
  { id: 'none', label: 'no number', is: () => false },
  { id: 'five', label: 'only the number 5', is: (n) => n === 5 },
  { id: 'odd', label: 'every odd number', is: (n) => n % 2 === 1 },
  { id: 'square', label: 'the square numbers', is: (n) => Number.isInteger(Math.sqrt(n)) },
  { id: 'all', label: 'every number', is: () => true },
];
export interface Audit {
  id: string;
  title: string;
  meant: string;
  versions: { text: string; reading: string }[];
}
export const AUDITS: readonly Audit[] = [
  {
    id: 'infinite', title: 'There are infinitely many primes', meant: 'However far you go, there is a prime further on.',
    versions: [
      { text: '∀ n : Nat, ∃ p : Nat, n < p ∧ prime p', reading: 'Beyond every number there is a prime. This is what was meant.' },
      { text: '∀ n : Nat, ∃ p : Nat, n < p → prime p', reading: 'One symbol differs, and it says almost nothing. Choose p = 0: it is not beyond n, so there is nothing left to show. It holds whatever “prime” means.' },
      { text: '∀ n : Nat, ∃ p : Nat, prime p ∧ (n < p ∨ p ≤ n)', reading: 'It says only that some prime exists. The part in brackets is true of every p.' },
      { text: '∃ p : Nat, ∀ n : Nat, n < p ∧ prime p', reading: 'The order is wrong: this asks for one number larger than every number, itself included. It is false.' },
    ],
  },
  {
    id: 'goldbach', title: 'Goldbach’s conjecture', meant: 'Every even number greater than 2 is the sum of two primes.',
    versions: [
      { text: '∀ n : Nat, 2 < n ∧ even n → ∃ p q : Nat, prime p ∧ prime q ∧ p + q = n', reading: 'This is the conjecture. A proof of it would be news.' },
      { text: '∀ n : Nat, 2 < n ∧ even n → ∃ p q : Nat, prime p ∧ p + q = n', reading: 'Nobody asked q to be prime. Take p = 2 and q = n − 2.' },
      { text: '∀ n : Nat, n < 2 ∧ 2 < n → ∃ p q : Nat, prime p ∧ prime q ∧ p + q = n', reading: 'No number is both below 2 and above 2. The condition never holds, so the statement is true and empty.' },
      { text: '∀ n : Nat, even n → ∃ p q : Nat, prime p ∧ prime q ∧ p + q = n', reading: 'The condition n > 2 was forgotten. It fails at once, at 0. This is the best kind of mistake, because it cannot be proved.' },
    ],
  },
  {
    id: 'root', title: 'The square root of 2 is irrational', meant: 'No fraction p/q has a square equal to 2.',
    versions: [
      { text: '∀ p q : Nat, q ≠ 0 → p * p ≠ 2 * (q * q)', reading: 'This is right, with the division cleared away and q = 0 ruled out.' },
      { text: '∀ p q : Nat, q ≠ 0 → p / q * (p / q) ≠ 2', reading: 'Between whole numbers, 7 / 5 is 1: the remainder is thrown away. This says only that 2 is not a square number.' },
      { text: '∀ p q : Nat, p * p ≠ 2 * (q * q)', reading: 'The condition on q is missing, and 0 · 0 = 2 · (0 · 0).' },
      { text: '∀ p q : Nat, q ≠ 0 ∧ q ∣ p ∧ p * p = 2 * (q * q) → 1 < q', reading: 'True, and empty: nothing meets the three conditions together. It rules out only fractions that are whole numbers.' },
    ],
  },
];
/** Rules of ordinary algebra that fail for whole numbers with rounding and cut-off. */
export const RULES: readonly { text: string; note: string }[] = [
  { text: '∀ a b : Nat, a - b + b = a', note: 'If b is larger than a, the subtraction stops at 0, and adding b back overshoots.' },
  { text: '∀ a b : Nat, b ≠ 0 → a / b * b = a', note: 'The remainder is lost.' },
  { text: '∀ a : Nat, a / 0 = 0', note: 'This is true by decree. The answer 0 has no meaning. It is there so that division always returns something.' },
  { text: '∀ a b c : Nat, a - (b - c) = a - b + c', note: 'Subtraction stops at 0 in two places here.' },
  { text: '∀ a b : Nat, b ≤ a → a - b + b = a', note: 'With the condition written out, the rule is true again.' },
  { text: '∀ a b : Nat, a + b - b = a', note: 'This way round nothing is ever cut off.' },
  { text: '∀ a b c : Nat, a * (b - c) = a * b - a * c', note: 'This one survives. When b is smaller than c, both sides are 0.' },
];
/** What happened in one case: the statement held, its condition was not met, or it failed. */
export type Case = 'holds' | 'idle' | 'fails';
/** The outermost “for all”, one or two variables of it, case by case. Null if there is no such thing to draw. */
export function caseMap(e: Expr, w: World): { names: string[]; at: (x: number, y: number) => Case } | null {
  if (e.k !== 'all') return null;
  const names = e.bs.map((b) => b.x);
  if (names.length > 2 || e.body.k === 'all') return null;
  const { body } = e;
  const budget = { left: 3_000_000 };
  return {
    names,
    at: (x, y) => {
      const env = { [names[0]]: x, ...(names[1] && { [names[1]]: y }) };
      if (body.k === 'arrow' && !holds(body.a, env, w, budget, w.reach)) return 'idle';
      return holds(body.k === 'arrow' ? body.b : body, env, w, budget, w.reach) ? 'holds' : 'fails';
    },
  };
}
/** Both sides of an equation at chosen values, and whether its condition is met. */
export function sides(e: Expr, env: Record<string, number>): { met: boolean; left: number; right: number } | null {
  let body = e;
  while (body.k === 'all') body = body.body;
  const w: World = { bound: 0, reach: 0, predicates: PREDICATES };
  const met = body.k !== 'arrow' || holds(body.a, env, w);
  const claim = body.k === 'arrow' ? body.b : body;
  return claim.k === 'op' && claim.op === '=' ? { met, left: value(claim.a, env), right: value(claim.b, env) } : null;
}

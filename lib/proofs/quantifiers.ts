/**
 * Statements about integers, and quantified statements over a finite domain, for the Statements
 * and Quantifiers lesson.
 *
 * Part 1: “for every integer n, if P(n) then Q(n)”, built from conditions the reader picks, with
 * its converse, inverse, contrapositive and negation generated in words and each one checked on
 * every n in a window. A counterexample in the window settles a “for every” claim as false; no
 * counterexample in the window settles nothing, and the demo says so.
 *
 * Part 2: two-quantifier statements Q₁x Q₂y φ(x, y) with x and y in {0, 1, …, m − 1}, evaluated
 * exactly (the domain is finite, so checking every case is a proof), with the witnesses that make
 * them true or false, and the negation pushed through the quantifiers one step at a time.
 */

export interface Condition {
  id: string;
  /** “n is even”. */
  text: string;
  /** “n is not even”. */
  negated: string;
  test: (n: number) => boolean;
}

const divides = (d: number, n: number) => n % d === 0;

const isPrimeInt = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

export const CONDITIONS: Condition[] = [
  { id: 'even', text: 'n is even', negated: 'n is odd', test: (n) => divides(2, n) },
  { id: 'square-even', text: 'n² is even', negated: 'n² is odd', test: (n) => divides(2, n * n) },
  { id: 'div4', text: '4 divides n', negated: '4 does not divide n', test: (n) => divides(4, n) },
  { id: 'div6', text: '6 divides n', negated: '6 does not divide n', test: (n) => divides(6, n) },
  { id: 'div2and3', text: '2 and 3 both divide n', negated: '2 or 3 does not divide n', test: (n) => divides(2, n) && divides(3, n) },
  { id: 'square-div4', text: '4 divides n²', negated: '4 does not divide n²', test: (n) => divides(4, n * n) },
  { id: 'prime', text: 'n is prime', negated: 'n is not prime', test: isPrimeInt },
  { id: 'odd', text: 'n is odd', negated: 'n is even', test: (n) => !divides(2, n) },
  { id: 'gt2', text: 'n > 2', negated: 'n ≤ 2', test: (n) => n > 2 },
  { id: 'square-gt4', text: 'n² > 4', negated: 'n² ≤ 4', test: (n) => n * n > 4 },
];

export const findCondition = (id: string) => CONDITIONS.find((c) => c.id === id) ?? CONDITIONS[0];

type FormId = 'statement' | 'converse' | 'inverse' | 'contrapositive' | 'negation';

export interface StatementForm {
  id: FormId;
  name: string;
  /** In words, for the reader. */
  text: string;
  /** Symbolic shape, e.g. “¬Q → ¬P”. */
  shape: string;
  /** For the four “for every” forms, the n in the window that break it; for the negation, the n that witness it. */
  cases: number[];
  /** Whether this form is true, as far as the window can tell: false is certain for a ∀ form with a counterexample. */
  verdict: 'false' | 'no counterexample in the window' | 'true (witness found)' | 'no witness in the window';
}

/** The window of integers checked: −r, …, r, in order of size. */
export function checkForms(p: Condition, q: Condition, r: number): StatementForm[] {
  const radius = Math.max(1, Math.min(10_000, Math.floor(Number.isFinite(r) ? r : 1)));
  // Smallest first: 0, 1, −1, 2, −2, …, so the first counterexample listed is the simplest.
  const ns = Array.from({ length: 2 * radius + 1 }, (_, k) => (k % 2 ? (k + 1) / 2 : k === 0 ? 0 : -k / 2));
  const breaks = (hyp: (n: number) => boolean, concl: (n: number) => boolean) => ns.filter((n) => hyp(n) && !concl(n));
  const forall = (cases: number[]): StatementForm['verdict'] => (cases.length ? 'false' : 'no counterexample in the window');
  const P = p.test;
  const Q = q.test;
  const notP = (n: number) => !P(n);
  const notQ = (n: number) => !Q(n);
  const statementCases = breaks(P, Q);
  const converseCases = breaks(Q, P);
  return [
    { id: 'statement', name: 'Statement', shape: 'P → Q', text: `For every integer n, if ${p.text}, then ${q.text}.`, cases: statementCases, verdict: forall(statementCases) },
    { id: 'converse', name: 'Converse', shape: 'Q → P', text: `For every integer n, if ${q.text}, then ${p.text}.`, cases: converseCases, verdict: forall(converseCases) },
    { id: 'inverse', name: 'Inverse', shape: '¬P → ¬Q', text: `For every integer n, if ${p.negated}, then ${q.negated}.`, cases: breaks(notP, notQ), verdict: forall(breaks(notP, notQ)) },
    {
      id: 'contrapositive',
      name: 'Contrapositive',
      shape: '¬Q → ¬P',
      text: `For every integer n, if ${q.negated}, then ${p.negated}.`,
      cases: breaks(notQ, notP),
      verdict: forall(breaks(notQ, notP)),
    },
    {
      id: 'negation',
      name: 'Negation',
      shape: '∃n (P ∧ ¬Q)',
      text: `There is an integer n such that ${p.text} and ${q.negated}.`,
      cases: statementCases,
      verdict: statementCases.length ? 'true (witness found)' : 'no witness in the window',
    },
  ];
}

// ---------------------------------------------------------------------------------------------
// Two quantifiers over a finite domain

export type Quantifier = 'forall' | 'exists';
export type Variable = 'x' | 'y';

export interface Relation {
  id: string;
  /** φ(x, y) in symbols, given m. */
  text: (m: number) => string;
  /** ¬φ(x, y) in symbols, pushed onto the relation itself. */
  negated: (m: number) => string;
  holds: (x: number, y: number, m: number) => boolean;
}

const mod = (a: number, m: number) => ((a % m) + m) % m;

export const RELATIONS: Relation[] = [
  { id: 'sum-zero', text: (m) => `x + y ≡ 0 (mod ${m})`, negated: (m) => `x + y ≢ 0 (mod ${m})`, holds: (x, y, m) => mod(x + y, m) === 0 },
  { id: 'less', text: () => 'x < y', negated: () => 'x ≥ y', holds: (x, y) => x < y },
  { id: 'leq', text: () => 'x ≤ y', negated: () => 'x > y', holds: (x, y) => x <= y },
  { id: 'inverse', text: (m) => `x · y ≡ 1 (mod ${m})`, negated: (m) => `x · y ≢ 1 (mod ${m})`, holds: (x, y, m) => mod(x * y, m) === 1 % m },
  { id: 'square', text: (m) => `y ≡ x² (mod ${m})`, negated: (m) => `y ≢ x² (mod ${m})`, holds: (x, y, m) => mod(x * x - y, m) === 0 },
  { id: 'different', text: () => 'x ≠ y', negated: () => 'x = y', holds: (x, y) => x !== y },
];

export const findRelation = (id: string) => RELATIONS.find((r) => r.id === id) ?? RELATIONS[0];

export interface QuantifiedStatement {
  /** Outer quantifier first. */
  quantifiers: [{ q: Quantifier; v: Variable }, { q: Quantifier; v: Variable }];
  relation: Relation;
  /** Whether the relation is negated (after the ¬ has been pushed all the way in). */
  negatedBody: boolean;
}

const SYM: Record<Quantifier, string> = { forall: '∀', exists: '∃' };
const flip = (q: Quantifier): Quantifier => (q === 'forall' ? 'exists' : 'forall');

function formatPrefix(s: QuantifiedStatement): string {
  return s.quantifiers.map(({ q, v }) => `${SYM[q]}${v}`).join(' ');
}

export function formatStatement(s: QuantifiedStatement, m: number): string {
  return `${formatPrefix(s)} ${s.negatedBody ? s.relation.negated(m) : s.relation.text(m)}`;
}

/** The negation pushed through the quantifiers, one quantifier per step, in symbols. */
export function quantifierNegationSteps(s: QuantifiedStatement, m: number): { text: string; law: string }[] {
  const [a, b] = s.quantifiers;
  const body = s.negatedBody ? s.relation.negated(m) : s.relation.text(m);
  const notBody = s.negatedBody ? s.relation.text(m) : s.relation.negated(m);
  return [
    { text: `¬ ${SYM[a.q]}${a.v} ${SYM[b.q]}${b.v} ${body}`, law: 'the negation of the statement' },
    { text: `${SYM[flip(a.q)]}${a.v} ¬ ${SYM[b.q]}${b.v} ${body}`, law: a.q === 'forall' ? '¬∀ ≡ ∃¬: “not for every” is “for some, not”' : '¬∃ ≡ ∀¬: “there is none” is “for every, not”' },
    { text: `${SYM[flip(a.q)]}${a.v} ${SYM[flip(b.q)]}${b.v} ¬(${body})`, law: b.q === 'forall' ? '¬∀ ≡ ∃¬ again, on the inner quantifier' : '¬∃ ≡ ∀¬ again, on the inner quantifier' },
    { text: `${SYM[flip(a.q)]}${a.v} ${SYM[flip(b.q)]}${b.v} ${notBody}`, law: 'negate the relation itself' },
  ];
}

/** The statement with its negation pushed all the way in. */
export function negateStatement(s: QuantifiedStatement): QuantifiedStatement {
  const [a, b] = s.quantifiers;
  return { quantifiers: [{ q: flip(a.q), v: a.v }, { q: flip(b.q), v: b.v }], relation: s.relation, negatedBody: !s.negatedBody };
}

export interface Evaluation {
  value: boolean;
  /**
   * For each value of the outer variable, the inner verdict and the inner witness: the first
   * value of the inner variable that makes an ∃ true, or the first that makes a ∀ false.
   */
  inner: { outer: number; value: boolean; witness: number | null }[];
  /** The outer value that settles the statement: an ∃ witness or a ∀ counterexample. */
  decisive: number | null;
}

/** Evaluate exactly over {0, …, m − 1}, recording witnesses. */
export function evaluateStatement(s: QuantifiedStatement, m: number): Evaluation {
  const size = Math.max(1, Math.min(30, Math.floor(m)));
  const [outer, inner] = s.quantifiers;
  // The two quantifiers bind different letters, so the outer value is x or y and the inner the other.
  const body = (o: number, i: number) => {
    const h = outer.v === 'x' ? s.relation.holds(o, i, size) : s.relation.holds(i, o, size);
    return s.negatedBody ? !h : h;
  };
  const values = Array.from({ length: size }, (_, k) => k);
  const rows = values.map((o) => {
    if (inner.q === 'exists') {
      const w = values.find((i) => body(o, i));
      return { outer: o, value: w !== undefined, witness: w ?? null };
    }
    const c = values.find((i) => !body(o, i));
    return { outer: o, value: c === undefined, witness: c ?? null };
  });
  if (outer.q === 'exists') {
    const w = rows.find((r) => r.value);
    return { value: !!w, inner: rows, decisive: w ? w.outer : null };
  }
  const c = rows.find((r) => !r.value);
  return { value: !c, inner: rows, decisive: c ? c.outer : null };
}

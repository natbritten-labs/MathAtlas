/**
 * False proofs for the When Proofs Go Wrong lesson, evaluated on the reader's numbers.
 *
 * A derivation is a list of equations. Each equation is evaluated on the reader's parameters, so
 * the first line whose two sides differ is found by arithmetic, not asserted. Each step between
 * lines may also carry a side condition (dividing needs a non-zero divisor, taking square roots
 * needs the two sides to have the same sign, and so on); a step whose condition fails on the
 * reader's numbers is an illegal step, whether or not the line after it happens to be true.
 *
 * Every value here is a small integer or a half or quarter of one, so floating point is exact and
 * sides are compared with ===.
 */

export interface DerivationParams {
  a: number;
  b: number;
}

interface DerivationLine {
  /** The equation as written in the false proof. */
  text: string;
  lhs: (p: DerivationParams) => number;
  rhs: (p: DerivationParams) => number;
  /** How this line follows from the previous one. */
  reason: string;
  /** The side condition the step needs: returns what goes wrong on these numbers, or null. */
  check?: (p: DerivationParams) => string | null;
}

export interface Derivation {
  id: string;
  title: string;
  /** The parameters the reader controls and how they are named on screen. */
  params: { key: keyof DerivationParams; label: string; min: number; max: number }[];
  /** A constraint imposed on the parameters, e.g. b = a, applied before evaluation. */
  normalise?: (p: DerivationParams) => DerivationParams;
  lines: DerivationLine[];
}

const half = (x: number) => x / 2;

export const DERIVATIONS: Derivation[] = [
  {
    id: 'one-equals-two',
    title: '2 = 1',
    params: [{ key: 'a', label: 'a = b =', min: -9, max: 9 }],
    normalise: (p) => ({ a: p.a, b: p.a }),
    lines: [
      { text: 'a = b', lhs: (p) => p.a, rhs: (p) => p.b, reason: 'the assumption' },
      { text: 'a² = ab', lhs: (p) => p.a * p.a, rhs: (p) => p.a * p.b, reason: 'multiply both sides by a' },
      { text: 'a² − b² = ab − b²', lhs: (p) => p.a * p.a - p.b * p.b, rhs: (p) => p.a * p.b - p.b * p.b, reason: 'subtract b² from both sides' },
      { text: '(a + b)(a − b) = b(a − b)', lhs: (p) => (p.a + p.b) * (p.a - p.b), rhs: (p) => p.b * (p.a - p.b), reason: 'factorise both sides' },
      {
        text: 'a + b = b',
        lhs: (p) => p.a + p.b,
        rhs: (p) => p.b,
        reason: 'divide both sides by a − b',
        check: (p) => (p.a - p.b === 0 ? `a − b = ${p.a} − ${p.b} = 0, and dividing by 0 is not allowed` : null),
      },
      { text: '2b = b', lhs: (p) => 2 * p.b, rhs: (p) => p.b, reason: 'replace a by b, since a = b' },
      {
        text: '2 = 1',
        lhs: () => 2,
        rhs: () => 1,
        reason: 'divide both sides by b',
        check: (p) => (p.b === 0 ? 'b = 0, and dividing by 0 is not allowed' : null),
      },
    ],
  },
  {
    id: 'all-numbers-equal',
    title: 'a = b for any a and b',
    params: [
      { key: 'a', label: 'a', min: -9, max: 9 },
      { key: 'b', label: 'b', min: -9, max: 9 },
    ],
    lines: [
      { text: 'a² − (a + b)a = b² − (a + b)b', lhs: (p) => p.a * p.a - (p.a + p.b) * p.a, rhs: (p) => p.b * p.b - (p.a + p.b) * p.b, reason: 'both sides equal −ab' },
      {
        text: 'a² − (a + b)a + ((a + b)/2)² = b² − (a + b)b + ((a + b)/2)²',
        lhs: (p) => p.a * p.a - (p.a + p.b) * p.a + half(p.a + p.b) ** 2,
        rhs: (p) => p.b * p.b - (p.a + p.b) * p.b + half(p.a + p.b) ** 2,
        reason: 'add ((a + b)/2)² to both sides',
      },
      {
        text: '(a − (a + b)/2)² = (b − (a + b)/2)²',
        lhs: (p) => (p.a - half(p.a + p.b)) ** 2,
        rhs: (p) => (p.b - half(p.a + p.b)) ** 2,
        reason: 'complete the square on each side',
      },
      {
        text: 'a − (a + b)/2 = b − (a + b)/2',
        lhs: (p) => p.a - half(p.a + p.b),
        rhs: (p) => p.b - half(p.a + p.b),
        reason: 'take the square root of both sides',
        check: (p) => {
          const u = p.a - half(p.a + p.b);
          const w = p.b - half(p.a + p.b);
          return u === w ? null : `u² = w² gives u = w or u = −w; here u = ${fmt(u)} and w = ${fmt(w)}, so u = −w`;
        },
      },
      { text: 'a = b', lhs: (p) => p.a, rhs: (p) => p.b, reason: 'add (a + b)/2 to both sides' },
    ],
  },
  {
    id: 'number-is-its-negative',
    title: 'a = −a',
    params: [{ key: 'a', label: 'a', min: -9, max: 9 }],
    lines: [
      { text: 'a² = (−a)²', lhs: (p) => p.a * p.a, rhs: (p) => p.a * p.a, reason: 'a square does not see the sign' },
      {
        text: 'a = −a',
        lhs: (p) => p.a,
        rhs: (p) => -p.a,
        reason: 'take the square root of both sides, using √(x²) = x',
        check: (p) => (p.a === 0 ? null : `√(x²) = |x|, not x: with x = ${p.a < 0 ? p.a : -p.a}, √(x²) = ${Math.abs(p.a)}`),
      },
      {
        text: '1 = −1',
        lhs: () => 1,
        rhs: () => -1,
        reason: 'divide both sides by a',
        check: (p) => (p.a === 0 ? 'a = 0, and dividing by 0 is not allowed' : null),
      },
    ],
  },
  {
    id: 'product-of-roots',
    title: '−a = a',
    params: [{ key: 'a', label: 'a', min: 0, max: 9 }],
    lines: [
      { text: '−a = (√−a)²', lhs: (p) => -p.a, rhs: (p) => -p.a, reason: 'squaring a square root gives the number back' },
      { text: '−a = √−a · √−a', lhs: (p) => -p.a, rhs: (p) => -p.a, reason: 'write the square as a product' },
      {
        text: '−a = √((−a)(−a))',
        lhs: (p) => -p.a,
        rhs: (p) => p.a,
        reason: 'use √x · √y = √(xy)',
        check: (p) => (p.a > 0 ? `√x · √y = √(xy) needs x ≥ 0 or y ≥ 0; here x = y = −${p.a}. In fact √−${p.a} · √−${p.a} = (i√${p.a})² = −${p.a}` : null),
      },
      { text: '−a = √(a²)', lhs: (p) => -p.a, rhs: (p) => p.a, reason: '(−a)(−a) = a²' },
      { text: '−a = a', lhs: (p) => -p.a, rhs: (p) => p.a, reason: '√(a²) = a for a ≥ 0' },
    ],
  },
];

/** A number as printed in a derivation: integers plainly, halves and quarters as fractions. */
export function fmt(x: number): string {
  if (Object.is(x, -0)) return '0';
  if (Number.isInteger(x)) return x < 0 ? `−${-x}` : String(x);
  for (const d of [2, 4]) {
    const n = x * d;
    if (Number.isInteger(n)) return `${n < 0 ? '−' : ''}${Math.abs(n)}/${d}`;
  }
  return x.toFixed(3);
}

interface AuditedLine {
  text: string;
  reason: string;
  lhs: number;
  rhs: number;
  /** The two sides are equal on the reader's numbers. */
  holds: boolean;
  /** What is illegal about the step into this line on these numbers, if anything. */
  illegal: string | null;
}

export interface Audit {
  params: DerivationParams;
  lines: AuditedLine[];
  /** Index of the first line whose sides differ, or −1. */
  firstFalse: number;
  /** Index of the first line reached by an illegal step, or −1. */
  firstIllegal: number;
}

/** Evaluate every line of a derivation on the reader's numbers. */
export function auditDerivation(d: Derivation, raw: DerivationParams): Audit {
  const params = d.normalise ? d.normalise(raw) : raw;
  const lines = d.lines.map((l) => {
    const lhs = l.lhs(params);
    const rhs = l.rhs(params);
    return { text: l.text, reason: l.reason, lhs, rhs, holds: lhs === rhs, illegal: l.check?.(params) ?? null };
  });
  return {
    params,
    lines,
    firstFalse: lines.findIndex((l) => !l.holds),
    firstIllegal: lines.findIndex((l) => l.illegal !== null),
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Steps that only go one way: squaring, and dividing by the unknown                           */
/* ------------------------------------------------------------------------------------------ */

interface Candidate {
  /** Exact value as text, e.g. "3", "5/2" or "(7 + √13)/2". */
  exact: string;
  /** Numerical value, for display. */
  value: number;
  /** Does it satisfy the original equation? Decided exactly, not by rounding. */
  solves: boolean;
}

export interface SquaringRun {
  a: number;
  b: number;
  /** Discriminant of x² − (2b + 1)x + (b² − a) = 0, which is 4a + 4b + 1. */
  disc: number;
  /** Roots of the squared equation: the candidates the forward steps produce. */
  candidates: Candidate[];
}

const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);

/** The quadratic obtained by squaring √(x + a) = x − b, written out. */
export function squaredQuadratic(a: number, b: number): string {
  const p = 2 * b + 1;
  const q = b * b - a;
  const linear = p === 0 ? '' : ` ${p < 0 ? '+' : '−'} ${Math.abs(p) === 1 ? '' : Math.abs(p)}x`;
  const constant = q === 0 ? '' : ` ${signed(q)}`;
  return `x²${linear}${constant} = 0`;
}

/**
 * Solve √(x + a) = x − b by squaring. Squaring gives x + a = (x − b)², a quadratic with roots
 * ((2b + 1) ± √D)/2, D = 4a + 4b + 1. Every root satisfies x + a = (x − b)² ≥ 0, so the square
 * root is defined, and the root solves the original equation exactly when x − b ≥ 0. For the
 * larger root that always holds; for the smaller root it holds exactly when D ≤ 1.
 */
export function solveBySquaring(a: number, b: number): SquaringRun {
  const disc = 4 * a + 4 * b + 1;
  const p = 2 * b + 1;
  if (disc < 0) return { a, b, disc, candidates: [] };
  const root = Math.sqrt(disc);
  const perfect = Number.isInteger(root);
  const text = (sign: 1 | -1) => {
    if (perfect) return fmt((p + sign * root) / 2);
    return `(${p} ${sign > 0 ? '+' : '−'} √${disc})/2`;
  };
  const larger: Candidate = { exact: text(1), value: (p + root) / 2, solves: true };
  if (disc === 0) return { a, b, disc, candidates: [larger] };
  const smaller: Candidate = { exact: text(-1), value: (p - root) / 2, solves: disc <= 1 };
  return { a, b, disc, candidates: [smaller, larger] };
}

/**
 * x² = cx solved by dividing both sides by x: the division gives x = c and loses x = 0, which
 * the division silently assumed away. Returns the solutions each method finds.
 */
export function solveByDividing(c: number): { divided: number[]; actual: number[] } {
  return { divided: [c], actual: c === 0 ? [0] : [0, c].sort((x, y) => x - y) };
}

/**
 * Statements for the mathematical-induction lesson: inequalities and parity claims whose truth is
 * computed exactly for each n, together with the condition under which the usual inductive step
 * is a valid argument at k; the preset summation formulas for the induction checker; and the
 * "all horses are the same colour" argument evaluated line by line on a herd.
 */

const ONE = BigInt(1);
const TEN = BigInt(10);

/* ---------- dominoes ---------- */

export type DominoClaimId = 'power-beats-poly' | 'factorial-beats-power' | 'bernoulli' | 'never-even';

export interface DominoParams {
  /** Base b in bⁿ > nᵖ and n! > bⁿ. */
  b: number;
  /** Power p in bⁿ > nᵖ. */
  p: number;
  /** x in Bernoulli's inequality, in tenths: x = tenths / 10. */
  tenths: number;
}

const big = (n: number) => BigInt(n);

function factorial(n: number): bigint {
  let f = ONE;
  for (let i = 2; i <= n; i++) f *= big(i);
  return f;
}

/** Is P(n) true? Exact, in BigInt. */
export function claimHolds(id: DominoClaimId, n: number, { b, p, tenths }: DominoParams): boolean {
  switch (id) {
    case 'power-beats-poly':
      return big(b) ** big(n) > big(n) ** big(p);
    case 'factorial-beats-power':
      return factorial(n) > big(b) ** big(n);
    case 'bernoulli': {
      // (1 + x)ⁿ ≥ 1 + nx with x = t/10; multiply through by 10ⁿ.
      const t = big(tenths);
      const N = big(n);
      const lhs = (TEN + t) ** N;
      const rhs = n === 0 ? ONE : TEN ** N + N * t * TEN ** (N - ONE);
      return lhs >= rhs;
    }
    case 'never-even':
      return (n * n + n + 1) % 2 === 0;
  }
}

/**
 * Does the standard inductive step argue validly from P(k) to P(k + 1)? Each step is a chain of
 * inequalities with one side condition on k, which is what this checks:
 *  - bᵏ⁺¹ = b·bᵏ > b·kᵖ ≥ (k + 1)ᵖ needs b·kᵖ ≥ (k + 1)ᵖ;
 *  - (k + 1)! = (k + 1)·k! > (k + 1)·bᵏ ≥ bᵏ⁺¹ needs k + 1 ≥ b;
 *  - (1 + x)ᵏ⁺¹ ≥ (1 + x)(1 + kx) ≥ 1 + (k + 1)x needs 1 + x ≥ 0 to multiply the inequality;
 *  - (k + 1)² + (k + 1) + 1 = (k² + k + 1) + 2(k + 1), so evenness passes on for every k.
 */
export function stepValid(id: DominoClaimId, k: number, { b, p, tenths }: DominoParams): boolean {
  switch (id) {
    case 'power-beats-poly':
      return big(b) * big(k) ** big(p) >= big(k + 1) ** big(p);
    case 'factorial-beats-power':
      return k + 1 >= b;
    case 'bernoulli':
      return tenths >= -10;
    case 'never-even':
      return true;
  }
}

/** The least k₀ with the step valid for every k ≥ k₀, or null if it is valid for no k. */
export function stepValidFrom(id: DominoClaimId, params: DominoParams): number | null {
  switch (id) {
    case 'power-beats-poly': {
      // b·kᵖ ≥ (k + 1)ᵖ ⇔ (1 + 1/k)ᵖ ≤ b, and the left side decreases in k.
      for (let k = 1; k < 10_000; k++) if (stepValid(id, k, params)) return k;
      return null;
    }
    case 'factorial-beats-power':
      return Math.max(0, params.b - 1);
    case 'bernoulli':
      return params.tenths >= -10 ? 0 : null;
    case 'never-even':
      return 0;
  }
}

export interface DominoRun {
  truth: boolean[];
  step: boolean[];
  /** fallen[n]: n is reached from the base by valid steps (proved). */
  fallen: boolean[];
  /** Where the chain stops (the first n ≥ base not reached), or null if every domino shown fell. */
  stopsAt: number | null;
  /** Proved for every n ≥ base: the base holds and the step is valid at every k ≥ base. */
  provedForAll: boolean;
  /** The step is valid at every k ≥ base, whether or not the base case holds. */
  stepAlwaysValid: boolean;
  /** The first n ≥ base where P(n) is false, among those shown. */
  firstFalse: number | null;
  /**
   * The least base, among those shown and at least the current one, from which the proof works:
   * P is true there and the step is valid from there on. Null if there is none.
   */
  workingBase: number | null;
}

export function runDominoes(id: DominoClaimId, params: DominoParams, base: number, count: number): DominoRun {
  const truth = Array.from({ length: count }, (_, n) => claimHolds(id, n, params));
  const step = Array.from({ length: count }, (_, k) => stepValid(id, k, params));
  const fallen = Array.from({ length: count }, () => false);
  let stopsAt: number | null = null;
  for (let n = base; n < count; n++) {
    const reached = n === base ? truth[base] : fallen[n - 1] && step[n - 1];
    fallen[n] = reached;
    if (!reached) {
      stopsAt = n;
      break;
    }
  }
  const from = stepValidFrom(id, params);
  const stepAlwaysValid = from !== null && base >= from;
  let firstFalse: number | null = null;
  for (let n = base; n < count; n++)
    if (!truth[n]) {
      firstFalse = n;
      break;
    }
  let workingBase: number | null = null;
  if (from !== null)
    for (let n = Math.max(from, base); n < count; n++)
      if (truth[n]) {
        workingBase = n;
        break;
      }
  return { truth, step, fallen, stopsAt, provedForAll: truth[base] && stepAlwaysValid, stepAlwaysValid, firstFalse, workingBase };
}

/* ---------- preset summation formulas ---------- */

export interface SumPreset {
  id: string;
  label: string;
  summand: string;
  closed: string;
  start: number;
  note: string;
}

export const SUM_PRESETS: SumPreset[] = [
  { id: 'naturals', label: '1 + 2 + … + n', summand: 'i', closed: 'n(n+1)/2', start: 1, note: 'Gauss’s sum.' },
  { id: 'odds', label: 'odd numbers', summand: '2i - 1', closed: 'n^2', start: 1, note: 'Maurolico’s 1575 example: the first n odd numbers add up to n².' },
  { id: 'squares', label: 'squares', summand: 'i^2', closed: 'n(n+1)(2n+1)/6', start: 1, note: 'The sum of the first n squares.' },
  { id: 'cubes', label: 'cubes', summand: 'i^3', closed: '(n(n+1)/2)^2', start: 1, note: 'Nicomachus’s identity: the sum of the cubes is the square of the sum.' },
  { id: 'powers', label: 'powers of 2', summand: '2^i', closed: '2^(n+1) - 1', start: 0, note: 'A geometric series, checked exactly with 2ⁿ as a symbol.' },
  { id: 'arith-geo', label: 'i·2ⁱ', summand: 'i*2^i', closed: '(n-1)*2^(n+1) + 2', start: 1, note: 'An exponential and a polynomial together.' },
  {
    id: 'late-fails',
    label: 'right five times, then wrong',
    summand: 'i',
    closed: 'n(n+1)/2 + (n-1)(n-2)(n-3)(n-4)(n-5)',
    start: 1,
    note: 'The extra product is zero for n = 1 to 5, so the table agrees five times before it breaks at n = 6. Checking examples would have passed it; the step does not.',
  },
  { id: 'base-fails', label: 'step works, base fails', summand: 'i', closed: '(n^2 + n + 1)/2', start: 1, note: 'Off by one half for every n: the step goes through, but there is nothing for it to start from.' },
  { id: 'step-fails', label: 'base works, step fails', summand: 'i^3', closed: 'n^2', start: 1, note: 'True at n = 1 and nowhere after.' },
];

/* ---------- all horses are the same colour ---------- */

export interface HorseLine {
  text: string;
  /** The horses (0-based) the line is about, for highlighting. */
  groupA: number[];
  groupB: number[];
  status: 'holds' | 'hypothesis-fails' | 'broken' | 'false';
  detail: string;
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
const sameColour = (colours: number[], group: number[]) => group.every((h) => colours[h] === colours[group[0]]);

/**
 * The inductive step of the false proof, P(k) ⇒ P(k + 1), evaluated on a herd of k + 1 horses
 * with the given colours. Lines 2 and 3 apply the hypothesis P(k) to two groups of k horses; line
 * 4 links the groups through their overlap, horses 2 … k, which is empty when k = 1.
 */
export function horseStep(colours: number[]): HorseLine[] {
  const k = colours.length - 1;
  const first = range(0, k);
  const last = range(1, k + 1);
  const firstSame = sameColour(colours, first);
  const lastSame = sameColour(colours, last);
  const allSame = sameColour(colours, range(0, k + 1));
  const lines: HorseLine[] = [
    {
      text: `Take any ${k + 1} horses, h₁ to h${sub(k + 1)}.`,
      groupA: range(0, k + 1),
      groupB: [],
      status: 'holds',
      detail: 'Nothing to check: this only names the horses.',
    },
    {
      text: `Leave out h${sub(k + 1)}. ${k === 1 ? 'The other one is a group of 1' : `The other ${k} are a group of ${k}`}, so by P(${k}) ${k === 1 ? 'it has one colour' : 'they share a colour'}.`,
      groupA: first,
      groupB: [],
      status: firstSame ? 'holds' : 'hypothesis-fails',
      detail: firstSame
        ? `On your herd, h₁ to h${sub(k)} do share a colour.`
        : `On your herd these ${k} horses do not share a colour, so P(${k}) is false here and the step has nothing to work with. That is no flaw: the step only promises P(${k + 1}) when P(${k}) holds.`,
    },
    {
      text: `Leave out h₁. ${k === 1 ? 'The other one is a group of 1' : `The other ${k} are a group of ${k}`}, so by P(${k}) ${k === 1 ? 'it has one colour' : 'they share a colour'}.`,
      groupA: [],
      groupB: last,
      status: lastSame ? 'holds' : 'hypothesis-fails',
      detail: lastSame
        ? `On your herd, h₂ to h${sub(k + 1)} do share a colour.`
        : `On your herd these ${k} horses do not share a colour, so P(${k}) fails here.`,
    },
    {
      text:
        k >= 2
          ? `The two groups overlap in h₂${k > 2 ? ` to h${sub(k)}` : ''}, so their two colours are the same colour.`
          : 'The two groups overlap, so their two colours are the same colour.',
      groupA: first,
      groupB: last,
      status: k >= 2 ? 'holds' : 'broken',
      detail:
        k >= 2
          ? `The overlap has ${k - 1} horse${k - 1 === 1 ? '' : 's'}, which belong${k - 1 === 1 ? 's' : ''} to both groups, so the groups’ colours must agree.`
          : 'The first group is {h₁} and the second is {h₂}. They share no horse at all, so nothing ties one colour to the other. This is the broken line, and it is broken only at k = 1.',
    },
    {
      text: `So all ${k + 1} horses share a colour: P(${k + 1}).`,
      groupA: range(0, k + 1),
      groupB: [],
      status: allSame ? 'holds' : 'false',
      detail: allSame ? 'True for your herd.' : `False for your herd: it has ${new Set(colours).size} colours.`,
    },
  ];
  return lines;
}

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
function sub(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUBSCRIPTS[Number(d)])
    .join('');
}

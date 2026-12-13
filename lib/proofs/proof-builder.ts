/**
 * A checker for short direct proofs about integers. The reader assembles a proof from offered
 * lines (some sound, some not) and may type algebra lines of their own; every line is checked:
 *
 *  - “Assume …” lines may only assume the hypotheses, never the conclusion.
 *  - Definition lines (“m = 2a + 1 for some integer a”) need the hypothesis they unfold assumed
 *    first, and must use letters not already in use.
 *  - Algebra lines (“= 4ab + 2a + 2b + 1”) must equal the line before. Both are expanded, with
 *    every definition substituted, and compared as polynomials: an exact, symbolic check.
 *  - The conclusion needs the last algebra line written in the form the definition of the
 *    conclusion asks for (2(…) + 1 for odd, 3(…) for a multiple of 3, a(…) for a multiple of a),
 *    and the computer confirms that form by dividing the polynomial out.
 *  - Examples are true but prove nothing; they are flagged, not counted.
 */
import { type Poly, divideOut, equal, formatPoly, parsePoly, substitute, variablesOf } from './algebra';

type LineKind = 'assume' | 'define' | 'algebra' | 'conclude' | 'example';

export interface ProofLine {
  id: string;
  text: string;
  kind: LineKind;
  /** For assume: which hypothesis ids it assumes; 'goal' marks assuming the conclusion. */
  assumes?: string[];
  /** For define: the hypothesis it unfolds and the substitutions it introduces. */
  unfolds?: string;
  defines?: Record<string, string>;
  /** For define: letters it introduces without defining them (n in “let the integers be n, n + 1, n + 2”). */
  introduces?: string[];
  /** For algebra: the expression on the right of “=”. */
  expr?: string;
  /** For algebra: the form the line is written in, if it is a conclusion form. */
  shows?: string;
}

interface Conclusion {
  /** The form the last algebra line must show, matching ProofLine.shows. */
  form: string;
  /** Divide out by this number leaving this remainder, or factor out this letter. */
  divisor?: number;
  remainder?: number;
  factor?: string;
}

export interface BuilderTheorem {
  id: string;
  label: string;
  statement: string;
  hypotheses: { id: string; text: string }[];
  /** Letters the theorem is about, available from the start (e.g. m and n). */
  letters: string[];
  /** The quantity the algebra starts from, e.g. "mn", and how it is written. */
  start: string;
  startLabel: string;
  conclusion: Conclusion;
  /** Offered lines, in the order shown (shuffled relative to a correct proof). */
  pool: ProofLine[];
  /** A correct proof, as line ids. */
  model: string[];
}

export const THEOREMS: BuilderTheorem[] = [
  {
    id: 'odd-product',
    label: 'odd × odd is odd',
    statement: 'If m and n are odd integers, then mn is odd.',
    hypotheses: [
      { id: 'm-odd', text: 'm is odd' },
      { id: 'n-odd', text: 'n is odd' },
    ],
    letters: ['m', 'n'],
    start: 'mn',
    startLabel: 'mn',
    conclusion: { form: 'odd', divisor: 2, remainder: 1 },
    pool: [
      { id: 'ex', kind: 'example', text: 'For example, 3 × 5 = 15, which is odd.' },
      { id: 'expand', kind: 'algebra', text: '= 4ab + 2a + 2b + 1', expr: '4ab + 2a + 2b + 1' },
      { id: 'assume-goal', kind: 'assume', text: 'Assume mn is odd.', assumes: ['goal'] },
      { id: 'sub', kind: 'algebra', text: 'So mn = (2a + 1)(2b + 1).', expr: '(2a + 1)(2b + 1)' },
      { id: 'def-same', kind: 'define', text: 'Then m = 2a + 1 and n = 2a + 1 for some integer a.', unfolds: 'both', defines: { m: '2a + 1', n: '2a + 1' } },
      { id: 'assume', kind: 'assume', text: 'Assume m and n are odd.', assumes: ['m-odd', 'n-odd'] },
      { id: 'wrong', kind: 'algebra', text: '= 4ab + 1', expr: '4ab + 1' },
      { id: 'factor', kind: 'algebra', text: '= 2(2ab + a + b) + 1', expr: '2(2ab + a + b) + 1', shows: 'odd' },
      { id: 'def', kind: 'define', text: 'Then m = 2a + 1 and n = 2b + 1 for some integers a and b.', unfolds: 'both', defines: { m: '2a + 1', n: '2b + 1' } },
      { id: 'conclude', kind: 'conclude', text: 'Since 2ab + a + b is an integer, mn is odd.' },
    ],
    model: ['assume', 'def', 'sub', 'expand', 'factor', 'conclude'],
  },
  {
    id: 'three-consecutive',
    label: 'three consecutive integers',
    statement: 'The sum of any three consecutive integers is divisible by 3.',
    hypotheses: [{ id: 'n-int', text: 'n is an integer' }],
    letters: [],
    start: 'n + (n + 1) + (n + 2)',
    startLabel: 'the sum n + (n + 1) + (n + 2)',
    conclusion: { form: 'multiple of 3', divisor: 3, remainder: 0 },
    pool: [
      { id: 'collect', kind: 'algebra', text: '= 3n + 3', expr: '3n + 3' },
      { id: 'ex', kind: 'example', text: 'For example, 4 + 5 + 6 = 15 = 3 × 5.' },
      { id: 'factor', kind: 'algebra', text: '= 3(n + 1)', expr: '3(n + 1)', shows: 'multiple of 3' },
      { id: 'wrong', kind: 'algebra', text: '= 3n + 2', expr: '3n + 2' },
      { id: 'let', kind: 'define', text: 'Let the three integers be n, n + 1 and n + 2, where n is an integer.', unfolds: 'n-int', defines: {}, introduces: ['n'] },
      { id: 'sum', kind: 'algebra', text: 'Their sum is n + (n + 1) + (n + 2)', expr: 'n + (n + 1) + (n + 2)' },
      { id: 'conclude', kind: 'conclude', text: 'Since n + 1 is an integer, the sum is divisible by 3.' },
    ],
    model: ['let', 'sum', 'collect', 'factor', 'conclude'],
  },
  {
    id: 'divides-transitive',
    label: 'a | b and b | c give a | c',
    statement: 'If a divides b and b divides c, then a divides c.',
    hypotheses: [
      { id: 'a-b', text: 'a divides b' },
      { id: 'b-c', text: 'b divides c' },
    ],
    letters: ['a', 'b', 'c'],
    start: 'c',
    startLabel: 'c',
    conclusion: { form: 'multiple of a', factor: 'a' },
    pool: [
      { id: 'regroup', kind: 'algebra', text: '= a(kl)', expr: 'a(kl)', shows: 'multiple of a' },
      { id: 'assume', kind: 'assume', text: 'Assume a divides b and b divides c.', assumes: ['a-b', 'b-c'] },
      { id: 'def-same', kind: 'define', text: 'Then b = ak and c = bk for some integer k.', unfolds: 'both', defines: { b: 'ak', c: 'bk' } },
      { id: 'c', kind: 'algebra', text: 'So c = bl', expr: 'bl' },
      { id: 'def', kind: 'define', text: 'Then b = ak and c = bl for some integers k and l.', unfolds: 'both', defines: { b: 'ak', c: 'bl' } },
      { id: 'sub', kind: 'algebra', text: '= (ak)l', expr: '(ak)l' },
      { id: 'ex', kind: 'example', text: 'For example, 2 divides 6 and 6 divides 18, and 2 divides 18.' },
      { id: 'conclude', kind: 'conclude', text: 'Since kl is an integer, a divides c.' },
    ],
    model: ['assume', 'def', 'c', 'sub', 'regroup', 'conclude'],
  },
];

export const findTheorem = (id: string) => THEOREMS.find((t) => t.id === id) ?? THEOREMS[0];

type LineStatus = 'ok' | 'warning' | 'error';

interface LineCheck {
  status: LineStatus;
  message: string;
  /** For algebra lines: the expanded polynomial, with every definition substituted. */
  expanded?: string;
}

export interface ProofCheck {
  lines: LineCheck[];
  /** Every line checks and the last line is the conclusion. */
  complete: boolean;
  /** What is still missing, when the proof is not complete. */
  missing: string | null;
}

/** A line typed by the reader: “= expression” or just the expression. */
export function typedLine(text: string, index: number): ProofLine {
  const expr = text.replace(/^\s*=\s*/, '');
  const shows = /^\s*2\s*\(.*\)\s*\+\s*1\s*$/.test(expr)
    ? 'odd'
    : /^\s*3\s*\(.*\)\s*$/.test(expr)
      ? 'multiple of 3'
      : /^\s*a\s*\(.*\)\s*$/.test(expr)
        ? 'multiple of a'
        : undefined;
  return { id: `typed-${index}`, kind: 'algebra', text: `= ${expr.trim()}`, expr, shows };
}

/** Check a proof, line by line. */
export function checkProof(theorem: BuilderTheorem, lines: ProofLine[]): ProofCheck {
  const assumed = new Set<string>();
  const known = new Set<string>(theorem.letters);
  const definitions: Record<string, Poly> = {};
  let unfolded = false;
  let previous: Poly | null = null;
  let previousShows: string | undefined;
  let concluded = false;
  const startParse = parsePoly(theorem.start);
  const start = startParse.ok ? startParse.poly : null;

  // Substitute definitions until nothing changes (definitions may refer to defined letters).
  const normalise = (p: Poly) => {
    let q = p;
    for (let k = 0; k < 6; k++) {
      const next = substitute(q, definitions);
      if (equal(next, q)) break;
      q = next;
    }
    return q;
  };

  const checks: LineCheck[] = lines.map((line): LineCheck => {
    if (concluded) return { status: 'error', message: 'The proof has already reached its conclusion; nothing may follow it.' };
    switch (line.kind) {
      case 'example':
        return { status: 'warning', message: 'True, but an example proves nothing about every case. Leave it out.' };
      case 'assume': {
        if (line.assumes?.includes('goal')) return { status: 'error', message: 'This assumes what is to be proved. A direct proof assumes the hypotheses only.' };
        line.assumes?.forEach((h) => assumed.add(h));
        return { status: 'ok', message: 'Assumes the hypotheses.' };
      }
      case 'define': {
        const needs = line.unfolds === 'both' ? theorem.hypotheses.map((h) => h.id) : line.unfolds ? [line.unfolds] : [];
        const missingHyp = theorem.hypotheses.length > 1 && needs.some((h) => !assumed.has(h));
        if (missingHyp) return { status: 'error', message: 'This unfolds a hypothesis that has not been assumed yet.' };
        const defs = line.defines ?? {};
        const values = Object.values(defs);
        if (values.length > 1 && new Set(values).size < values.length) {
          return {
            status: 'error',
            message: 'Using the same letter for both makes them the same number, so this only covers m = n. Different numbers need different letters.',
          };
        }
        const letters = Object.values(defs).flatMap((v) => {
          const p = parsePoly(v);
          return p.ok ? variablesOf(p.poly) : [];
        });
        const fresh = letters.filter((v) => !Object.keys(defs).includes(v));
        const keys = Object.keys(defs);
        // A letter defined in terms of a letter it introduces twice (c = bk with b = ak) is reused.
        const reused = new Set(fresh.filter((v, i) => fresh.indexOf(v) !== i && !known.has(v)));
        if (reused.size > 0 && keys.length > 1) {
          return {
            status: 'error',
            message: `The letter ${[...reused][0]} stands for two different multipliers here. Nothing says they are equal: use a new letter for each.`,
          };
        }
        for (const [name, value] of Object.entries(defs)) {
          const p = parsePoly(value);
          if (p.ok) definitions[name] = p.poly;
        }
        fresh.forEach((v) => known.add(v));
        if (line.unfolds && line.unfolds !== 'both') assumed.add(line.unfolds);
        if (theorem.hypotheses.length === 1) theorem.hypotheses.forEach((h) => assumed.add(h.id));
        line.introduces?.forEach((v) => known.add(v));
        unfolded = true;
        return { status: 'ok', message: keys.length ? 'Unfolds the definitions: each hypothesis becomes an equation.' : 'Names the objects the proof is about.' };
      }
      case 'algebra': {
        if (!unfolded) return { status: 'error', message: 'Algebra needs something to work on: assume the hypotheses and unfold the definitions first.' };
        const parsed = parsePoly(line.expr ?? '');
        if (!parsed.ok) return { status: 'error', message: parsed.error };
        const unknown = variablesOf(parsed.poly).filter((v) => !known.has(v) && !(v in definitions));
        if (unknown.length) return { status: 'error', message: `The letter ${unknown[0]} has not been introduced.` };
        let target: Poly | null;
        let here: Poly;
        try {
          target = previous ?? (start ? normalise(start) : null);
          here = normalise(parsed.poly);
        } catch (e) {
          // Substituting the definitions can outgrow the polynomial limits, e.g. (mn)²⁰.
          return { status: 'error', message: e instanceof RangeError ? `Too large to expand: ${e.message}` : 'This line could not be expanded.' };
        }
        if (target && !equal(here, target)) {
          return {
            status: 'error',
            message: `This does not equal the line before. Expanded, it is ${formatPoly(here)}, but the line before is ${formatPoly(target)}.`,
            expanded: formatPoly(here),
          };
        }
        previous = here;
        previousShows = line.shows;
        return { status: 'ok', message: `Equal to the line before: both expand to ${formatPoly(here)} (checked symbolically).`, expanded: formatPoly(here) };
      }
      case 'conclude': {
        const c = theorem.conclusion;
        if (!previous) return { status: 'error', message: 'There is no algebra yet to draw the conclusion from.' };
        if (previousShows !== c.form) {
          return { status: 'error', message: `The algebra is true, but the line before does not show the ${c.form} form yet. Rewrite it so the reader can see it.` };
        }
        if (c.divisor !== undefined) {
          const d = divideOut(previous, c.divisor);
          if (!d || Number(d.r) !== c.remainder) return { status: 'error', message: `The polynomial is not of the form ${c.divisor}(…) + ${c.remainder}.` };
        }
        if (c.factor) {
          const every = [...previous.keys()].every((k) => k.split(' ').some((part) => part.split('^')[0] === c.factor));
          if (!every) return { status: 'error', message: `Not every term contains ${c.factor}.` };
        }
        concluded = true;
        return { status: 'ok', message: 'The conclusion, read off from the form of the last line. ∎' };
      }
    }
  });

  const complete = concluded && checks.every((c) => c.status !== 'error');
  let missing: string | null = null;
  if (!complete) {
    if (lines.length === 0) missing = 'Start with the first line: assume the hypotheses.';
    else if (checks.some((c) => c.status === 'error')) missing = 'Fix or remove the lines marked in rose.';
    else if (!unfolded) missing = 'Unfold the definitions next.';
    else if (!previous) missing = 'Now compute: start the algebra from ' + theorem.startLabel + '.';
    else if (!concluded) missing = `Keep rewriting until the last line shows the ${theorem.conclusion.form} form, then conclude.`;
  }
  return { lines: checks, complete, missing };
}

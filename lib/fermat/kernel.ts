/**
 * A proof checker for propositional logic: a few dozen lines that decide, line by line, whether each
 * step follows from the ones before. Everything else on the page can be wrong and it does not matter;
 * only this part has to be right. That is the idea behind Lean's kernel, on a very small scale.
 */
export type Formula = { op: 'atom'; name: string } | { op: 'false' } | { op: 'and' | 'imp'; left: Formula; right: Formula };

const same = (a: Formula, b: Formula): boolean => format(a) === format(b);

export function format(f: Formula, outer = true): string {
  if (f.op === 'atom') return f.name;
  if (f.op === 'false') return 'False';
  const wrap = (g: Formula, bare: boolean) => format(g, bare);
  const text = f.op === 'imp' ? `${wrap(f.left, false)} → ${wrap(f.right, f.right.op === 'imp')}` : `${wrap(f.left, false)} ∧ ${wrap(f.right, false)}`;
  return outer ? text : `(${text})`;
}

/** Parse A -> B, A & B, not A, False, names and brackets. "not A" is short for A -> False. */
export function parseFormula(text: string): Formula {
  const tokens = text.replace(/→/g, '->').replace(/∧/g, '&').replace(/¬/g, ' not ').replace(/⊥/g, 'False').match(/->|&|\(|\)|[A-Za-z][A-Za-z0-9]*|\S/g) ?? [];
  if (tokens.length > 60) throw new Error('that formula is too long');
  let i = 0;
  const imp = (): Formula => {
    const left = and();
    if (tokens[i] !== '->') return left;
    i++;
    return { op: 'imp', left, right: imp() };
  };
  const and = (): Formula => {
    let left = unary();
    while (tokens[i] === '&') {
      i++;
      left = { op: 'and', left, right: unary() };
    }
    return left;
  };
  const unary = (): Formula => {
    const t = tokens[i++];
    if (t === undefined) throw new Error('the formula stops too early');
    if (t === 'not') return { op: 'imp', left: unary(), right: { op: 'false' } };
    if (t === '(') {
      const f = imp();
      if (tokens[i++] !== ')') throw new Error('a bracket is not closed');
      return f;
    }
    if (t === 'False') return { op: 'false' };
    if (/^[A-Za-z]/.test(t)) return { op: 'atom', name: t };
    throw new Error(`“${t}” is not part of a formula`);
  };
  const f = imp();
  if (i < tokens.length) throw new Error(`“${tokens[i]}” is not expected there`);
  return f;
}

interface CheckedLine {
  number: number;
  text: string;
  ok: boolean;
  formula: Formula | null;
  /** Assumption lines this line still rests on. */
  depends: number[];
  message: string;
}

export interface CheckResult {
  lines: CheckedLine[];
  accepted: boolean;
  verdict: string;
  /** The library facts the last line uses, and whether it leans on a "sorry". */
  cited: string[];
  sorry: boolean;
}

interface Entry {
  formula: Formula;
  depends: Set<number>;
  cited: Set<string>;
  sorry: boolean;
}

/** The longest proof the demo reads. A longer one is rejected, never cut short and judged on its first lines. */
export const MAX_PROOF_LINES = 60;

/**
 * Check a proof, one command a line:
 *   assume F · cite name · mp i j · discharge a i · pair i j · left i · right i · absurd i F · sorry F
 * `discharge a i` turns "line i, assuming line a" into an implication that no longer needs line a.
 */
export function checkProof(source: string, goal: Formula, library: ReadonlyMap<string, Formula>): CheckResult {
  const entries = new Map<number, Entry>();
  const lines: CheckedLine[] = [];
  const texts = source.split('\n').map((s) => s.trim()).filter(Boolean);
  if (texts.length > MAX_PROOF_LINES)
    return { lines: [], accepted: false, verdict: `Rejected: this checker reads at most ${MAX_PROOF_LINES} lines, and there are ${texts.length}.`, cited: [], sorry: false };
  texts.forEach((text, index) => {
    const number = index + 1;
    const [command, ...rest] = text.split(/\s+/);
    const argument = rest.join(' ');
    const ref = (s: string | undefined): Entry => {
      const n = Number(s);
      if (!s || !Number.isInteger(n)) throw new Error('a line number is missing');
      const e = entries.get(n);
      if (!e) throw new Error(n >= number ? `line ${n} comes later` : `line ${n} was not accepted`);
      return e;
    };
    const merge = (...es: Entry[]) => ({
      depends: new Set(es.flatMap((e) => [...e.depends])),
      cited: new Set(es.flatMap((e) => [...e.cited])),
      sorry: es.some((e) => e.sorry),
    });
    const step = (): Entry => {
      const blank = { depends: new Set<number>(), cited: new Set<string>(), sorry: false };
      switch (command.toLowerCase()) {
        case 'assume':
          return { ...blank, formula: parseFormula(argument), depends: new Set([number]) };
        case 'sorry':
          return { ...blank, formula: parseFormula(argument), sorry: true };
        case 'cite': {
          const formula = library.get(argument);
          if (!formula) throw new Error(`the library has nothing called “${argument}”`);
          return { ...blank, formula, cited: new Set([argument]) };
        }
        case 'mp': {
          const [i, j] = [ref(rest[0]), ref(rest[1])];
          if (i.formula.op !== 'imp') throw new Error(`line ${rest[0]} is not an implication`);
          if (!same(i.formula.left, j.formula)) throw new Error(`line ${rest[0]} needs ${format(i.formula.left)}, but line ${rest[1]} says ${format(j.formula)}`);
          return { ...merge(i, j), formula: i.formula.right };
        }
        case 'discharge': {
          const [a, i] = [ref(rest[0]), ref(rest[1])];
          const n = Number(rest[0]);
          if (!/^assume\b/i.test(texts[n - 1])) throw new Error(`line ${n} is not an assumption`);
          const m = merge(i);
          m.depends.delete(n);
          return { ...m, formula: { op: 'imp', left: a.formula, right: i.formula } };
        }
        case 'pair': {
          const [i, j] = [ref(rest[0]), ref(rest[1])];
          return { ...merge(i, j), formula: { op: 'and', left: i.formula, right: j.formula } };
        }
        case 'left':
        case 'right': {
          const i = ref(rest[0]);
          if (i.formula.op !== 'and') throw new Error(`line ${rest[0]} is not of the form A ∧ B`);
          return { ...merge(i), formula: command.toLowerCase() === 'left' ? i.formula.left : i.formula.right };
        }
        case 'absurd': {
          const i = ref(rest[0]);
          if (i.formula.op !== 'false') throw new Error(`line ${rest[0]} is not False`);
          return { ...merge(i), formula: parseFormula(rest.slice(1).join(' ')) };
        }
        default:
          throw new Error(`“${command}” is not a command`);
      }
    };
    try {
      const entry = step();
      entries.set(number, entry);
      const depends = [...entry.depends].sort((a, b) => a - b);
      lines.push({ number, text, ok: true, formula: entry.formula, depends, message: depends.length ? `assuming line ${depends.join(', ')}` : '' });
    } catch (error) {
      lines.push({ number, text, ok: false, formula: null, depends: [], message: (error as Error).message });
    }
  });
  const last = entries.get(texts.length);
  const bad = lines.find((l) => !l.ok);
  let verdict = 'Accepted: the last line is the goal, and nothing is left assumed.';
  let accepted = false;
  if (texts.length === 0) verdict = 'Nothing to check yet.';
  else if (bad) verdict = `Rejected at line ${bad.number}: ${bad.message}.`;
  else if (!last || !same(last.formula, goal)) verdict = `Every step is valid, but the last line is not the goal, ${format(goal)}.`;
  else if (last.depends.size) verdict = 'The last line is the goal, but it still rests on an assumption that was never discharged.';
  else if (last.sorry) verdict = 'The last line is the goal, but it rests on a “sorry”: a step that was claimed, not proved.';
  else accepted = true;
  return { lines, accepted, verdict, cited: last ? [...last.cited].sort() : [], sorry: last?.sorry ?? false };
}

const imp = (text: string) => parseFormula(text);

/** The chain of the 1995 proof as a library: each published theorem is cited, not proved, here. */
export const FERMAT_LIBRARY: ReadonlyMap<string, Formula> = new Map([
  ['frey', imp('Solution -> Curve')],
  ['wiles', imp('Curve -> Form')],
  ['ribet', imp('Form -> LevelTwo')],
  ['empty', imp('LevelTwo -> False')],
]);

export interface CheckerExample {
  id: string;
  label: string;
  goal: string;
  proof: string;
}

export const CHECKER_EXAMPLES: readonly CheckerExample[] = [
  { id: 'fermat', label: 'The chain', goal: 'not Solution', proof: 'assume Solution\ncite frey\nmp 2 1\ncite wiles\nmp 4 3\ncite ribet\nmp 6 5\ncite empty\nmp 8 7\ndischarge 1 9' },
  { id: 'gap', label: 'With a gap', goal: 'not Solution', proof: 'assume Solution\ncite frey\nmp 2 1\nsorry Curve -> Form\nmp 4 3\ncite ribet\nmp 6 5\ncite empty\nmp 8 7\ndischarge 1 9' },
  { id: 'skip', label: 'A skipped step', goal: 'not Solution', proof: 'assume Solution\ncite frey\nmp 2 1\ncite ribet\nmp 4 3\ncite empty\nmp 6 5\ndischarge 1 7' },
  { id: 'contra', label: 'Contrapositive', goal: '(A -> B) -> (not B -> not A)', proof: 'assume A -> B\nassume not B\nassume A\nmp 1 3\nmp 2 4\ndischarge 3 5\ndischarge 2 6\ndischarge 1 7' },
  { id: 'blank', label: 'Your own', goal: 'A & B -> B & A', proof: 'assume A & B\nright 1\nleft 1' },
];

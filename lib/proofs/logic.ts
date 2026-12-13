/**
 * Propositional logic for the Statements and Quantifiers lesson: a parser for formulas the reader
 * types, truth tables, equivalence, the shortest formula for a truth table the reader clicks, and
 * negation pushed inward one law at a time.
 *
 * Grammar, loosest binding first:  ↔  then  →  (right-associative)  then  ∨  then  ∧  then  ¬.
 * Each connective has ASCII spellings, so the reader can type without a symbol keyboard:
 *   ¬  ~  !  not        ∧  &  /\  and        ∨  |  \/  or        →  ->  =>  implies        ↔  <->  <=>  iff
 * Variables are single capital letters; ⊤ and ⊥ (or “true”, “false”) are the constants.
 */

export type Formula =
  | { kind: 'var'; name: string }
  | { kind: 'const'; value: boolean }
  | { kind: 'not'; a: Formula }
  | { kind: 'and' | 'or' | 'implies' | 'iff'; a: Formula; b: Formula };

type Binary = 'and' | 'or' | 'implies' | 'iff';

export type ParseResult = { ok: true; formula: Formula } | { ok: false; error: string };

/** Longest formula accepted, and the most distinct variables (2⁵ = 32 rows). */
const MAX_FORMULA_LENGTH = 200;
const MAX_VARIABLES = 5;

type Token = { t: 'var'; name: string } | { t: 'const'; value: boolean } | { t: 'op'; op: Binary | 'not' } | { t: '(' } | { t: ')' };

const WORDS: Record<string, Token> = {
  not: { t: 'op', op: 'not' },
  and: { t: 'op', op: 'and' },
  or: { t: 'op', op: 'or' },
  implies: { t: 'op', op: 'implies' },
  iff: { t: 'op', op: 'iff' },
  true: { t: 'const', value: true },
  false: { t: 'const', value: false },
};

const SYMBOLS: [string, Token][] = [
  ['<->', { t: 'op', op: 'iff' }],
  ['<=>', { t: 'op', op: 'iff' }],
  ['->', { t: 'op', op: 'implies' }],
  ['=>', { t: 'op', op: 'implies' }],
  ['/\\', { t: 'op', op: 'and' }],
  ['\\/', { t: 'op', op: 'or' }],
  ['↔', { t: 'op', op: 'iff' }],
  ['⇔', { t: 'op', op: 'iff' }],
  ['→', { t: 'op', op: 'implies' }],
  ['⇒', { t: 'op', op: 'implies' }],
  ['∧', { t: 'op', op: 'and' }],
  ['&', { t: 'op', op: 'and' }],
  ['∨', { t: 'op', op: 'or' }],
  ['|', { t: 'op', op: 'or' }],
  ['¬', { t: 'op', op: 'not' }],
  ['~', { t: 'op', op: 'not' }],
  ['!', { t: 'op', op: 'not' }],
  ['⊤', { t: 'const', value: true }],
  ['⊥', { t: 'const', value: false }],
  ['(', { t: '(' }],
  [')', { t: ')' }],
];

function tokenize(src: string): Token[] | string {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const sym = SYMBOLS.find(([s]) => src.startsWith(s, i));
    if (sym) {
      out.push(sym[1]);
      i += sym[0].length;
      continue;
    }
    const word = /^[A-Za-z]+/.exec(src.slice(i))?.[0];
    if (word) {
      const lower = word.toLowerCase();
      if (WORDS[lower] && word.length > 1) out.push(WORDS[lower]);
      else if (/^[A-Z]$/.test(word)) out.push({ t: 'var', name: word });
      else return `“${word}” is not a variable: use single capital letters such as P, Q, R`;
      i += word.length;
      continue;
    }
    return `“${c}” is not a connective I know`;
  }
  return out;
}

/** Parse a formula, or say plainly what is wrong with it. */
export function parseFormula(src: string): ParseResult {
  if (src.length > MAX_FORMULA_LENGTH) return { ok: false, error: `Keep formulas under ${MAX_FORMULA_LENGTH} characters` };
  if (!src.trim()) return { ok: false, error: 'Type a formula, for example P → Q' };
  const tokenised = tokenize(src);
  if (typeof tokenised === 'string') return { ok: false, error: tokenised };
  const tokens: Token[] = tokenised;
  let pos = 0;
  let depth = 0;
  const fail = (error: string): never => {
    throw new SyntaxError(error);
  };
  const peek = () => tokens[pos];
  const isOp = (op: Binary | 'not') => {
    const t = peek();
    return t?.t === 'op' && t.op === op;
  };

  function primary(): Formula {
    const t = tokens[pos++];
    if (!t) return fail('The formula ends too early');
    if (t.t === 'var') return { kind: 'var', name: t.name };
    if (t.t === 'const') return { kind: 'const', value: t.value };
    if (t.t === 'op' && t.op === 'not') return { kind: 'not', a: primary() };
    if (t.t === '(') {
      if (++depth > 40) fail('Too many nested brackets');
      const f = iff();
      depth--;
      if (tokens[pos]?.t !== ')') fail('A bracket is not closed');
      pos++;
      return f;
    }
    if (t.t === ')') return fail('A closing bracket has nothing before it');
    return fail('A connective is missing something on its left');
  }
  function and(): Formula {
    let f = primary();
    while (isOp('and')) {
      pos++;
      f = { kind: 'and', a: f, b: primary() };
    }
    return f;
  }
  function or(): Formula {
    let f = and();
    while (isOp('or')) {
      pos++;
      f = { kind: 'or', a: f, b: and() };
    }
    return f;
  }
  function implies(): Formula {
    const f = or();
    if (isOp('implies')) {
      pos++;
      return { kind: 'implies', a: f, b: implies() };
    }
    return f;
  }
  function iff(): Formula {
    let f = implies();
    while (isOp('iff')) {
      pos++;
      f = { kind: 'iff', a: f, b: implies() };
    }
    return f;
  }

  try {
    const formula = iff();
    if (pos < tokens.length) return { ok: false, error: tokens[pos].t === ')' ? 'There is an extra closing bracket' : 'Two pieces are side by side with no connective between them' };
    if (variables(formula).length > MAX_VARIABLES) return { ok: false, error: `Use at most ${MAX_VARIABLES} different letters` };
    return { ok: true, formula };
  } catch (e) {
    return { ok: false, error: e instanceof SyntaxError ? e.message : 'That formula could not be read' };
  }
}

const SYMBOL: Record<Binary, string> = { and: '∧', or: '∨', implies: '→', iff: '↔' };
const PRECEDENCE: Record<Formula['kind'], number> = { iff: 1, implies: 2, or: 3, and: 4, not: 5, var: 6, const: 6 };

/** Write a formula with only the brackets it needs. */
export function formatFormula(f: Formula): string {
  switch (f.kind) {
    case 'var':
      return f.name;
    case 'const':
      return f.value ? '⊤' : '⊥';
    case 'not': {
      const inner = formatFormula(f.a);
      return `¬${PRECEDENCE[f.a.kind] < PRECEDENCE.not ? `(${inner})` : inner}`;
    }
    default: {
      const p = PRECEDENCE[f.kind];
      // → groups to the right; ∧, ∨ and ↔ are associative, so only → needs care on the left.
      const left = formatFormula(f.a);
      const right = formatFormula(f.b);
      const wrapLeft = PRECEDENCE[f.a.kind] < p || (f.kind === 'implies' && f.a.kind === 'implies');
      const wrapRight = PRECEDENCE[f.b.kind] < p;
      return `${wrapLeft ? `(${left})` : left} ${SYMBOL[f.kind]} ${wrapRight ? `(${right})` : right}`;
    }
  }
}

/** The variables of a formula, in alphabetical order. */
export function variables(f: Formula): string[] {
  const seen = new Set<string>();
  const walk = (g: Formula) => {
    if (g.kind === 'var') seen.add(g.name);
    else if (g.kind === 'not') walk(g.a);
    else if (g.kind !== 'const') {
      walk(g.a);
      walk(g.b);
    }
  };
  walk(f);
  return [...seen].sort();
}

export function evaluate(f: Formula, env: Record<string, boolean>): boolean {
  switch (f.kind) {
    case 'var':
      return env[f.name] ?? false;
    case 'const':
      return f.value;
    case 'not':
      return !evaluate(f.a, env);
    case 'and':
      return evaluate(f.a, env) && evaluate(f.b, env);
    case 'or':
      return evaluate(f.a, env) || evaluate(f.b, env);
    case 'implies':
      return !evaluate(f.a, env) || evaluate(f.b, env);
    case 'iff':
      return evaluate(f.a, env) === evaluate(f.b, env);
  }
}

/** The rows of a truth table in textbook order: all true first, all false last. */
export function assignments(vars: string[]): Record<string, boolean>[] {
  const rows = 2 ** vars.length;
  return Array.from({ length: rows }, (_, r) => Object.fromEntries(vars.map((v, i) => [v, ((r >> (vars.length - 1 - i)) & 1) === 0])));
}

/** The subformulas of f, innermost first, without repeats and without bare variables. */
export function subformulas(f: Formula): Formula[] {
  const out: Formula[] = [];
  const seen = new Set<string>();
  const walk = (g: Formula) => {
    if (g.kind === 'not') walk(g.a);
    else if (g.kind !== 'var' && g.kind !== 'const') {
      walk(g.a);
      walk(g.b);
    }
    const key = formatFormula(g);
    if (g.kind !== 'var' && !seen.has(key)) {
      seen.add(key);
      out.push(g);
    }
  };
  walk(f);
  return out;
}

export type Classification = 'tautology' | 'contradiction' | 'contingent';

export function classify(f: Formula, vars = variables(f)): Classification {
  const values = assignments(vars).map((env) => evaluate(f, env));
  if (values.every(Boolean)) return 'tautology';
  if (values.every((v) => !v)) return 'contradiction';
  return 'contingent';
}

/** The rows (as indices into assignments(vars)) where f and g differ. */
export function differingRows(f: Formula, g: Formula): { vars: string[]; rows: number[] } {
  const vars = [...new Set([...variables(f), ...variables(g)])].sort();
  const rows = assignments(vars)
    .map((env, i) => (evaluate(f, env) !== evaluate(g, env) ? i : -1))
    .filter((i) => i >= 0);
  return { vars, rows };
}

/** A truth table as a bit mask: bit r is the value on row r of assignments(vars). */
export function truthMask(f: Formula, vars: string[]): number {
  return assignments(vars).reduce((mask, env, r) => (evaluate(f, env) ? mask | (1 << r) : mask), 0);
}

/** Symbols in a formula: variables, constants and connectives each count one. */
export function formulaSize(f: Formula): number {
  if (f.kind === 'var' || f.kind === 'const') return 1;
  if (f.kind === 'not') return 1 + formulaSize(f.a);
  return 1 + formulaSize(f.a) + formulaSize(f.b);
}

const shortestCache = new Map<number, Map<number, Formula>>();

/**
 * For up to three variables, the shortest formula (fewest symbols, using ¬ ∧ ∨ → ↔ and the
 * variables) for every possible truth table, found by building formulas of each size in turn.
 * Ties are broken by the order of construction, so the answer is the same every time.
 */
function shortestTable(vars: string[]): Map<number, Formula> {
  const n = vars.length;
  const cached = shortestCache.get(n);
  if (cached) return cached;
  const rows = 2 ** n;
  const full = 2 ** rows - 1;
  const best = new Map<number, Formula>();
  const bySize: Map<number, Formula>[] = [new Map()];
  const level1 = new Map<number, Formula>();
  vars.forEach((name) => {
    const f: Formula = { kind: 'var', name };
    const m = truthMask(f, vars);
    if (!best.has(m)) {
      best.set(m, f);
      level1.set(m, f);
    }
  });
  bySize.push(level1);
  const ops: Binary[] = ['and', 'or', 'implies', 'iff'];
  const combine = (op: Binary, a: number, b: number) => {
    switch (op) {
      case 'and':
        return a & b;
      case 'or':
        return a | b;
      case 'implies':
        return (~a | b) & full;
      case 'iff':
        return ~(a ^ b) & full;
    }
  };
  for (let size = 2; best.size < 2 ** rows && size <= 13; size++) {
    const level = new Map<number, Formula>();
    for (const [m, f] of bySize[size - 1]) {
      const nm = ~m & full;
      if (!best.has(nm)) {
        const g: Formula = { kind: 'not', a: f };
        best.set(nm, g);
        level.set(nm, g);
      }
    }
    for (let left = 1; left <= size - 2; left++) {
      const right = size - 1 - left;
      for (const [ma, fa] of bySize[left]) {
        for (const [mb, fb] of bySize[right]) {
          for (const op of ops) {
            const m = combine(op, ma, mb);
            if (best.has(m)) continue;
            const g: Formula = { kind: op, a: fa, b: fb };
            best.set(m, g);
            level.set(m, g);
          }
        }
      }
    }
    bySize.push(level);
  }
  shortestCache.set(n, best);
  return best;
}

/**
 * A formula with the given truth table: the shortest one for up to three variables, otherwise the
 * disjunctive normal form (one ∧-clause per true row). ⊤ and ⊥ for the constant tables.
 */
export function formulaForTable(vars: string[], outputs: boolean[]): Formula {
  const rows = assignments(vars);
  if (outputs.every(Boolean)) return { kind: 'const', value: true };
  if (outputs.every((v) => !v)) return { kind: 'const', value: false };
  if (vars.length >= 1 && vars.length <= 3) {
    const mask = outputs.reduce((m, v, r) => (v ? m | (1 << r) : m), 0);
    const found = shortestTable(vars).get(mask);
    if (found) return found;
  }
  const literal = (name: string, value: boolean): Formula => (value ? { kind: 'var', name } : { kind: 'not', a: { kind: 'var', name } });
  const clauses = rows
    .filter((_, r) => outputs[r])
    .map((env) => vars.map((v) => literal(v, env[v])).reduce((a: Formula, b: Formula): Formula => ({ kind: 'and', a, b })));
  return clauses.reduce((a: Formula, b: Formula): Formula => ({ kind: 'or', a, b }));
}

/** One rewrite when pushing ¬ inward: the formula after the step and the law that justifies it. */
export interface NegationStep {
  formula: Formula;
  law: string;
}

/** Apply one negation law at the outermost place it applies, or return null when none does. */
function pushOnce(f: Formula): NegationStep | null {
  if (f.kind === 'not') {
    const g = f.a;
    switch (g.kind) {
      case 'not':
        return { formula: g.a, law: 'double negation: ¬¬A ≡ A' };
      case 'const':
        return { formula: { kind: 'const', value: !g.value }, law: '¬⊤ ≡ ⊥ and ¬⊥ ≡ ⊤' };
      case 'and':
        return { formula: { kind: 'or', a: { kind: 'not', a: g.a }, b: { kind: 'not', a: g.b } }, law: 'De Morgan: ¬(A ∧ B) ≡ ¬A ∨ ¬B' };
      case 'or':
        return { formula: { kind: 'and', a: { kind: 'not', a: g.a }, b: { kind: 'not', a: g.b } }, law: 'De Morgan: ¬(A ∨ B) ≡ ¬A ∧ ¬B' };
      case 'implies':
        return { formula: { kind: 'and', a: g.a, b: { kind: 'not', a: g.b } }, law: 'a false implication: ¬(A → B) ≡ A ∧ ¬B' };
      case 'iff':
        return { formula: { kind: 'iff', a: g.a, b: { kind: 'not', a: g.b } }, law: '¬(A ↔ B) ≡ A ↔ ¬B' };
      case 'var':
        return null;
    }
  }
  if (f.kind === 'var' || f.kind === 'const') return null;
  const left = pushOnce(f.a);
  if (left) return { formula: { ...f, a: left.formula }, law: left.law };
  const right = pushOnce(f.b);
  if (right) return { formula: { ...f, b: right.formula }, law: right.law };
  return null;
}

/** Push the ¬ of a formula inward until it sits only on letters, recording each law used. */
export function negationSteps(f: Formula, maxSteps = 60): NegationStep[] {
  const steps: NegationStep[] = [{ formula: { kind: 'not', a: f }, law: 'the negation' }];
  for (let k = 0; k < maxSteps; k++) {
    const next = pushOnce(steps[steps.length - 1].formula);
    if (!next) break;
    steps.push(next);
  }
  return steps;
}

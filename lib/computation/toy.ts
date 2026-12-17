/**
 * Toy: a tiny programming language for the halting problem and its relatives. A program reads one
 * value, `input` (a string or a natural number), and may print. It has variables, `while`, `if`,
 * `print` and `halt`, string and number operations, and three ways of running other programs given
 * as text:
 *
 *     run(p, x, b)   1 if program p halts on input x within b steps, otherwise 0
 *     exec(p, x)     run p on x to the end and give back what it printed
 *     check(p, x)    ask the chosen halting checker (see CHECKERS) whether p halts on x: 1 or 0
 *
 * Every run shares one step budget: the steps of a program run inside another are charged to the
 * outer one, so no program, however self-referential, can run for ever. Programs are compiled to
 * a flat list of instructions, so a run can be stepped line by line, and a configuration (the
 * instruction about to run and every variable) can be recorded: a deterministic program that
 * repeats a configuration provably never halts.
 *
 * Syntax, one statement per line or separated by `;`:
 *
 *     n = len(input) * 2          # assignment; # starts a comment
 *     while n > 0 { n = n - 1 }   # loops while the condition is non-zero / non-empty
 *     if n == 0 { print "zero" } else { print n }
 *     halt                        # stop now
 *
 * Operators: + (adds numbers, joins if either side is a string), - (stops at 0), *, /, % (whole
 * numbers), == != < > <= >=. Built-ins: len(s), repr(s) (s as a quoted literal), str(n), has(s, t)
 * (1 if t occurs in s), not(x), nl (a newline), and run, exec, check above.
 */

export type ToyValue = number | string;

export class ToyError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

type Expr =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'var'; name: string }
  | { k: 'bin'; op: string; a: Expr; b: Expr }
  | { k: 'call'; name: string; args: Expr[] };

export type ToyInstr =
  | { op: 'set'; name: string; expr: Expr; line: number }
  | { op: 'print'; expr: Expr; line: number }
  | { op: 'jf'; expr: Expr; to: number; line: number }
  | { op: 'jmp'; to: number; line: number }
  | { op: 'halt'; line: number };

export interface ToyProgram {
  source: string;
  code: ToyInstr[];
}

const MAX_SOURCE = 4000;
const MAX_NUMBER = 1e15;
const MAX_STRING = 20_000;
/** Repeat detection records at most this many configurations, or this many characters of them. */
const MAX_SEEN = 200_000;
const MAX_SEEN_CHARS = 20_000_000;
/** Nested runs deeper than this count as having used up their budget. */
export const MAX_DEPTH = 300;

const BUILTINS: Record<string, number> = { len: 1, repr: 1, str: 1, has: 2, not: 1, run: 3, exec: 2, check: 2 };
const KEYWORDS = new Set(['while', 'if', 'else', 'print', 'halt']);

type Tok = { t: 'num' | 'str' | 'name' | 'op' | 'nl' | 'end'; v: string; line: number };

function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  let line = 1;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') {
      toks.push({ t: 'nl', v: '\n', line });
      line++;
      i++;
    } else if (c === ';') {
      toks.push({ t: 'nl', v: ';', line });
      i++;
    } else if (/\s/.test(c)) i++;
    else if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (/[0-9]/.test(c)) {
      const m = /^[0-9]+/.exec(src.slice(i))!;
      if (m[0].length > 15) throw new ToyError('numbers have at most 15 digits', line);
      toks.push({ t: 'num', v: m[0], line });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      toks.push({ t: 'name', v: m[0], line });
      i += m[0].length;
    } else if (c === '"') {
      let s = '';
      i++;
      for (;;) {
        if (i >= src.length || src[i] === '\n') throw new ToyError('this string is missing its closing "', line);
        const d = src[i];
        if (d === '"') {
          i++;
          break;
        }
        if (d === '\\') {
          const e = src[i + 1];
          if (e === 'n') s += '\n';
          else if (e === '"' || e === '\\') s += e;
          else throw new ToyError('inside a string, \\ must be followed by n, " or \\', line);
          i += 2;
        } else {
          s += d;
          i++;
        }
      }
      toks.push({ t: 'str', v: s, line });
    } else {
      const two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>='].includes(two)) {
        toks.push({ t: 'op', v: two, line });
        i += 2;
      } else if ('+-*/%<>(){},='.includes(c)) {
        toks.push({ t: 'op', v: c, line });
        i++;
      } else throw new ToyError(`unexpected “${c}”`, line);
    }
  }
  toks.push({ t: 'end', v: '', line });
  return toks;
}

/** Compile program text. Throws ToyError with a 1-based line. */
export function parseToy(source: string): ToyProgram {
  if (source.length > MAX_SOURCE) throw new ToyError(`keep programs under ${MAX_SOURCE} characters`, 1);
  const toks = lex(source);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const isOp = (v: string) => peek().t === 'op' && peek().v === v;
  const expectOp = (v: string, what: string) => {
    if (!isOp(v)) throw new ToyError(`expected ${what}`, peek().line);
    p++;
  };
  const skipNl = () => {
    while (peek().t === 'nl') p++;
  };
  const code: ToyInstr[] = [];

  const primary = (): Expr => {
    const t = next();
    if (t.t === 'num') return { k: 'num', v: Number(t.v) };
    if (t.t === 'str') return { k: 'str', v: t.v };
    if (t.t === 'op' && t.v === '(') {
      const e = expr();
      expectOp(')', 'a closing bracket');
      return e;
    }
    if (t.t === 'name') {
      if (KEYWORDS.has(t.v)) throw new ToyError(`“${t.v}” cannot be used inside an expression`, t.line);
      if (isOp('(')) {
        const arity = BUILTINS[t.v];
        if (arity === undefined) throw new ToyError(`there is no function called ${t.v}`, t.line);
        p++;
        const args: Expr[] = [];
        if (!isOp(')')) {
          for (;;) {
            args.push(expr());
            if (isOp(',')) p++;
            else break;
          }
        }
        expectOp(')', 'a closing bracket');
        if (args.length !== arity) throw new ToyError(`${t.v} takes ${arity} argument${arity > 1 ? 's' : ''}`, t.line);
        return { k: 'call', name: t.v, args };
      }
      if (BUILTINS[t.v] !== undefined) throw new ToyError(`${t.v} is a function: write ${t.v}(…)`, t.line);
      return { k: 'var', name: t.v };
    }
    throw new ToyError(t.t === 'nl' || t.t === 'end' ? 'the expression stops too soon' : `unexpected “${t.v}”`, t.line);
  };
  const binary = (ops: string[], sub: () => Expr) => (): Expr => {
    let a = sub();
    while (peek().t === 'op' && ops.includes(peek().v)) {
      const op = next().v;
      a = { k: 'bin', op, a, b: sub() };
    }
    return a;
  };
  const mul = binary(['*', '/', '%'], primary);
  const add = binary(['+', '-'], mul);
  const cmp = binary(['==', '!=', '<', '>', '<=', '>='], add);
  function expr(): Expr {
    return cmp();
  }

  const block = (): void => {
    expectOp('{', '{');
    statements(true);
    expectOp('}', '}');
  };

  const statement = (): void => {
    const t = peek();
    if (t.t !== 'name') throw new ToyError(t.t === 'op' && t.v === '}' ? 'unmatched }' : 'a line starts with a name, print, while, if or halt', t.line);
    if (t.v === 'print') {
      p++;
      code.push({ op: 'print', expr: expr(), line: t.line });
    } else if (t.v === 'halt') {
      p++;
      code.push({ op: 'halt', line: t.line });
    } else if (t.v === 'while') {
      p++;
      const top = code.length;
      const test: ToyInstr = { op: 'jf', expr: expr(), to: -1, line: t.line };
      code.push(test);
      block();
      code.push({ op: 'jmp', to: top, line: t.line });
      test.to = code.length;
    } else if (t.v === 'if') {
      p++;
      const test: ToyInstr = { op: 'jf', expr: expr(), to: -1, line: t.line };
      code.push(test);
      block();
      if (peek().t === 'name' && peek().v === 'else') {
        const elseLine = next().line;
        const jump: ToyInstr = { op: 'jmp', to: -1, line: elseLine };
        code.push(jump);
        test.to = code.length;
        block();
        jump.to = code.length;
      } else test.to = code.length;
    } else if (t.v === 'else') {
      throw new ToyError('else must follow the } of an if on the same line', t.line);
    } else {
      if (KEYWORDS.has(t.v) || BUILTINS[t.v] !== undefined || t.v === 'nl') throw new ToyError(`${t.v} cannot be assigned to`, t.line);
      p++;
      expectOp('=', '= after the variable name');
      code.push({ op: 'set', name: t.v, expr: expr(), line: t.line });
    }
    if (code.length > 2000) throw new ToyError('that program is too long', t.line);
  };

  function statements(inBlock: boolean) {
    skipNl();
    while (peek().t !== 'end' && !(inBlock && isOp('}'))) {
      statement();
      if (peek().t === 'nl') skipNl();
      else if (!(inBlock && isOp('}')) && peek().t !== 'end') throw new ToyError('put each statement on its own line (or separate them with ;)', peek().line);
    }
  }

  statements(false);
  if (peek().t !== 'end') throw new ToyError('unmatched }', peek().line);
  return { source, code };
}

/** The literal that reads back as s: quotes, with \ " and newlines escaped. */
export function repr(v: ToyValue): string {
  if (typeof v === 'number') return String(v);
  return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
}

const show = (v: ToyValue) => (typeof v === 'number' ? String(v) : v);
const truthy = (v: ToyValue) => (typeof v === 'number' ? v !== 0 : v !== '');

// ---------------------------------------------------------------------------------------------
// Halting checkers: computable guesses, each wrong somewhere.

export type CheckerId = 'run' | 'repeat' | 'syntax' | 'yes' | 'no';

export interface Checker {
  id: CheckerId;
  label: string;
  /** How it decides, in a sentence. */
  rule: string;
}

export const CHECKERS: readonly Checker[] = [
  { id: 'run', label: 'Run it for a while', rule: 'Run the program for up to the step limit. If it stopped, say “halts”; if not, say “loops”.' },
  { id: 'repeat', label: 'Look for a repeat', rule: 'Run it up to the step limit, recording every configuration. A repeated configuration means “loops”; otherwise say “halts”.' },
  { id: 'syntax', label: 'Read the code', rule: 'Say “loops” if the text contains the word while, and “halts” if it does not: without loops, every program stops.' },
  { id: 'yes', label: 'Always “halts”', rule: 'Say “halts” whatever the program.' },
  { id: 'no', label: 'Always “loops”', rule: 'Say “loops” whatever the program.' },
];

export interface ToyOptions {
  checker?: CheckerId;
  /** Steps a run-based checker may spend. */
  checkLimit?: number;
}

/** The shared step budget of a run and everything it runs. */
interface Meter {
  left: number;
}

class OutOfBudget extends Error {}

export type ToyStatus = 'running' | 'halted' | 'budget' | 'error' | 'loops';

/** A program running on an input. Step it, or run it in chunks. */
export class ToyRun {
  pc = 0;
  vars = new Map<string, ToyValue>();
  output = '';
  /** Instructions this program has executed. */
  steps = 0;
  status: ToyStatus = 'running';
  error: string | null = null;
  /** Line of the most recent `check` call and what it answered, for display. */
  lastCheck: { line: number; answer: 0 | 1 } | null = null;
  private seen: Set<string> | null;
  private seenChars = 0;
  private readonly startBudget: number;

  constructor(
    readonly program: ToyProgram,
    input: ToyValue,
    private readonly meter: Meter,
    private readonly opts: ToyOptions = {},
    private readonly depth = 0,
    detectRepeats = false,
  ) {
    this.vars.set('input', input);
    this.seen = detectRepeats ? new Set() : null;
    this.startBudget = meter.left;
    if (program.code.length === 0) this.status = 'halted';
  }

  /** Steps used by this run including everything it ran inside it. */
  get work(): number {
    return this.startBudget - this.meter.left;
  }

  /** The source line about to run (1-based), or null when finished. */
  get line(): number | null {
    return this.status === 'running' ? (this.program.code[this.pc]?.line ?? null) : null;
  }

  /** The instruction pointer and every variable: equal keys mean the program is in a loop. */
  configKey(): string {
    const parts = [...this.vars.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${typeof v === 'number' ? v : repr(v)}`);
    return `${this.pc}|${parts.join('|')}`;
  }

  /** Execute one instruction. Returns false if the run had already finished. */
  step(): boolean {
    if (this.status !== 'running') return false;
    if (this.seen) {
      const key = this.configKey();
      if (this.seen.has(key)) {
        this.status = 'loops';
        return false;
      }
      this.seen.add(key);
      this.seenChars += key.length;
      // Stop recording past a size cap. Keys hold every variable, so a program with a long string
      // would otherwise keep hundreds of megabytes of them (and pay for each key on every step).
      if (this.seen.size >= MAX_SEEN || this.seenChars > MAX_SEEN_CHARS) this.seen = null;
    }
    if (this.meter.left <= 0) {
      this.status = 'budget';
      return false;
    }
    this.meter.left--;
    const ins = this.program.code[this.pc];
    try {
      this.exec(ins);
    } catch (e) {
      if (e instanceof OutOfBudget) {
        this.meter.left = 0;
        this.status = 'budget';
        return true;
      }
      this.status = 'error';
      this.error = e instanceof Error ? e.message : String(e);
      return true;
    }
    this.steps++;
    if (this.status === 'running' && this.pc >= this.program.code.length) this.status = 'halted';
    return true;
  }

  /** Run up to n more instructions. */
  run(n: number): this {
    for (let k = 0; k < n && this.step(); k++);
    return this;
  }

  private exec(ins: ToyInstr) {
    switch (ins.op) {
      case 'set':
        this.vars.set(ins.name, this.eval(ins.expr, ins.line));
        this.pc++;
        return;
      case 'print': {
        const s = show(this.eval(ins.expr, ins.line));
        if (this.output.length + s.length > MAX_STRING) throw new Error('printed too much');
        this.output += `${s}\n`;
        this.pc++;
        return;
      }
      case 'jf':
        this.pc = truthy(this.eval(ins.expr, ins.line)) ? this.pc + 1 : ins.to;
        return;
      case 'jmp':
        this.pc = ins.to;
        return;
      case 'halt':
        this.pc = this.program.code.length;
        this.status = 'halted';
    }
  }

  private eval(e: Expr, line: number): ToyValue {
    switch (e.k) {
      case 'num':
      case 'str':
        return e.v;
      case 'var':
        return e.name === 'nl' ? '\n' : (this.vars.get(e.name) ?? 0);
      case 'bin':
        return binop(e.op, this.eval(e.a, line), this.eval(e.b, line));
      case 'call':
        return this.call(e.name, e.args.map((a) => this.eval(a, line)), line);
    }
  }

  private call(name: string, args: ToyValue[], line: number): ToyValue {
    const [a, b, c] = args;
    switch (name) {
      case 'len':
        return show(a).length;
      case 'repr':
        return limit(repr(a));
      case 'str':
        return show(a);
      case 'has':
        return show(a).includes(show(b)) ? 1 : 0;
      case 'not':
        return truthy(a) ? 0 : 1;
      case 'run': {
        if (typeof c !== 'number') throw new Error('the step limit of run must be a number');
        return this.nested(show(a), b, c).status === 'halted' ? 1 : 0;
      }
      case 'exec':
        return this.nested(show(a), b, Infinity, true).output.replace(/\n$/, '');
      case 'check': {
        const answer = check(show(a), b, this.opts, this.meter, this.depth + 1);
        this.lastCheck = { line, answer };
        return answer;
      }
    }
    throw new Error(`unknown function ${name}`);
  }

  /**
   * Run program text inside this run, charging its steps to this run's meter. A program that
   * does not compile halts at once with no output. If the inner run uses up all of this run's
   * budget, this run stops too; if it only uses up its own limit, it simply did not halt.
   */
  private nested(text: string, input: ToyValue, limit: number, mustFinish = false): ToyRun {
    return nestedRun(text, input, limit, this.meter, this.opts, this.depth + 1, mustFinish);
  }
}

function nestedRun(text: string, input: ToyValue, limit: number, meter: Meter, opts: ToyOptions, depth: number, mustFinish = false, detectRepeats = false): ToyRun {
  let program: ToyProgram;
  try {
    program = parseToy(text);
  } catch {
    program = { source: text, code: [] };
  }
  const cap = Math.max(0, Math.min(limit, meter.left));
  const child: Meter = { left: cap };
  const run = new ToyRun(program, input, child, opts, depth, detectRepeats);
  if (depth > MAX_DEPTH) {
    child.left = 0;
    run.status = 'budget';
  } else {
    while (run.step());
  }
  meter.left -= cap - child.left;
  if (run.status === 'budget' && (meter.left <= 0 || mustFinish)) throw new OutOfBudget();
  return run;
}

function limit(s: string): string {
  if (s.length > MAX_STRING) throw new Error('a string grew too long');
  return s;
}

function num(v: ToyValue, op: string): number {
  if (typeof v !== 'number') throw new Error(`${op} needs numbers, not text`);
  return v;
}

function binop(op: string, a: ToyValue, b: ToyValue): ToyValue {
  switch (op) {
    case '+':
      if (typeof a === 'string' || typeof b === 'string') return limit(show(a) + show(b));
      return big(a + b);
    case '-':
      return Math.max(0, num(a, '-') - num(b, '-'));
    case '*':
      return big(num(a, '*') * num(b, '*'));
    case '/': {
      const d = num(b, '/');
      if (d === 0) throw new Error('division by zero');
      return Math.floor(num(a, '/') / d);
    }
    case '%': {
      const d = num(b, '%');
      if (d === 0) throw new Error('division by zero');
      return num(a, '%') % d;
    }
    case '==':
      return a === b ? 1 : 0;
    case '!=':
      return a === b ? 0 : 1;
  }
  const x = typeof a === 'number' && typeof b === 'number' ? [a, b] : [show(a), show(b)];
  const r = op === '<' ? x[0] < x[1] : op === '>' ? x[0] > x[1] : op === '<=' ? x[0] <= x[1] : x[0] >= x[1];
  return r ? 1 : 0;
}

function big(n: number): number {
  if (n > MAX_NUMBER) throw new Error('a number grew past 10¹⁵');
  return n;
}

/** What the chosen checker says about program text p on input x: 1 “halts” or 0 “loops”. */
function check(p: string, x: ToyValue, opts: ToyOptions, meter: Meter, depth: number): 0 | 1 {
  const id = opts.checker ?? 'run';
  const lim = opts.checkLimit ?? 1000;
  if (id === 'yes') return 1;
  if (id === 'no') return 0;
  if (id === 'syntax') return /\bwhile\b/.test(p) ? 0 : 1;
  const r = nestedRun(p, x, lim, meter, opts, depth, false, id === 'repeat');
  if (id === 'run') return r.status === 'halted' || r.status === 'error' ? 1 : 0;
  return r.status === 'loops' ? 0 : 1;
}

export interface ToyResult {
  status: Exclude<ToyStatus, 'running'>;
  steps: number;
  /** Steps including those of programs run inside it. */
  work: number;
  output: string;
  error: string | null;
}

/**
 * Run a program to the end, a step budget, or (with detectRepeats) a repeated configuration,
 * which proves it never halts.
 */
export function runToy(program: ToyProgram | string, input: ToyValue = '', budget = 100_000, opts: ToyOptions = {}, detectRepeats = false): ToyResult {
  const prog = typeof program === 'string' ? parseToy(program) : program;
  const run = new ToyRun(prog, input, { left: budget }, opts, 0, detectRepeats);
  while (run.step());
  return { status: run.status as ToyResult['status'], steps: run.steps, work: run.work, output: run.output, error: run.error };
}

/** Start a run for stepping. */
export function startToy(program: ToyProgram, input: ToyValue, budget: number, opts: ToyOptions = {}, detectRepeats = false): ToyRun {
  return new ToyRun(program, input, { left: budget }, opts, 0, detectRepeats);
}

/** Can the checker answer without running anything? */
export const checkerRuns = (id: CheckerId) => id === 'run' || id === 'repeat';

/** The checker's verdict on p and x, computed on its own budget. */
export function checkerVerdict(p: string, x: ToyValue, opts: ToyOptions): 0 | 1 {
  const meter = { left: (opts.checkLimit ?? 1000) + 1 };
  try {
    return check(p, x, opts, meter, 1);
  } catch {
    // The checker's own simulation used up everything: it did not see a halt.
    return opts.checker === 'repeat' ? 1 : 0;
  }
}

// ---------------------------------------------------------------------------------------------
// Programs that appear in the lessons.

/** D: ask the checker about the input run on itself, then do the opposite. */
export const DIAGONAL = `# D: ask the checker whether the input, run on itself, halts
if check(input, input) {
  while 1 { }   # it says halts, so loop for ever
}
# it says loops, so stop here`;

/** A quine: its output is its own text, character for character. */
export const QUINE = `s = "print \\"s = \\" + repr(s)\\nprint s"
print "s = " + repr(s)
print s`;

/**
 * Kleene's recursion theorem, constructively: a program whose variable `me` holds its own text,
 * followed by the given body. With t = (line two + body), the program is "t = " + repr(t) + newline
 * + t, and line two rebuilds exactly that.
 */
export function selfReferential(body: string): string {
  const t = `me = "t = " + repr(t) + nl + t\n${body}`;
  return `t = ${repr(t)}\n${t}`;
}

/** Does the output reproduce the source (ignoring one trailing newline)? */
export const reproduces = (source: string, output: string) => output.replace(/\n$/, '') === source.replace(/\n$/, '');

/** Programs for the diagonal table. Each reads its input as text. */
export const TABLE_PROGRAMS: readonly { name: string; label: string; source: string }[] = [
  { name: 'P1', label: 'halts at once', source: 'print len(input)' },
  { name: 'P2', label: 'loops for ever', source: 'while 1 { }' },
  { name: 'P3', label: 'counts down from 20 × length', source: 'n = len(input) * 20\nwhile n > 0 { n = n - 1 }' },
  { name: 'P4', label: 'loops if the length is even', source: 'n = len(input)\nwhile n % 2 == 0 { }' },
  { name: 'P5', label: 'counts up for ever', source: 'n = 0\nwhile 1 { n = n + 1 }' },
];

export type Truth = 'halts' | 'loops' | 'unknown';

/**
 * What a program really does on an input, as far as a long run can tell: halts, loops (a repeated
 * configuration proves it), or unknown (still running at the budget, with no repeat).
 */
export function truthOf(p: string, x: ToyValue, opts: ToyOptions, budget = 20_000): Truth {
  const r = runToy(p, x, budget, opts, true);
  return r.status === 'halted' || r.status === 'error' ? 'halts' : r.status === 'loops' ? 'loops' : 'unknown';
}

// ---------------------------------------------------------------------------------------------
// Reductions from the halting problem

/** The input as a literal: digits stay a number, anything else is text. */
export const inputValue = (x: string): ToyValue => (/^\d{1,15}$/.test(x.trim()) ? Number(x.trim()) : x);

const callP = (p: string, x: ToyValue) => `junk = exec(${repr(p)}, ${repr(x)})`;

/** Q prints 1 if and only if P halts on x. */
export const printsOneProgram = (p: string, x: ToyValue) => `# run P on x, throwing its output away\n${callP(p, x)}\nprint 1`;

/** Q halts on the blank (empty) input if and only if P halts on x; Q ignores its own input. */
export const blankInputProgram = (p: string, x: ToyValue) => `# ignore my input; run P on x\n${callP(p, x)}`;

/** The program Q2 = `print input`: Q1 (below) agrees with it on every input iff P halts on x. */
export const ECHO = 'print input';

/** Q1 prints its input after running P on x: it equals ECHO everywhere iff P halts on x. */
export const echoAfterProgram = (p: string, x: ToyValue) => `# run P on x, then print my input\n${callP(p, x)}\nprint input`;

/** Rice's construction: run P on x, then behave exactly like W. */
export const riceProgram = (p: string, x: ToyValue, w: string) => `# run P on x, then behave like W\n${callP(p, x)}\n${w}`;

/** Programs P for the reductions, each with a sensible input. */
export const REDUCTION_PROGRAMS: readonly { id: string; label: string; source: string; input: string }[] = [
  { id: 'double', label: 'Doubles x', source: 'print input * 2', input: '21' },
  { id: 'collatz', label: 'Collatz from x', source: 'n = input\nwhile n != 1 {\n  if n % 2 == 0 { n = n / 2 } else { n = 3 * n + 1 }\n}\nprint "reached 1"', input: '27' },
  { id: 'even', label: 'Loops if x is even', source: 'while input % 2 == 0 { }\nprint "odd"', input: '4' },
  { id: 'climb', label: 'Climbs for ever', source: 'n = input\nwhile 1 { n = n + 1 }', input: '0' },
];

/** Semantic properties for Rice's theorem, each with a program W that has it. */
export const RICE_PROPERTIES: readonly { id: string; label: string; witness: string; holds: (outputs: (string | null)[]) => boolean }[] = [
  { id: 'double', label: 'computes doubling', witness: 'print input * 2', holds: (o) => o.every((s, y) => s === `${2 * y}`) },
  { id: 'five', label: 'says yes to 5', witness: 'if input == 5 { print "yes" }', holds: (o) => o[5] === 'yes' },
  { id: 'some', label: 'prints on some input', witness: 'print "hello"', holds: (o) => o.some((s) => s !== null && s !== '') },
];

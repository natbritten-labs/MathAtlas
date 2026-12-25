/** Read a whole file: parse it, elaborate each declaration, and hand each one to the kernel. */
import { ElabError, Elaborator, assumptions, elaborate } from './elaborate';
import { Kernel, KernelError, type RuleName, type Rules, type Step } from './kernel';
import { ARITHMETIC, BASICS } from './library';
import { type Command, type Span, SyntaxProblem, parseExpr, parseFile } from './parser';
import { HIDDEN } from './print';
import { type Decl, type Term, PROP, bvar, metered, pi } from './term';

type Stage = 'parser' | 'elaborator' | 'kernel' | 'limit';
export interface Line {
  name: string;
  command: Command;
  decl?: Decl;
  ok: boolean;
  /** Which part of the assistant refused it, and why. */
  stage?: Stage;
  message?: string;
  rule?: RuleName | 'limit';
  span?: Span;
  /** What it rests on that was assumed. */
  assumes: string[];
}
export interface FileReport {
  lines: Line[];
  /** Set when the text could not even be read. */
  syntax?: { message: string; span: Span };
  kernel: Kernel;
  steps: Record<string, number>;
}

function register(kernel: Kernel, name: string): void {
  let t = kernel.env.get(name)?.type;
  let n = 0;
  while (t?.k === 'pi' && t.implicit) {
    n++;
    t = t.b;
  }
  HIDDEN.set(name, n);
}

/** How many nodes may be looked at for a whole file. What comes after that is not checked, and says so. */
const NODES = 40_000_000;
export const checkFile = (src: string, base: Kernel, rules: Partial<Rules> = {}, watch?: (s: Step) => void): FileReport => metered(NODES, () => readFile(src, base, rules, watch));
function readFile(src: string, base: Kernel, rules: Partial<Rules>, watch?: (s: Step) => void): FileReport {
  const steps: Record<string, number> = {};
  const kernel = base.fork(rules, (s) => {
    steps[s.rule] = (steps[s.rule] ?? 0) + 1;
    watch?.(s);
  });
  const report: FileReport = { lines: [], kernel, steps };
  let commands: Command[];
  try {
    commands = parseFile(src);
  } catch (e) {
    if (!(e instanceof SyntaxProblem)) throw e;
    return { ...report, syntax: { message: e.message, span: e } };
  }
  for (const command of commands) {
    const line: Line = { name: command.name, command, ok: false, assumes: [] };
    report.lines.push(line);
    try {
      const quiet = kernel.watch;
      kernel.watch = undefined;
      try {
        line.decl = elaborate(command, kernel);
      } finally {
        kernel.watch = quiet;
      }
      kernel.add(line.decl);
      line.ok = true;
      line.assumes = assumptions(kernel, command.name);
      register(kernel, command.name);
      if (line.decl.k === 'inductive') line.decl.ctors.forEach((c) => register(kernel, c.name));
    } catch (e) {
      line.message = messageOf(e);
      if (e instanceof KernelError) {
        line.stage = e.rule === 'limit' ? 'limit' : 'kernel';
        line.rule = e.rule;
        line.span = command;
      } else {
        line.stage = 'elaborator';
        line.span = e instanceof ElabError ? e.span ?? command : command;
      }
    }
  }
  return report;
}
/** The words of a refusal. Anything that is not one of our own errors is a bug, or a proof too deep for the page. */
export function messageOf(e: unknown): string {
  if (e instanceof KernelError || e instanceof ElabError || e instanceof SyntaxProblem) return e.message;
  if (e instanceof RangeError) return 'this is nested too deeply to be read here';
  throw e;
}

function load(...sources: string[]): Kernel {
  let kernel = new Kernel();
  // Like Lean's sorryAx: it proves anything, and everything that uses it is marked.
  kernel.add({ k: 'axiom', name: 'sorry', type: pi('p', PROP, bvar(0)) });
  for (const src of sources) {
    const r = checkFile(src, kernel);
    const bad = r.lines.find((l) => !l.ok);
    if (r.syntax || bad) throw new Error(`library: ${r.syntax?.message ?? `${bad!.name}: ${bad!.message}`}`);
    kernel = r.kernel.fork();
    kernel.watch = undefined;
  }
  return kernel;
}
let basics: Kernel | null = null;
let arithmetic: Kernel | null = null;
/** Connectives, numbers, equality and a few facts about them. */
export const basicKernel = (): Kernel => (basics ??= load(BASICS));
/** The same, with the laws of addition and multiplication. */
export const arithmeticKernel = (): Kernel => (arithmetic ??= load(BASICS, ARITHMETIC));

/** Read an expression on its own. Throws one of the three kinds of error. */
export const readTerm = (src: string, kernel: Kernel, want?: Term): { term: Term; type: Term } => metered(NODES, () => readOne(src, kernel, want));
function readOne(src: string, kernel: Kernel, want?: Term): { term: Term; type: Term } {
  const k = kernel.fork();
  const el = new Elaborator(k);
  const e = parseExpr(src);
  const [t, type] = want ? [el.check([], e, want), want] : el.infer([], e);
  const out = { term: el.finish(t, e), type: el.finish(type, e) };
  // The elaborator may be wrong, so the kernel has the last word here too.
  k.begin();
  k.infer(out.term);
  return out;
}
/** Read a statement: something that lives in Prop. */
export function readStatement(src: string, kernel: Kernel): Term {
  const { term, type } = readTerm(src, kernel);
  if (type.k !== 'sort' || type.u !== 0) throw new ElabError('that is not a statement, so it cannot be proved', { from: 0, to: src.length });
  return term;
}

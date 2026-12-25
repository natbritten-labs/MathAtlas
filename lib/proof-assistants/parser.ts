/** Text to syntax. The language looks a little like Lean's, but it is our own and much smaller. */
export interface Span {
  from: number;
  to: number;
}
export type Expr = Span &
  (
    | { k: 'name'; name: string; explicit?: boolean; level?: number }
    | { k: 'num'; n: number }
    | { k: 'app'; f: Expr; a: Expr }
    | { k: 'fun' | 'all'; bs: Binder[]; body: Expr }
    | { k: 'arrow'; a: Expr; b: Expr }
    | { k: 'ex'; bs: Binder[]; body: Expr }
    | { k: 'op'; op: string; a: Expr; b: Expr }
    | { k: 'not'; a: Expr }
    | { k: 'sort'; u: number }
    | { k: 'hole' | 'sorry' }
    | { k: 'as'; a: Expr; type: Expr }
    | { k: 'match'; on: Expr; cases: Case[] }
    | { k: 'by'; moves: Move[] }
  );
export interface Binder {
  x: string;
  type: Expr | null;
  implicit: boolean;
}
export interface Case extends Span {
  ctor: string;
  xs: string[];
  body: Expr;
}
export type MoveName = 'intro' | 'exact' | 'apply' | 'cases' | 'induction' | 'rw' | 'rfl' | 'constructor' | 'left' | 'right' | 'exists' | 'assumption' | 'have' | 'sorry' | 'compute';
export interface Move extends Span {
  m: MoveName;
  e?: Expr;
  type?: Expr;
  xs?: string[];
  back?: boolean;
}
export type Command = Span &
  (
    | { k: 'def' | 'theorem'; name: string; bs: Binder[]; type: Expr | null; value: Expr }
    | { k: 'axiom'; name: string; bs: Binder[]; type: Expr }
    | { k: 'inductive'; name: string; bs: Binder[]; type: Expr; ctors: { name: string; type: Expr }[] }
  );

export class SyntaxProblem extends Error {
  constructor(message: string, readonly from: number, readonly to: number) {
    super(message);
  }
}
interface Token extends Span {
  t: 'name' | 'num' | 'sign' | 'end';
  s: string;
  /** First on its line. */
  nl: boolean;
}
export const MAX_SOURCE = 12_000;
const COMMANDS = new Set(['def', 'theorem', 'axiom', 'inductive']);
const WORDS = new Set([...COMMANDS, 'fun', 'match', 'with', 'by', 'Prop', 'Type', 'sorry']);
const MOVES = new Set<string>(['intro', 'exact', 'apply', 'cases', 'induction', 'rw', 'rfl', 'constructor', 'left', 'right', 'exists', 'assumption', 'have', 'sorry', 'compute']);
const SAME: Record<string, string> = { '->': '→', '\\/': '∨', '/\\': '∧', '<->': '↔', '<=': '≤', '!=': '≠', '>=': '≥', λ: 'fun', '\\': 'fun', '↦': '=>', '×': '*', '·': '*', '<-': '←', forall: '∀', ℕ: 'Nat' };
const LEVELS: Record<string, [number, 'left' | 'right' | 'none']> = { '↔': [20, 'none'], '→': [25, 'right'], '∨': [30, 'right'], '∧': [35, 'right'], '=': [50, 'none'], '≠': [50, 'none'], '≤': [50, 'none'], '<': [50, 'none'], '≥': [50, 'none'], '>': [50, 'none'], '∣': [50, 'none'], '-': [65, 'left'], '/': [70, 'left'], '%': [70, 'left'], '^': [75, 'right'], '+': [65, 'left'], '*': [70, 'left'] };

function read(src: string): Token[] {
  if (src.length > MAX_SOURCE) throw new SyntaxProblem(`this reads at most ${MAX_SOURCE.toLocaleString('en-US')} characters`, 0, 0);
  const out: Token[] = [];
  const re = /(\s+|--[^\n]*)|(\d+)|([A-Za-z_ℕα-κμ-ω][\w′'₀-₉]*(?:\.[A-Za-z_][\w′']*)*(?:\.\{\d\})?)|(<->|->|<-|=>|:=|\\\/|\/\\|<=|!=|>=|[λ\\→↔∧∨¬∀∃↦←(){}:,|=≠≤<≥>∣+*×·/%^;@[\]-])/uy;
  let nl = true;
  while (re.lastIndex < src.length) {
    const from = re.lastIndex;
    const m = re.exec(src);
    if (!m) throw new SyntaxProblem(`“${[...src.slice(from)][0]}” is not a symbol this reads`, from, from + 1);
    if (m[1]) nl ||= m[1].includes('\n');
    else {
      const s = m[0];
      out.push({ t: m[2] ? 'num' : m[3] && !['λ', 'forall'].includes(s) ? 'name' : 'sign', s: Object.hasOwn(SAME, s) ? SAME[s] : s, from, to: re.lastIndex, nl });
      nl = false;
    }
  }
  out.push({ t: 'end', s: 'the end', from: src.length, to: src.length, nl: true });
  return out;
}

class Parser {
  private i = 0;
  /** Inside `by`, a new line ends the move. */
  private lines = 0;
  private deep = 0;
  constructor(private readonly ts: Token[]) {}
  get now(): Token {
    return this.ts[this.i];
  }
  private is(s: string) {
    return this.now.s === s && this.now.t !== 'end';
  }
  private take(s: string): boolean {
    if (!this.is(s)) return false;
    this.i++;
    return true;
  }
  fail(message: string, at = this.now): never {
    throw new SyntaxProblem(message, at.from, Math.max(at.to, at.from + 1));
  }
  private want(s: string, why = '') {
    if (!this.take(s)) this.fail(`“${s}” is expected here${why}, not “${this.now.s}”`);
  }
  private get last(): number {
    return this.ts[Math.max(0, this.i - 1)].to;
  }
  name(what = 'a name'): string {
    const t = this.now;
    if (t.t !== 'name' || WORDS.has(t.s)) this.fail(`${what} is expected here, not “${t.s}”`);
    this.i++;
    return t.s;
  }
  get atEnd() {
    return this.now.t === 'end';
  }

  binders(need: boolean): Binder[] {
    const out: Binder[] = [];
    for (;;) {
      const implicit = this.is('{');
      if (implicit || this.is('(')) {
        this.i++;
        const xs = [this.name()];
        while (this.now.t === 'name' && !this.is(':')) xs.push(this.name());
        this.want(':', ' after the name');
        this.lines++;
        const hold = this.lines;
        this.lines = 0;
        const type = this.expr();
        this.lines = hold - 1;
        this.want(implicit ? '}' : ')');
        out.push(...xs.map((x) => ({ x, type, implicit })));
      } else if (need && this.now.t === 'name' && !WORDS.has(this.now.s)) out.push({ x: this.name(), type: null, implicit: false });
      else break;
    }
    return out;
  }
  /** Binders after ∀, ∃ or fun, where `x : A` may go without brackets. */
  private quantified(): Binder[] {
    const bs = this.binders(true);
    if (!bs.length) this.fail(`a name is expected here, not “${this.now.s}”`);
    if (this.is(':') && bs.every((b) => !b.type)) {
      this.i++;
      const type = this.expr();
      return bs.map((b) => ({ ...b, type }));
    }
    return bs;
  }
  expr(level = 0): Expr {
    if (++this.deep > 200) this.fail('this is nested too deeply');
    let a = this.prefix();
    for (;;) {
      const t = this.now;
      const op = t.t === 'sign' ? LEVELS[t.s] : undefined;
      if (!op || op[0] < level || (this.lines && t.nl)) break;
      this.i++;
      const b = this.expr(op[1] === 'right' ? op[0] : op[0] + 1);
      const at = { from: a.from, to: b.to };
      a = t.s === '→' ? { k: 'arrow', a, b, ...at } : { k: 'op', op: t.s, a, b, ...at };
    }
    this.deep--;
    return a;
  }
  private prefix(): Expr {
    const { from } = this.now;
    if (this.take('¬')) {
      const a = this.expr(80);
      return { k: 'not', a, from, to: a.to };
    }
    if (this.take('∀') || this.take('∃')) {
      const k = this.ts[this.i - 1].s === '∀' ? 'all' : 'ex';
      const bs = this.quantified();
      this.want(',', ' after the variable');
      const body = this.expr();
      return { k, bs, body, from, to: body.to };
    }
    if (this.take('fun')) {
      const bs = this.quantified();
      this.want('=>', ' before the result');
      const body = this.expr();
      return { k: 'fun', bs, body, from, to: body.to };
    }
    let f = this.atom();
    while (this.starts()) {
      const a = this.is('fun') || this.is('by') ? this.prefix() : this.atom();
      f = { k: 'app', f, a, from: f.from, to: a.to };
    }
    return f;
  }
  private starts(): boolean {
    const t = this.now;
    if (this.lines && t.nl) return false;
    if (t.t === 'num') return true;
    if (t.t === 'name') return !COMMANDS.has(t.s) && t.s !== 'with' && t.s !== 'match';
    return t.t === 'sign' && ['(', '@', 'fun'].includes(t.s);
  }
  private atom(): Expr {
    const t = this.now;
    const at = { from: t.from, to: t.to };
    if (t.t === 'num') {
      this.i++;
      if (t.s.length > 4 || Number(t.s) > 500) this.fail('numbers up to 500 can be written here', t);
      return { k: 'num', n: Number(t.s), ...at };
    }
    if (this.take('(')) {
      const hold = this.lines;
      this.lines = 0;
      const e = this.expr();
      let out = e;
      if (this.take(':')) {
        const type = this.expr();
        out = { k: 'as', a: e, type, from: t.from, to: this.now.to };
      }
      this.want(')', ' to close the bracket');
      this.lines = hold;
      return out;
    }
    if (this.take('@')) {
      const s = this.now;
      return { k: 'name', ...this.split(this.name()), explicit: true, from: t.from, to: s.to };
    }
    if (this.take('Prop')) return { k: 'sort', u: 0, ...at };
    if (this.take('Type')) {
      const n = this.now;
      if (n.t === 'num' && !(this.lines && n.nl)) {
        this.i++;
        if (Number(n.s) > 9) this.fail('universes up to Type 9 can be written here', n);
        return { k: 'sort', u: Number(n.s) + 1, from: t.from, to: n.to };
      }
      return { k: 'sort', u: 1, ...at };
    }
    if (this.take('sorry')) return { k: 'sorry', ...at };
    if (this.take('_')) return { k: 'hole', ...at };
    if (this.take('match')) return this.match(t.from);
    if (this.take('by')) return this.by(t.from);
    if (t.t === 'name' && !WORDS.has(t.s)) {
      this.i++;
      return { k: 'name', ...this.split(t.s), ...at };
    }
    return this.fail(t.t === 'end' ? 'the text stops too early: an expression is missing' : `an expression is expected here, not “${t.s}”`);
  }
  private split(s: string): { name: string; level?: number } {
    const m = /^(.*)\.\{(\d)\}$/.exec(s);
    return m ? { name: m[1], level: Number(m[2]) } : { name: s };
  }
  private match(from: number): Expr {
    const hold = this.lines;
    this.lines = 0;
    const on = this.expr();
    this.want('with', ' after what is matched');
    const cases: Case[] = [];
    while (this.is('|')) {
      const start = this.now.from;
      this.i++;
      const ctor = this.name('the name of a case');
      const xs: string[] = [];
      while (!this.is('=>')) xs.push(this.take('_') ? '_' : this.name());
      this.i++;
      const body = this.expr();
      cases.push({ ctor, xs, body, from: start, to: body.to });
    }
    this.lines = hold;
    return { k: 'match', on, cases, from, to: this.last };
  }
  private by(from: number): Expr {
    const hold = this.lines;
    this.lines = 1;
    const moves: Move[] = [];
    while (this.now.t === 'name' && MOVES.has(this.now.s)) {
      moves.push(this.move());
      this.take(';');
    }
    this.lines = hold;
    if (!moves.length) this.fail(`a move is expected here, not “${this.now.s}”`);
    return { k: 'by', moves, from, to: this.last };
  }
  move(): Move {
    const t = this.now;
    if (!MOVES.has(t.s)) this.fail(`“${t.s}” is not a move. The moves are ${[...MOVES].filter((m) => m !== 'sorry').join(', ')}`);
    this.lines = 1;
    this.i++;
    const m = t.s as MoveName;
    const names = () => {
      const xs: string[] = [];
      while (!(this.now.nl) && (this.now.t === 'name' && !WORDS.has(this.now.s))) xs.push(this.name());
      return xs;
    };
    const done = (rest: Partial<Move> = {}): Move => ({ m, ...rest, from: t.from, to: this.last });
    switch (m) {
      case 'intro': return done({ xs: names() });
      case 'exact':
      case 'apply':
      case 'exists': return done({ e: this.expr() });
      case 'cases':
      case 'induction': {
        const e = this.expr();
        return done({ e, xs: this.take('with') ? names() : [] });
      }
      case 'rw': {
        this.want('[', ' after rw');
        const back = this.take('←');
        const hold = this.lines;
        this.lines = 0;
        const e = this.expr();
        this.lines = hold;
        this.want(']');
        return done({ e, back });
      }
      case 'have': {
        const x = this.name();
        this.want(':');
        return done({ xs: [x], type: this.expr() });
      }
      default: return done();
    }
  }
  command(): Command {
    const t = this.now;
    if (!COMMANDS.has(t.s)) this.fail(`a line starts with def, theorem, axiom or inductive, not “${t.s}”`);
    this.i++;
    const name = this.name(`the name of the ${t.s}`);
    const bs = this.binders(false);
    if (t.s === 'axiom') {
      this.want(':', ' before the statement');
      const type = this.expr();
      return { k: 'axiom', name, bs, type, from: t.from, to: type.to };
    }
    if (t.s === 'inductive') {
      const type: Expr = this.take(':') ? this.expr() : { k: 'sort', u: 1, from: t.from, to: t.to };
      this.take('with');
      const ctors: { name: string; type: Expr }[] = [];
      while (this.take('|')) {
        const c = this.name('the name of a constructor');
        this.want(':', ' after the constructor');
        ctors.push({ name: `${name}.${c}`, type: this.expr() });
      }
      return { k: 'inductive', name, bs, type, ctors, from: t.from, to: this.last };
    }
    const type = this.take(':') ? this.expr() : null;
    if (t.s === 'theorem' && !type) this.fail('a theorem needs its statement after “:”');
    this.want(':=', type ? ' before the proof' : ' before the value');
    const value = this.expr();
    return { k: t.s as 'def' | 'theorem', name, bs, type, value, from: t.from, to: value.to };
  }
  done() {
    if (!this.atEnd) this.fail(`“${this.now.s}” is not expected here`);
  }
}

export function parseFile(src: string): Command[] {
  const p = new Parser(read(src));
  const out: Command[] = [];
  while (!p.atEnd) out.push(p.command());
  return out;
}
export function parseExpr(src: string): Expr {
  const p = new Parser(read(src));
  const e = p.expr();
  p.done();
  return e;
}
export function parseMove(src: string): Move {
  const p = new Parser(read(src));
  const m = p.move();
  p.done();
  return m;
}

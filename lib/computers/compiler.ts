/**
 * A tiny compiler from a toy language to the RV32I subset, small enough to read in one sitting.
 *
 *   program   := statement*
 *   statement := name "=" expr ";" | "print" "(" expr ")" ";"
 *              | "if" "(" expr ")" block ("else" (block | if-statement))?
 *              | "while" "(" expr ")" block | block
 *   block     := "{" statement* "}"
 *   expr      := bitor (("<" | ">" | "<=" | ">=" | "==" | "!=") bitor)?
 *   bitor     := bitxor ("|" bitxor)*       bitxor := bitand ("^" bitand)*
 *   bitand    := shift ("&" shift)*         shift  := sum (("<<" | ">>") sum)*
 *   sum       := product (("+" | "-") product)*
 *   product   := unary ("*" unary)*
 *   unary     := "-" unary | "(" expr ")" | number | name
 *
 * Values are 32-bit integers. The code generator is deliberately naive: every variable lives in
 * its own saved register (s1 to s11), and expressions are evaluated into temporaries t0 to t6 as
 * a stack. RV32I has no multiply instruction, so "*" calls a shift-and-add routine. With
 * `optimise`, constants are folded and small constants use immediate instructions.
 */

export type Node =
  | { id: number; type: 'num'; value: number }
  | { id: number; type: 'var'; name: string }
  | { id: number; type: 'neg'; arg: Node }
  | { id: number; type: 'bin'; op: BinOp; left: Node; right: Node }
  | { id: number; type: 'assign'; name: string; value: Node; line: number }
  | { id: number; type: 'print'; value: Node; line: number }
  | { id: number; type: 'if'; cond: Node; then: Node[]; otherwise: Node[] | null; line: number }
  | { id: number; type: 'while'; cond: Node; body: Node[]; line: number }
  | { id: number; type: 'block'; body: Node[]; line: number };

export type BinOp = '+' | '-' | '*' | '&' | '|' | '^' | '<<' | '>>' | '<' | '>' | '<=' | '>=' | '==' | '!=';

const COMPARE = new Set<BinOp>(['<', '>', '<=', '>=', '==', '!=']);

export interface CompileError {
  line: number;
  column: number;
  message: string;
}

interface Token {
  kind: 'num' | 'name' | 'kw' | 'op' | 'eof';
  text: string;
  line: number;
  column: number;
}

const KEYWORDS = new Set(['if', 'else', 'while', 'print']);
const OPS = ['<<', '>>', '<=', '>=', '==', '!=', '+', '-', '*', '&', '|', '^', '<', '>', '=', '(', ')', '{', '}', ';'];
const MAX_SOURCE = 6000;
const MAX_DEPTH = 60;

class Fail extends Error {
  constructor(
    readonly line: number,
    readonly column: number,
    message: string,
  ) {
    super(message);
  }
}

export function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let line = 1;
  let col = 1;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') {
      line++;
      col = 1;
      i++;
      continue;
    }
    if (/\s/.test(c)) {
      i++;
      col++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    const num = /^\d+/.exec(src.slice(i, i + 20));
    if (num) {
      out.push({ kind: 'num', text: num[0], line, column: col });
      i += num[0].length;
      col += num[0].length;
      continue;
    }
    const name = /^[A-Za-z_]\w*/.exec(src.slice(i, i + 40));
    if (name) {
      out.push({ kind: KEYWORDS.has(name[0]) ? 'kw' : 'name', text: name[0], line, column: col });
      i += name[0].length;
      col += name[0].length;
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) {
      out.push({ kind: 'op', text: op, line, column: col });
      i += op.length;
      col += op.length;
      continue;
    }
    throw new Fail(line, col, `unexpected character “${c}”`);
  }
  out.push({ kind: 'eof', text: 'end of program', line, column: col });
  return out;
}

class Parser {
  private pos = 0;
  private nextId = 0;
  private depth = 0;
  constructor(private readonly toks: Token[]) {}
  private peek() {
    return this.toks[this.pos];
  }
  private take() {
    return this.toks[this.pos++];
  }
  private is(text: string) {
    const t = this.peek();
    return (t.kind === 'op' || t.kind === 'kw') && t.text === text;
  }
  private expect(text: string) {
    const t = this.peek();
    if (!this.is(text)) throw new Fail(t.line, t.column, `expected “${text}” but found “${t.text}”`);
    return this.take();
  }
  private id() {
    return this.nextId++;
  }
  private enter() {
    if (++this.depth > MAX_DEPTH) {
      const t = this.peek();
      throw new Fail(t.line, t.column, 'the program is nested too deeply');
    }
  }
  program(): Node[] {
    const body: Node[] = [];
    while (this.peek().kind !== 'eof') body.push(this.statement());
    return body;
  }
  private block(): Node[] {
    this.expect('{');
    const body: Node[] = [];
    while (!this.is('}')) {
      if (this.peek().kind === 'eof') {
        const t = this.peek();
        throw new Fail(t.line, t.column, 'a “{” is never closed');
      }
      body.push(this.statement());
    }
    this.expect('}');
    return body;
  }
  private statement(): Node {
    this.enter();
    try {
      const t = this.peek();
      if (this.is('{')) return { id: this.id(), type: 'block', body: this.block(), line: t.line };
      if (this.is('print')) {
        this.take();
        this.expect('(');
        const value = this.expr();
        this.expect(')');
        this.expect(';');
        return { id: this.id(), type: 'print', value, line: t.line };
      }
      if (this.is('if')) {
        this.take();
        this.expect('(');
        const cond = this.expr();
        this.expect(')');
        const then = this.block();
        let otherwise: Node[] | null = null;
        if (this.is('else')) {
          this.take();
          otherwise = this.is('if') ? [this.statement()] : this.block();
        }
        return { id: this.id(), type: 'if', cond, then, otherwise, line: t.line };
      }
      if (this.is('while')) {
        this.take();
        this.expect('(');
        const cond = this.expr();
        this.expect(')');
        return { id: this.id(), type: 'while', cond, body: this.block(), line: t.line };
      }
      if (t.kind === 'name') {
        this.take();
        this.expect('=');
        const value = this.expr();
        this.expect(';');
        return { id: this.id(), type: 'assign', name: t.text, value, line: t.line };
      }
      throw new Fail(t.line, t.column, `a statement cannot start with “${t.text}”`);
    } finally {
      this.depth--;
    }
  }
  expr(): Node {
    this.enter();
    try {
      const left = this.binary(0);
      const t = this.peek();
      if (t.kind === 'op' && COMPARE.has(t.text as BinOp)) {
        this.take();
        const right = this.binary(0);
        return { id: this.id(), type: 'bin', op: t.text as BinOp, left, right };
      }
      return left;
    } finally {
      this.depth--;
    }
  }
  private static LEVELS: BinOp[][] = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*']];
  private binary(level: number): Node {
    if (level >= Parser.LEVELS.length) return this.unary();
    let left = this.binary(level + 1);
    for (;;) {
      const t = this.peek();
      if (t.kind !== 'op' || !Parser.LEVELS[level].includes(t.text as BinOp)) return left;
      this.take();
      const right = this.binary(level + 1);
      left = { id: this.id(), type: 'bin', op: t.text as BinOp, left, right };
    }
  }
  private unary(): Node {
    this.enter();
    try {
      const t = this.peek();
      if (this.is('-')) {
        this.take();
        return { id: this.id(), type: 'neg', arg: this.unary() };
      }
      if (this.is('(')) {
        this.take();
        const e = this.expr();
        this.expect(')');
        return e;
      }
      if (t.kind === 'num') {
        this.take();
        const v = Number(t.text);
        if (v > 2147483647) throw new Fail(t.line, t.column, `${t.text} does not fit in 32 bits`);
        return { id: this.id(), type: 'num', value: v };
      }
      if (t.kind === 'name') {
        this.take();
        return { id: this.id(), type: 'var', name: t.text };
      }
      throw new Fail(t.line, t.column, `expected a number, a variable or “(” but found “${t.text}”`);
    } finally {
      this.depth--;
    }
  }
}

export interface AsmLine {
  text: string;
  /** The statement this line came from (its node id), if any. */
  stmt: number | null;
  /** The source line of that statement. */
  line: number | null;
}

export interface Compiled {
  ast: Node[] | null;
  asm: AsmLine[];
  /** Variable → register. */
  registers: Map<string, string>;
  errors: CompileError[];
}

const VAR_REGS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11'];
const TEMPS = ['t0', 't1', 't2', 't3', 't4', 't5', 't6'];

const fold = (op: BinOp, a: number, b: number): number => {
  switch (op) {
    case '+':
      return (a + b) | 0;
    case '-':
      return (a - b) | 0;
    case '*':
      return Math.imul(a, b);
    case '&':
      return a & b;
    case '|':
      return a | b;
    case '^':
      return a ^ b;
    case '<<':
      return a << (b & 31);
    case '>>':
      return a >> (b & 31);
    case '<':
      return a < b ? 1 : 0;
    case '>':
      return a > b ? 1 : 0;
    case '<=':
      return a <= b ? 1 : 0;
    case '>=':
      return a >= b ? 1 : 0;
    case '==':
      return a === b ? 1 : 0;
    case '!=':
      return a !== b ? 1 : 0;
  }
};

/** Evaluate the program directly (the reference the compiled code must agree with). */
export function interpret(ast: Node[], maxSteps = 100_000): { vars: Map<string, number>; output: string; steps: number; finished: boolean } {
  const vars = new Map<string, number>();
  let output = '';
  let steps = 0;
  const ev = (n: Node): number => {
    switch (n.type) {
      case 'num':
        return n.value | 0;
      case 'var':
        return vars.get(n.name) ?? 0;
      case 'neg':
        return -ev(n.arg) | 0;
      case 'bin':
        return fold(n.op, ev(n.left), ev(n.right));
      default:
        return 0;
    }
  };
  const exec = (body: Node[]): boolean => {
    for (const s of body) {
      if (++steps > maxSteps) return false;
      switch (s.type) {
        case 'assign':
          vars.set(s.name, ev(s.value));
          break;
        case 'print':
          output += `${ev(s.value)}\n`;
          break;
        case 'block':
          if (!exec(s.body)) return false;
          break;
        case 'if':
          if (ev(s.cond) !== 0) {
            if (!exec(s.then)) return false;
          } else if (s.otherwise && !exec(s.otherwise)) return false;
          break;
        case 'while':
          while (ev(s.cond) !== 0) {
            if (++steps > maxSteps || !exec(s.body)) return false;
          }
          break;
      }
    }
    return true;
  };
  const finished = exec(ast);
  return { vars, output, steps, finished };
}

const IMM_OPS: Partial<Record<BinOp, string>> = { '+': 'addi', '&': 'andi', '|': 'ori', '^': 'xori', '<<': 'slli', '>>': 'srai' };

/** Parse a program, reporting the first syntax error. */
export function parse(src: string): { ast: Node[] | null; error: CompileError | null } {
  if (src.length > MAX_SOURCE) return { ast: null, error: { line: 1, column: 1, message: `keep the program under ${MAX_SOURCE} characters` } };
  try {
    return { ast: new Parser(tokenize(src)).program(), error: null };
  } catch (e) {
    if (e instanceof Fail) return { ast: null, error: { line: e.line, column: e.column, message: e.message } };
    throw e;
  }
}

/** Compile a program to assembly text for assembler.ts. */
export function compile(src: string, { optimise = false }: { optimise?: boolean } = {}): Compiled {
  const { ast, error } = parse(src);
  if (!ast) return { ast: null, asm: [], registers: new Map(), errors: [error!] };
  const registers = new Map<string, string>();
  const errors: CompileError[] = [];
  const asm: AsmLine[] = [];
  let label = 0;
  let current: { id: number; line: number } | null = null;
  let usesMul = false;
  const emit = (text: string) => asm.push({ text, stmt: current?.id ?? null, line: current?.line ?? null });
  const newLabel = (base: string) => `${base}${label++}`;

  const varReg = (name: string, line: number): string => {
    if (!registers.has(name)) {
      if (registers.size >= VAR_REGS.length) {
        errors.push({ line, column: 1, message: `this compiler keeps every variable in its own register (s1 to s11), so a program can have at most ${VAR_REGS.length} variables` });
        return VAR_REGS[0];
      }
      registers.set(name, VAR_REGS[registers.size]);
    }
    return registers.get(name)!;
  };

  const simplify = (n: Node): Node => {
    if (!optimise) return n;
    if (n.type === 'neg') {
      const a = simplify(n.arg);
      return a.type === 'num' ? { ...a, value: -a.value | 0 } : { ...n, arg: a };
    }
    if (n.type === 'bin') {
      const l = simplify(n.left);
      const r = simplify(n.right);
      if (l.type === 'num' && r.type === 'num') return { id: n.id, type: 'num', value: fold(n.op, l.value, r.value) };
      return { ...n, left: l, right: r };
    }
    return n;
  };

  /** Evaluate an expression into temporary number `depth`; returns its register. */
  const gen = (n: Node, depth: number, line: number): string => {
    if (depth >= TEMPS.length) {
      errors.push({ line, column: 1, message: `the expression needs more than ${TEMPS.length} temporary registers; split it into smaller assignments` });
      return TEMPS[0];
    }
    const t = TEMPS[depth];
    switch (n.type) {
      case 'num':
        emit(`li ${t}, ${n.value}`);
        return t;
      case 'var':
        if (!registers.has(n.name)) errors.push({ line, column: 1, message: `“${n.name}” is never given a value` });
        emit(`mv ${t}, ${varReg(n.name, line)}`);
        return t;
      case 'neg':
        gen(n.arg, depth, line);
        emit(`neg ${t}, ${t}`);
        return t;
      case 'bin': {
        gen(n.left, depth, line);
        const immOp = IMM_OPS[n.op];
        if (optimise && n.right.type === 'num' && immOp) {
          const v = n.right.value;
          const shift = n.op === '<<' || n.op === '>>';
          if ((shift && v >= 0 && v < 32) || (!shift && v >= -2048 && v <= 2047)) {
            emit(`${immOp} ${t}, ${t}, ${v}`);
            return t;
          }
        }
        if (optimise && n.op === '-' && n.right.type === 'num' && n.right.value > -2048 && n.right.value <= 2048) {
          emit(`addi ${t}, ${t}, ${-n.right.value}`);
          return t;
        }
        const u = gen(n.right, depth + 1, line);
        switch (n.op) {
          case '+':
            emit(`add ${t}, ${t}, ${u}`);
            break;
          case '-':
            emit(`sub ${t}, ${t}, ${u}`);
            break;
          case '&':
            emit(`and ${t}, ${t}, ${u}`);
            break;
          case '|':
            emit(`or ${t}, ${t}, ${u}`);
            break;
          case '^':
            emit(`xor ${t}, ${t}, ${u}`);
            break;
          case '<<':
            emit(`sll ${t}, ${t}, ${u}`);
            break;
          case '>>':
            emit(`sra ${t}, ${t}, ${u}`);
            break;
          case '*':
            usesMul = true;
            emit(`mv a0, ${t}`);
            emit(`mv a1, ${u}`);
            emit('call __mul');
            emit(`mv ${t}, a0`);
            break;
          case '<':
            emit(`slt ${t}, ${t}, ${u}`);
            break;
          case '>':
            emit(`slt ${t}, ${u}, ${t}`);
            break;
          case '<=':
            emit(`slt ${t}, ${u}, ${t}`);
            emit(`xori ${t}, ${t}, 1`);
            break;
          case '>=':
            emit(`slt ${t}, ${t}, ${u}`);
            emit(`xori ${t}, ${t}, 1`);
            break;
          case '==':
            emit(`sub ${t}, ${t}, ${u}`);
            emit(`seqz ${t}, ${t}`);
            break;
          case '!=':
            emit(`sub ${t}, ${t}, ${u}`);
            emit(`snez ${t}, ${t}`);
            break;
        }
        return t;
      }
      default:
        return t;
    }
  };

  /** Branch to `target` when the condition is false. */
  const branchIfFalse = (cond: Node, target: string, line: number) => {
    const c = simplify(cond);
    if (c.type === 'bin' && COMPARE.has(c.op)) {
      const a = gen(c.left, 0, line);
      const b = gen(c.right, 1, line);
      const inverse: Record<string, string> = { '<': `bge ${a}, ${b}`, '>': `bge ${b}, ${a}`, '<=': `blt ${b}, ${a}`, '>=': `blt ${a}, ${b}`, '==': `bne ${a}, ${b}`, '!=': `beq ${a}, ${b}` };
      emit(`${inverse[c.op]}, ${target}`);
      return;
    }
    const r = gen(c, 0, line);
    emit(`beqz ${r}, ${target}`);
  };

  const stmts = (body: Node[]) => body.forEach(stmt);
  function stmt(s: Node) {
    const prev = current;
    if ('line' in s) current = { id: s.id, line: s.line };
    switch (s.type) {
      case 'assign': {
        const r = gen(simplify(s.value), 0, s.line);
        emit(`mv ${varReg(s.name, s.line)}, ${r}`);
        break;
      }
      case 'print': {
        const r = gen(simplify(s.value), 0, s.line);
        emit(`mv a0, ${r}`);
        emit('li a7, 1');
        emit('ecall');
        emit('li a0, 10');
        emit('li a7, 11');
        emit('ecall');
        break;
      }
      case 'block':
        stmts(s.body);
        break;
      case 'if': {
        const elseL = newLabel('else');
        const endL = newLabel('endif');
        branchIfFalse(s.cond, s.otherwise ? elseL : endL, s.line);
        stmts(s.then);
        current = { id: s.id, line: s.line };
        if (s.otherwise) {
          emit(`j ${endL}`);
          emit(`${elseL}:`);
          stmts(s.otherwise);
        }
        current = { id: s.id, line: s.line };
        emit(`${endL}:`);
        break;
      }
      case 'while': {
        const top = newLabel('while');
        const end = newLabel('done');
        emit(`${top}:`);
        branchIfFalse(s.cond, end, s.line);
        stmts(s.body);
        current = { id: s.id, line: s.line };
        emit(`j ${top}`);
        emit(`${end}:`);
        break;
      }
    }
    current = prev;
  }
  // Give variables registers in order of first assignment, so the table reads naturally.
  const firstAssign = (body: Node[]) => {
    for (const s of body) {
      if (s.type === 'assign' && !registers.has(s.name) && registers.size < VAR_REGS.length) registers.set(s.name, VAR_REGS[registers.size]);
      if (s.type === 'block') firstAssign(s.body);
      if (s.type === 'if') {
        firstAssign(s.then);
        if (s.otherwise) firstAssign(s.otherwise);
      }
      if (s.type === 'while') firstAssign(s.body);
    }
  };
  firstAssign(ast);
  stmts(ast);
  current = null;
  emit('li a7, 10');
  emit('ecall');
  if (usesMul) {
    for (const l of [
      '__mul:',
      'li a2, 0',
      '__mul_loop:',
      'beqz a1, __mul_done',
      'andi a3, a1, 1',
      'beqz a3, __mul_skip',
      'add a2, a2, a0',
      '__mul_skip:',
      'slli a0, a0, 1',
      'srli a1, a1, 1',
      'j __mul_loop',
      '__mul_done:',
      'mv a0, a2',
      'ret',
    ])
      emit(l);
  }
  // Report each problem once.
  const seen = new Set<string>();
  const unique = errors.filter((e) => {
    const k = `${e.line}|${e.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { ast, asm, registers, errors: unique };
}

/** The generated program as assembler input, indented under labels. */
export const asmText = (lines: readonly AsmLine[]) => lines.map((l) => (l.text.endsWith(':') ? l.text : `    ${l.text}`)).join('\n');

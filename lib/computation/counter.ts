/**
 * Counter (register) machines: finitely many registers holding natural numbers, and a program of
 * three instructions: INC r (add one), DEC r (subtract one, or branch if r is already zero) and
 * HALT. Shepherdson and Sturgis (1963) and Lambek (1961) showed such machines compute every
 * computable function; Minsky (1961, "Recursive unsolvability of Post's problem of 'Tag'") showed
 * two registers suffice, by packing all the registers into one number 2^a · 3^b · 5^c ⋯ and using
 * the second register as scratch. compileToTwoCounter builds that packed machine, so the cost of
 * the encoding can be measured.
 *
 * Text format, one instruction per line, each with a label:
 *
 *     loop: DEC b add done     # if b > 0: b − 1, go to add; else go to done
 *     add:  INC a loop
 *     done: HALT
 *
 * The next label of INC (and the first of DEC) may be left out to mean "the following line".
 */

export type CounterInstruction =
  | { op: 'inc'; reg: string; next: number }
  | { op: 'dec'; reg: string; next: number; zero: number }
  | { op: 'halt' };

export interface CounterProgram {
  registers: string[];
  instructions: CounterInstruction[];
  labels: string[];
  /** Source line of each instruction (1-based), for highlighting. */
  lines: number[];
}

export class CounterError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

/** Parse program text. Throws CounterError with a line number. */
export function parseCounterProgram(text: string): CounterProgram {
  type Raw = { label: string; op: string; args: string[]; line: number };
  const raws: Raw[] = [];
  text.split('\n').forEach((rawLine, k) => {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) return;
    const m = /^([A-Za-z0-9_]+)\s*:\s*(.*)$/.exec(line);
    if (!m) throw new CounterError('start each line with a label, like  loop: DEC b add done', k + 1);
    const parts = m[2].trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) throw new CounterError('missing instruction', k + 1);
    raws.push({ label: m[1], op: parts[0].toUpperCase(), args: parts.slice(1), line: k + 1 });
  });
  if (raws.length === 0) throw new CounterError('type at least one instruction', 1);
  if (raws.length > 300) throw new CounterError('at most 300 instructions', raws[300].line);
  const labels = raws.map((r) => r.label);
  const dup = labels.find((l, i) => labels.indexOf(l) !== i);
  if (dup) throw new CounterError(`label ${dup} is used twice`, raws[labels.lastIndexOf(dup)].line);
  const target = (name: string | undefined, i: number, line: number) => {
    if (name === undefined) {
      if (i + 1 >= raws.length) throw new CounterError('the last line needs an explicit next label', line);
      return i + 1;
    }
    const t = labels.indexOf(name);
    if (t < 0) throw new CounterError(`no line is labelled ${name}`, line);
    return t;
  };
  const registers: string[] = [];
  const instructions = raws.map((r, i): CounterInstruction => {
    if (r.op === 'HALT') return { op: 'halt' };
    const reg = r.args[0];
    if (!reg || !/^[a-z][a-z0-9]*$/.test(reg)) throw new CounterError('registers are lower-case names like a, b, n', r.line);
    if (!registers.includes(reg)) registers.push(reg);
    if (r.op === 'INC') {
      if (r.args.length > 2) throw new CounterError('INC takes a register and a next label', r.line);
      return { op: 'inc', reg, next: target(r.args[1], i, r.line) };
    }
    if (r.op === 'DEC') {
      if (r.args.length !== 3 && r.args.length !== 2) throw new CounterError('DEC takes a register, a next label and a label for zero', r.line);
      const zero = r.args.length === 3 ? r.args[2] : r.args[1];
      const next = r.args.length === 3 ? r.args[1] : undefined;
      return { op: 'dec', reg, next: target(next, i, r.line), zero: target(zero, i, r.line) };
    }
    throw new CounterError(`unknown instruction ${r.op}; use INC, DEC or HALT`, r.line);
  });
  return { registers, instructions, labels, lines: raws.map((r) => r.line) };
}

export interface CounterState {
  pc: number;
  regs: Record<string, bigint>;
  steps: number;
  halted: boolean;
}

/** The starting state with the given register values (others zero). */
export function counterStart(p: CounterProgram, inputs: Record<string, number | bigint> = {}): CounterState {
  const regs: Record<string, bigint> = {};
  for (const r of p.registers) regs[r] = BigInt(inputs[r] ?? 0);
  for (const [r, v] of Object.entries(inputs)) regs[r] = BigInt(v);
  return { pc: 0, regs, steps: 0, halted: p.instructions[0]?.op === 'halt' };
}

/** Run up to `maxSteps` more steps, mutating and returning the state. */
export function counterRun(p: CounterProgram, s: CounterState, maxSteps: number): CounterState {
  let k = 0;
  while (!s.halted && k < maxSteps) {
    const ins = p.instructions[s.pc];
    if (ins.op === 'halt') {
      s.halted = true;
      break;
    }
    if (ins.op === 'inc') {
      s.regs[ins.reg] = (s.regs[ins.reg] ?? BigInt(0)) + BigInt(1);
      s.pc = ins.next;
    } else if ((s.regs[ins.reg] ?? BigInt(0)) > BigInt(0)) {
      s.regs[ins.reg] -= BigInt(1);
      s.pc = ins.next;
    } else s.pc = ins.zero;
    s.steps++;
    k++;
    if (p.instructions[s.pc].op === 'halt') s.halted = true;
  }
  return s;
}

/** Run a program from inputs to a halt or a cap. */
export function runCounter(p: CounterProgram, inputs: Record<string, number | bigint>, maxSteps = 1_000_000): CounterState {
  return counterRun(p, counterStart(p, inputs), maxSteps);
}

export const COUNTER_PRESETS = {
  add: `# a ← a + b
loop: DEC b inc done
inc:  INC a loop
done: HALT`,
  multiply: `# c ← a × b, using t as scratch
outer: DEC a inner done
inner: DEC b plus restore
plus:  INC c
keep:  INC t inner
restore: DEC t back outer
back:  INC b restore
done:  HALT`,
  double: `# b ← 2a
loop: DEC a one done
one:  INC b
two:  INC b loop
done: HALT`,
} as const;

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];

/** The packed value 2^a · 3^b · 5^c ⋯ of register values, in register order. */
export function godelPack(values: readonly (number | bigint)[]): bigint {
  if (values.length > PRIMES.length) throw new Error(`at most ${PRIMES.length} registers`);
  return values.reduce<bigint>((acc, v, i) => acc * BigInt(PRIMES[i]) ** BigInt(v), BigInt(1));
}

/** Unpack 2^a · 3^b ⋯ into register values. */
export function godelUnpack(n: bigint, count: number): bigint[] {
  const out: bigint[] = [];
  for (let i = 0; i < count; i++) {
    const p = BigInt(PRIMES[i]);
    let e = BigInt(0);
    while (n > BigInt(0) && n % p === BigInt(0)) {
      n /= p;
      e++;
    }
    out.push(e);
  }
  return out;
}

/**
 * Minsky's construction: a machine with registers x (the packed number) and y (scratch) that
 * simulates the given program. INC r multiplies x by r's prime p: move x into y, adding p to y for
 * each unit, then move y back. DEC r divides by p if it can: move x into y in groups of p, counting
 * the remainder in the control state; if the remainder is 0, the quotient moves back and the
 * branch is "nonzero"; otherwise y·p + remainder is restored and the branch is "zero".
 */
export function compileToTwoCounter(p: CounterProgram): CounterProgram {
  if (p.registers.length > PRIMES.length) throw new Error(`at most ${PRIMES.length} registers`);
  const lines: string[] = [];
  const L = (i: number) => `s${i}`;
  p.instructions.forEach((ins, i) => {
    if (ins.op === 'halt') {
      lines.push(`${L(i)}: HALT`);
      return;
    }
    const prime = PRIMES[p.registers.indexOf(ins.reg)];
    if (ins.op === 'inc') {
      // x → y, p units of y per unit of x; then y → x.
      lines.push(`${L(i)}: DEC x ${L(i)}m0 ${L(i)}b`);
      for (let k = 0; k < prime; k++) lines.push(`${L(i)}m${k}: INC y ${k + 1 < prime ? `${L(i)}m${k + 1}` : L(i)}`);
      lines.push(`${L(i)}b: DEC y ${L(i)}bi ${L(ins.next)}`);
      lines.push(`${L(i)}bi: INC x ${L(i)}b`);
      return;
    }
    // DEC: divide x by p into y, remainder tracked by the label r0 … r(p−1).
    for (let r = 0; r < prime; r++) {
      const onward = r + 1 < prime ? `${L(i)}r${r + 1}` : `${L(i)}w`;
      lines.push(`${L(i)}${r === 0 ? '' : `r${r}`}: DEC x ${onward} ${L(i)}e${r}`);
    }
    lines.push(`${L(i)}w: INC y ${L(i)}`); // a full group of p: one more unit of quotient
    // Remainder 0: x was divisible; x ← y (the quotient), branch to next.
    lines.push(`${L(i)}e0: DEC y ${L(i)}q ${L(ins.next)}`);
    lines.push(`${L(i)}q: INC x ${L(i)}e0`);
    // Remainder r > 0: restore x ← y·p + r, branch to zero.
    for (let r = 1; r < prime; r++) {
      lines.push(`${L(i)}e${r}: INC x ${r > 1 ? `${L(i)}e${r}x` : `${L(i)}u`}`);
      if (r > 1) {
        // Add the remaining r − 1 units, then join the restore loop.
        for (let k = 1; k < r; k++) lines.push(`${L(i)}e${r}${'x'.repeat(k)}: INC x ${k + 1 < r ? `${L(i)}e${r}${'x'.repeat(k + 1)}` : `${L(i)}u`}`);
      }
    }
    lines.push(`${L(i)}u: DEC y ${L(i)}u0 ${L(ins.zero)}`);
    for (let k = 0; k < prime; k++) lines.push(`${L(i)}u${k}: INC x ${k + 1 < prime ? `${L(i)}u${k + 1}` : `${L(i)}u`}`);
  });
  // Make sure x and y are the register order even if x is never incremented first.
  const compiled = parseCounterProgram(lines.join('\n'));
  compiled.registers = ['x', 'y'];
  return compiled;
}

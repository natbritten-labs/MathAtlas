/**
 * Following function calls on the single-cycle machine: which calls are active, where each one
 * will return to, and which part of the stack belongs to which call. Plus the small programs the
 * functions-and-the-stack lesson runs, including deliberately broken ones.
 *
 * A call is a JAL or JALR that writes the return address into ra (x1); a return is JALR x0, 0(ra).
 * That is the RISC-V convention ("call" and "ret" assemble to exactly these), so the tracker needs
 * nothing from the program but its executed instructions.
 */
import type { Program } from './assembler';
import { createMachine, step, type StepRecord } from './cpu';
import { ABI_NAMES } from './riscv-isa';

export interface Frame {
  /** Label of the function entered, or its address. */
  name: string;
  /** a0 when the call was made: the first argument. */
  arg: number;
  /** Address of the call instruction. */
  callPc: number;
  /** Where the matching ret should go: the instruction after the call. */
  returnAddress: number;
  /** The stack pointer at the moment of the call (before the callee moves it). */
  spAtCall: number;
}

export interface CallEvent {
  kind: 'call' | 'return';
  /** Address of the call or ret instruction. */
  pc: number;
  frame: Frame;
  /** For returns: the address the ret actually jumped to. */
  target: number;
  /** For returns: true if the target is not the return address the call left. */
  mismatched: boolean;
  /** Depth after the event. */
  depth: number;
}

export const isCall = (r: StepRecord) => !!r.decoded && (r.decoded.def.cls === 'jal' || r.decoded.def.cls === 'jalr') && r.decoded.rd === 1;
export const isReturn = (r: StepRecord) => !!r.decoded && r.decoded.def.cls === 'jalr' && r.decoded.rd === 0 && r.decoded.rs1 === 1;

/** Keeps the active calls as the machine steps. Feed it every StepRecord in order. */
export class CallTracker {
  frames: Frame[] = [];
  calls = 0;
  returns = 0;
  maxDepth = 0;
  /** Returns that went somewhere other than their call's return address. */
  mismatches = 0;
  /** Depth after each observed step, capped in length, for a depth-over-time trace. */
  readonly depthTrace: number[] = [];
  constructor(
    private readonly labels: ReadonlyMap<number, string>,
    private readonly maxTrace = 4000,
  ) {}

  /** `sp` and `a0` are the register values when the instruction ran (before it changed anything). */
  observe(r: StepRecord, sp: number, a0: number): CallEvent | null {
    let event: CallEvent | null = null;
    if (!r.error && isCall(r)) {
      const frame: Frame = {
        name: this.labels.get(r.nextPc) ?? `0x${(r.nextPc >>> 0).toString(16)}`,
        arg: a0,
        callPc: r.pc,
        returnAddress: r.pcPlus4,
        spAtCall: sp,
      };
      this.frames.push(frame);
      this.calls++;
      this.maxDepth = Math.max(this.maxDepth, this.frames.length);
      event = {
        kind: 'call',
        pc: r.pc,
        frame,
        target: r.nextPc,
        mismatched: false,
        depth: this.frames.length,
      };
    } else if (!r.error && isReturn(r) && this.frames.length) {
      const frame = this.frames.pop()!;
      this.returns++;
      const mismatched = r.nextPc !== frame.returnAddress;
      if (mismatched) this.mismatches++;
      event = {
        kind: 'return',
        pc: r.pc,
        frame,
        target: r.nextPc,
        mismatched,
        depth: this.frames.length,
      };
    }
    if (this.depthTrace.length < this.maxTrace) this.depthTrace.push(this.frames.length);
    return event;
  }
}

/**
 * The stack region of each active call, top of memory first: call k owns the bytes from its
 * spAtCall down to the next call's spAtCall (or the current sp, for the newest).
 */
export function frameExtents(frames: readonly Frame[], sp: number): { frame: Frame; high: number; low: number }[] {
  return frames.map((frame, k) => ({
    frame,
    high: frame.spAtCall,
    low: k + 1 < frames.length ? frames[k + 1].spAtCall : sp,
  }));
}

/** A program that calls one small function from two places, so ra differs each time. */
export const CALL_TWICE = `# triple(x) = 3x, called from two places
    li   a0, 5
    call triple         # jal ra, triple: ra = next line
    mv   s1, a0         # s1 = 15
    li   a0, 7
    call triple         # ra = a different line this time
    add  a0, a0, s1     # 21 + 15
    li   a7, 10
    ecall

triple:                 # a0 = x; returns 3x in a0
    slli t0, a0, 1      # t0 = 2x
    add  a0, a0, t0     # a0 = 3x
    ret                 # jalr zero, 0(ra)`;

/** A function that calls another, saving ra on the stack first. */
export const NESTED_SAVED = `# plus_one_triple(x) = 3x + 1, which calls triple
    li   a0, 5
    call plus_one_triple
    li   a7, 10
    ecall

plus_one_triple:
    addi sp, sp, -4
    sw   ra, 0(sp)      # save our return address
    call triple         # this call overwrites ra
    addi a0, a0, 1
    lw   ra, 0(sp)      # get ours back
    addi sp, sp, 4
    ret

triple:
    slli t0, a0, 1
    add  a0, a0, t0
    ret`;

/** The same, with the save and restore of ra left out: the outer ret returns into itself. */
export const NESTED_UNSAVED = `# The same program without saving ra
    li   a0, 5
    call plus_one_triple
    li   a7, 10
    ecall

plus_one_triple:
    call triple         # overwrites ra, and nobody saved it
    addi a0, a0, 1
    ret                 # goes back to the line above, forever

triple:
    slli t0, a0, 1
    add  a0, a0, t0
    ret`;

export type ConventionCase = 'correct' | 'callee-clobbers-s0' | 'caller-trusts-t0';

/**
 * Sum of squares 1² + 2² + 3² + 4² = 30, with a square function that multiplies by adding. The
 * three versions follow the calling convention, break the callee's side of it (using s0 without
 * saving it), or break the caller's side (keeping a loop counter in t0 across a call).
 */
export function conventionProgram(c: ConventionCase): string {
  const counter = c === 'caller-trusts-t0' ? 't0' : 's1';
  const save = c !== 'callee-clobbers-s0';
  return [
    `# Sum of squares 1..4. Total in s0, counter in ${counter}.`,
    '    li   s0, 0',
    `    li   ${counter}, 1`,
    'loop:',
    `    mv   a0, ${counter}`,
    '    call square',
    '    add  s0, s0, a0      # total += square(i)',
    `    addi ${counter}, ${counter}, 1`,
    '    li   t1, 5',
    `    blt  ${counter}, t1, loop`,
    '    mv   a0, s0',
    '    li   a7, 10',
    '    ecall',
    '',
    'square:                  # a0 = n; returns n*n',
    ...(save ? ['    addi sp, sp, -4', '    sw   s0, 0(sp)       # s0 is callee-saved: keep it'] : []),
    '    li   s0, 0           # s0 = running sum',
    '    mv   t0, a0          # t0 = count (t registers are free to use)',
    'sq_loop:',
    '    add  s0, s0, a0',
    '    addi t0, t0, -1',
    '    bnez t0, sq_loop',
    '    mv   a0, s0',
    ...(save ? ['    lw   s0, 0(sp)       # give the caller its s0 back', '    addi sp, sp, 4'] : []),
    '    ret',
  ].join('\n');
}

/** Replace the first `li a0, N` in a program's source with a new N (to choose a recursion's argument). */
export function withArgument(source: string, n: number): string {
  return source.replace(/li\s+a0,\s*-?\d+/, `li   a0, ${Math.trunc(n)}`);
}

export interface CallSnapshot {
  /** a0 passed in. */
  arg: number;
  /** a0 returned. */
  result: number;
  /** Selected registers just before the call and just after the matching return. */
  before: Record<string, number>;
  after: Record<string, number>;
}

/**
 * Run a program and record, for each outermost call, chosen registers before the call and after
 * its return: the evidence of whether the callee kept its side of the calling convention.
 */
export function callSnapshots(
  program: Pick<Program, 'text' | 'data' | 'labels'>,
  watch: readonly number[],
  maxSteps = 5000,
): {
  calls: CallSnapshot[];
  halted: boolean;
  a0: number;
  steps: number;
  error: string | null;
} {
  const m = createMachine(program);
  const calls: CallSnapshot[] = [];
  const snap = () => Object.fromEntries(watch.map((r) => [ABI_NAMES[r], m.regs[r]]));
  let depth = 0;
  let open: { arg: number; before: Record<string, number> } | null = null;
  let n = 0;
  while (!m.halted && n++ < maxSteps) {
    const before = depth === 0 ? snap() : null;
    const a0 = m.regs[10];
    const r = step(m);
    if (r.error) break;
    if (isCall(r)) {
      if (depth === 0 && before) open = { arg: a0, before };
      depth++;
    } else if (isReturn(r) && depth > 0) {
      depth--;
      if (depth === 0 && open) {
        calls.push({
          arg: open.arg,
          result: m.regs[10],
          before: open.before,
          after: snap(),
        });
        open = null;
        if (calls.length >= 50) break;
      }
    }
  }
  return {
    calls,
    halted: m.halted,
    a0: m.regs[10],
    steps: m.steps,
    error: m.error,
  };
}

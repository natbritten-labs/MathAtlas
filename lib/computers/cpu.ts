/**
 * A single-cycle RV32I processor: every instruction is fetched, decoded, executed, given its
 * memory access and written back in one step, and each step reports what every part of the
 * datapath did (the control signals, the values on the wires, and which wires were used). The
 * datapath diagram and the assembly demos draw from these records.
 *
 * Environment calls follow the convention of the RARS and Venus teaching simulators: a7 = 1 prints
 * the integer in a0, 4 prints the string at a0, 11 prints the character in a0, and 10 or 93 exits
 * (93 with a0 as the exit code). EBREAK halts.
 *
 * Every error (a bad instruction, a jump outside memory, a misaligned or out-of-range access)
 * halts the machine with a message rather than throwing. This simulator traps on misaligned
 * loads and stores, which the RISC-V specification allows an implementation to do.
 */
import { DATA_BASE, MEMORY_SIZE, STACK_TOP, TEXT_BASE, type Program } from './assembler';
import { decode, type Decoded, type InstrClass } from './riscv-isa';
import { alu, type AluOp } from './alu';

/** The control unit's outputs, as a lookup from the opcode class (with funct3/funct7 choosing the ALU operation). */
export interface Control {
  RegWrite: boolean;
  /** Which immediate format the immediate generator builds. */
  ImmSel: 'I' | 'S' | 'B' | 'U' | 'J' | '-';
  /** ALU input A: register rs1, the PC, or zero. */
  ASel: 'rs1' | 'pc' | 'zero';
  /** ALU input B: register rs2 or the immediate. */
  BSel: 'rs2' | 'imm';
  MemRead: boolean;
  MemWrite: boolean;
  /** What is written back to rd: the ALU result, the loaded value, or PC + 4. */
  WBSel: 'alu' | 'mem' | 'pc4' | '-';
  Branch: boolean;
  Jump: boolean;
}

/** The control unit as a table: one row per opcode class. */
export const CONTROL_TABLE: Record<InstrClass, Control> = {
  op: { RegWrite: true, ImmSel: '-', ASel: 'rs1', BSel: 'rs2', MemRead: false, MemWrite: false, WBSel: 'alu', Branch: false, Jump: false },
  'op-imm': { RegWrite: true, ImmSel: 'I', ASel: 'rs1', BSel: 'imm', MemRead: false, MemWrite: false, WBSel: 'alu', Branch: false, Jump: false },
  load: { RegWrite: true, ImmSel: 'I', ASel: 'rs1', BSel: 'imm', MemRead: true, MemWrite: false, WBSel: 'mem', Branch: false, Jump: false },
  store: { RegWrite: false, ImmSel: 'S', ASel: 'rs1', BSel: 'imm', MemRead: false, MemWrite: true, WBSel: '-', Branch: false, Jump: false },
  branch: { RegWrite: false, ImmSel: 'B', ASel: 'rs1', BSel: 'rs2', MemRead: false, MemWrite: false, WBSel: '-', Branch: true, Jump: false },
  jal: { RegWrite: true, ImmSel: 'J', ASel: 'pc', BSel: 'imm', MemRead: false, MemWrite: false, WBSel: 'pc4', Branch: false, Jump: true },
  jalr: { RegWrite: true, ImmSel: 'I', ASel: 'rs1', BSel: 'imm', MemRead: false, MemWrite: false, WBSel: 'pc4', Branch: false, Jump: true },
  lui: { RegWrite: true, ImmSel: 'U', ASel: 'zero', BSel: 'imm', MemRead: false, MemWrite: false, WBSel: 'alu', Branch: false, Jump: false },
  auipc: { RegWrite: true, ImmSel: 'U', ASel: 'pc', BSel: 'imm', MemRead: false, MemWrite: false, WBSel: 'alu', Branch: false, Jump: false },
  system: { RegWrite: false, ImmSel: '-', ASel: 'rs1', BSel: 'rs2', MemRead: false, MemWrite: false, WBSel: '-', Branch: false, Jump: false },
};

const OP_ALU: Record<string, AluOp> = {
  add: 'ADD', sub: 'SUB', sll: 'SLL', slt: 'SLT', sltu: 'SLTU', xor: 'XOR', srl: 'SRL', sra: 'SRA', or: 'OR', and: 'AND',
  addi: 'ADD', slti: 'SLT', sltiu: 'SLTU', xori: 'XOR', ori: 'OR', andi: 'AND', slli: 'SLL', srli: 'SRL', srai: 'SRA',
};

/** The ALU operation for a decoded instruction (branches compare by subtracting). */
export function aluOpFor(d: Decoded): AluOp {
  if (d.def.cls === 'op' || d.def.cls === 'op-imm') return OP_ALU[d.name];
  if (d.def.cls === 'branch') return d.name === 'bltu' || d.name === 'bgeu' ? 'SLTU' : d.name === 'blt' || d.name === 'bge' ? 'SLT' : 'SUB';
  return 'ADD';
}

/** The immediate as the immediate generator produces it (U-type shifted into place). */
export const immValue = (d: Decoded) => (d.def.format === 'U' ? (d.imm << 12) | 0 : d.imm);

/** Branch condition from the two register values. */
export function branchTaken(name: string, a: number, b: number): boolean {
  switch (name) {
    case 'beq':
      return a === b;
    case 'bne':
      return a !== b;
    case 'blt':
      return (a | 0) < (b | 0);
    case 'bge':
      return (a | 0) >= (b | 0);
    case 'bltu':
      return a >>> 0 < b >>> 0;
    case 'bgeu':
      return a >>> 0 >= b >>> 0;
  }
  return false;
}

export interface Machine {
  pc: number;
  regs: Int32Array;
  mem: Uint8Array;
  halted: boolean;
  /** Why the machine stopped with an error, if it did. */
  error: string | null;
  exitCode: number | null;
  output: string;
  steps: number;
  /** End of the loaded code, for telling code from data. */
  textEnd: number;
}

export interface StepRecord {
  pc: number;
  word: number;
  decoded: Decoded | null;
  control: Control | null;
  aluOp: AluOp | null;
  rs1Value: number;
  rs2Value: number;
  imm: number;
  aluA: number;
  aluB: number;
  aluResult: number;
  pcPlus4: number;
  /** Where the PC goes next. */
  nextPc: number;
  /** For branches: whether the branch was taken. */
  taken: boolean | null;
  memAddress: number | null;
  memValue: number | null;
  writeback: { rd: number; value: number; old: number } | null;
  store: { address: number; size: number; value: number } | null;
  /** Text printed by an environment call in this step. */
  printed: string;
  halted: boolean;
  error: string | null;
}

export const MAX_OUTPUT = 4000;

/** A fresh machine with a program loaded: code at TEXT_BASE, data at DATA_BASE, sp at the top. */
export function createMachine(program: Pick<Program, 'text' | 'data'>): Machine {
  const mem = new Uint8Array(MEMORY_SIZE);
  program.text.forEach((w, i) => {
    const a = TEXT_BASE + 4 * i;
    mem[a] = w & 0xff;
    mem[a + 1] = (w >>> 8) & 0xff;
    mem[a + 2] = (w >>> 16) & 0xff;
    mem[a + 3] = (w >>> 24) & 0xff;
  });
  program.data.forEach((b, i) => {
    if (DATA_BASE + i < MEMORY_SIZE) mem[DATA_BASE + i] = b;
  });
  const regs = new Int32Array(32);
  regs[2] = STACK_TOP | 0;
  return { pc: TEXT_BASE, regs, mem, halted: false, error: null, exitCode: null, output: '', steps: 0, textEnd: TEXT_BASE + 4 * program.text.length };
}

export const cloneMachine = (m: Machine): Machine => ({ ...m, regs: new Int32Array(m.regs), mem: new Uint8Array(m.mem) });

/** Read a little-endian value; null if out of range. */
export function load(mem: Uint8Array, address: number, size: number, signed: boolean): number | null {
  if (address < 0 || address + size > mem.length) return null;
  let v = 0;
  for (let k = size - 1; k >= 0; k--) v = (v << 8) | mem[address + k];
  if (size === 4) return v | 0;
  if (signed) return (v << (32 - 8 * size)) >> (32 - 8 * size);
  return v >>> 0;
}

export function storeValue(mem: Uint8Array, address: number, size: number, value: number) {
  for (let k = 0; k < size; k++) mem[address + k] = (value >>> (8 * k)) & 0xff;
}

const accessSize = (name: string) => (name.endsWith('b') || name === 'lbu' ? 1 : name.endsWith('h') || name === 'lhu' ? 2 : 4);

function readString(mem: Uint8Array, address: number, max = 400): string | null {
  const bytes: number[] = [];
  for (let a = address; a < mem.length && bytes.length < max; a++) {
    if (mem[a] === 0) return new TextDecoder().decode(new Uint8Array(bytes));
    bytes.push(mem[a]);
  }
  return null;
}

const blank = (m: Machine, word = 0): StepRecord => ({
  pc: m.pc,
  word,
  decoded: null,
  control: null,
  aluOp: null,
  rs1Value: 0,
  rs2Value: 0,
  imm: 0,
  aluA: 0,
  aluB: 0,
  aluResult: 0,
  pcPlus4: (m.pc + 4) | 0,
  nextPc: m.pc,
  taken: null,
  memAddress: null,
  memValue: null,
  writeback: null,
  store: null,
  printed: '',
  halted: true,
  error: null,
});

function fail(m: Machine, rec: StepRecord, message: string): StepRecord {
  m.halted = true;
  m.error = message;
  return { ...rec, halted: true, error: message };
}

/** Execute one instruction. Does nothing (and returns a halted record) once the machine has halted. */
export function step(m: Machine): StepRecord {
  if (m.halted) return { ...blank(m), error: m.error };
  const pc = m.pc;
  if (pc % 4 !== 0) return fail(m, blank(m), `the PC (0x${(pc >>> 0).toString(16)}) is not a multiple of 4`);
  if (pc < 0 || pc + 4 > m.mem.length) return fail(m, blank(m), `the PC (0x${(pc >>> 0).toString(16)}) is outside memory`);
  const word = load(m.mem, pc, 4, false)! >>> 0;
  const d = decode(word);
  const rec = blank(m, word);
  if (!d) return fail(m, rec, `the word at 0x${pc.toString(16)} (0x${word.toString(16).padStart(8, '0')}) is not an instruction${pc >= m.textEnd ? ': the program ran past its last instruction' : ''}`);
  m.steps++;
  const c = CONTROL_TABLE[d.def.cls];
  const rs1Value = m.regs[d.rs1];
  const rs2Value = m.regs[d.rs2];
  const imm = immValue(d);
  const op = aluOpFor(d);
  const aluA = c.ASel === 'rs1' ? rs1Value : c.ASel === 'pc' ? pc : 0;
  const aluB = c.BSel === 'rs2' ? rs2Value : imm;
  const aluResult = Number(BigInt.asIntN(32, alu(op, BigInt(aluA >>> 0), BigInt(aluB >>> 0), 32).result));
  const pcPlus4 = (pc + 4) | 0;
  let nextPc = pcPlus4;
  let taken: boolean | null = null;
  let memAddress: number | null = null;
  let memValue: number | null = null;
  let writeback: StepRecord['writeback'] = null;
  let store: StepRecord['store'] = null;
  let printed = '';
  let halted = false;
  const base: StepRecord = { ...rec, decoded: d, control: c, aluOp: op, rs1Value, rs2Value, imm, aluA, aluB, aluResult, pcPlus4, halted: false };

  switch (d.def.cls) {
    case 'branch':
      taken = branchTaken(d.name, rs1Value, rs2Value);
      if (taken) nextPc = (pc + imm) | 0;
      break;
    case 'jal':
      nextPc = aluResult;
      break;
    case 'jalr':
      nextPc = aluResult & ~1;
      break;
    case 'load': {
      const size = accessSize(d.name);
      memAddress = aluResult >>> 0;
      if (memAddress % size !== 0) return fail(m, { ...base, memAddress }, `misaligned ${d.name} from 0x${memAddress.toString(16)}: a ${size}-byte access needs an address divisible by ${size}`);
      const v = load(m.mem, memAddress, size, d.name !== 'lbu' && d.name !== 'lhu');
      if (v === null) return fail(m, { ...base, memAddress }, `${d.name} from 0x${memAddress.toString(16)}, outside the ${MEMORY_SIZE / 1024} KiB memory`);
      memValue = v;
      break;
    }
    case 'store': {
      const size = accessSize(d.name);
      memAddress = aluResult >>> 0;
      if (memAddress % size !== 0) return fail(m, { ...base, memAddress }, `misaligned ${d.name} to 0x${memAddress.toString(16)}: a ${size}-byte access needs an address divisible by ${size}`);
      if (memAddress + size > m.mem.length) return fail(m, { ...base, memAddress }, `${d.name} to 0x${memAddress.toString(16)}, outside the ${MEMORY_SIZE / 1024} KiB memory`);
      const value = size === 4 ? rs2Value : rs2Value & ((1 << (8 * size)) - 1);
      storeValue(m.mem, memAddress, size, value);
      store = { address: memAddress, size, value };
      break;
    }
    case 'system':
      if (d.name === 'ebreak') {
        halted = true;
        break;
      }
      switch (m.regs[17]) {
        case 1:
          printed = String(m.regs[10]);
          break;
        case 11:
          printed = String.fromCodePoint(m.regs[10] & 0xff);
          break;
        case 4: {
          const s = readString(m.mem, m.regs[10] >>> 0);
          if (s === null) return fail(m, base, `no string ends at 0x${(m.regs[10] >>> 0).toString(16)}`);
          printed = s;
          break;
        }
        case 10:
          halted = true;
          m.exitCode = 0;
          break;
        case 93:
          halted = true;
          m.exitCode = m.regs[10];
          break;
        default:
          return fail(m, base, `ecall with a7 = ${m.regs[17]}: this machine knows 1 (print integer), 4 (print string), 11 (print character), 10 and 93 (exit)`);
      }
      break;
  }
  if (c.RegWrite) {
    const value = c.WBSel === 'mem' ? memValue! : c.WBSel === 'pc4' ? pcPlus4 : aluResult;
    const old = m.regs[d.rd];
    if (d.rd !== 0) m.regs[d.rd] = value;
    writeback = { rd: d.rd, value: d.rd === 0 ? 0 : value, old };
  }
  if (printed) m.output = (m.output + printed).slice(-MAX_OUTPUT);
  m.pc = halted ? pc : nextPc;
  if (halted) m.halted = true;
  return { ...base, nextPc: halted ? pc : nextPc, taken, memAddress, memValue, writeback, store, printed, halted };
}

export interface RunSummary {
  steps: number;
  halted: boolean;
  error: string | null;
  /** True when the step budget ran out first. */
  outOfSteps: boolean;
}

/** Run until the machine halts or `maxSteps` instructions have run. `onStep` sees every record. */
export function run(m: Machine, maxSteps = 100_000, onStep?: (r: StepRecord) => void): RunSummary {
  let n = 0;
  while (!m.halted && n < maxSteps) {
    const r = step(m);
    n++;
    onStep?.(r);
  }
  return { steps: n, halted: m.halted, error: m.error, outOfSteps: !m.halted };
}

/** A conditional branch's outcome, for the branch predictors. */
export interface BranchOutcome {
  pc: number;
  taken: boolean;
}

/** Run a program and collect the outcome of every conditional branch, up to `maxSteps` instructions. */
export function branchTrace(program: Pick<Program, 'text' | 'data'>, maxSteps = 200_000): { trace: BranchOutcome[]; summary: RunSummary; machine: Machine } {
  const m = createMachine(program);
  const trace: BranchOutcome[] = [];
  const summary = run(m, maxSteps, (r) => {
    if (r.taken !== null) trace.push({ pc: r.pc, taken: r.taken });
  });
  return { trace, summary, machine: m };
}

/** Run a program and collect the address of every load and store, for the cache simulator. */
export function memoryTrace(program: Pick<Program, 'text' | 'data'>, maxSteps = 200_000): { trace: { address: number; write: boolean }[]; summary: RunSummary } {
  const m = createMachine(program);
  const trace: { address: number; write: boolean }[] = [];
  const summary = run(m, maxSteps, (r) => {
    if (r.memAddress !== null && !r.error) trace.push({ address: r.memAddress, write: r.store !== null });
  });
  return { trace, summary };
}

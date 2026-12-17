/**
 * The classic five-stage RV32I pipeline: fetch (IF), decode and register read (ID), execute (EX),
 * memory (MEM) and write-back (WB), with pipeline registers between the stages.
 *
 * - The register file is written in the first half of a cycle and read in the second, so an
 *   instruction in ID sees a value being written back in the same cycle.
 * - With forwarding on, EX takes operands from the EX/MEM and MEM/WB registers when an older
 *   instruction has computed them but not yet written them back. The one hazard forwarding
 *   cannot fix is a load followed at once by a use of its result: the hazard unit stalls one
 *   cycle. With forwarding off, an instruction waits in ID until its operands are written back.
 * - Fetch predicts that branches are not taken. Branches and jumps resolve in EX; if the guess
 *   was wrong, the two younger instructions are flushed (two cycles lost).
 * - Instructions take effect in order at WB, so errors and environment calls are precise: the
 *   architectural results always equal the single-cycle machine's (cpu.ts), which the tests check.
 */
import { MEMORY_SIZE, type Program } from './assembler';
import { CONTROL_TABLE, MAX_OUTPUT, aluOpFor, branchTaken, createMachine, immValue, load, storeValue, type Machine } from './cpu';
import { alu } from './alu';
import { decode, disassemble, type Decoded } from './riscv-isa';

export type Stage = 'IF' | 'ID' | 'EX' | 'MEM' | 'WB';
export const STAGES: readonly Stage[] = ['IF', 'ID', 'EX', 'MEM', 'WB'];

interface Slot {
  /** Sequence number of the fetched instruction (its row in the diagram). */
  seq: number;
  pc: number;
  word: number;
  d: Decoded | null;
  rs1Value: number;
  rs2Value: number;
  /** EX output: ALU result, or PC + 4 for jumps (the value written back). */
  result: number;
  /** MEM output: loaded value. */
  memValue: number;
  /** A fault to raise when this instruction reaches WB. */
  error: string | null;
}

export interface CycleRecord {
  cycle: number;
  /** Sequence number in each stage this cycle (null for a bubble). */
  stages: Record<Stage, number | null>;
  stalled: boolean;
  flushed: number[];
  /** Operands forwarded into EX this cycle. */
  forwards: { operand: 'rs1' | 'rs2'; from: 'EX/MEM' | 'MEM/WB'; reg: number }[];
  /** Instruction that completed (left WB) this cycle. */
  committed: number | null;
}

export interface FetchedInstr {
  seq: number;
  pc: number;
  text: string;
  /** Flushed before it could complete. */
  squashed: boolean;
}

export interface PipelineOptions {
  forwarding: boolean;
}

export interface PipelineState {
  machine: Machine;
  options: PipelineOptions;
  cycle: number;
  fetchPc: number;
  ifid: Slot | null;
  idex: Slot | null;
  exmem: Slot | null;
  memwb: Slot | null;
  nextSeq: number;
  fetched: FetchedInstr[];
  cycles: CycleRecord[];
  committed: number;
  stalls: number;
  flushes: number;
  done: boolean;
}

const MAX_HISTORY = 400;

export function createPipeline(program: Pick<Program, 'text' | 'data'>, options: PipelineOptions): PipelineState {
  return {
    machine: createMachine(program),
    options,
    cycle: 0,
    fetchPc: 0,
    ifid: null,
    idex: null,
    exmem: null,
    memwb: null,
    nextSeq: 0,
    fetched: [],
    cycles: [],
    committed: 0,
    stalls: 0,
    flushes: 0,
    done: false,
  };
}

const writes = (s: Slot | null): number => {
  if (!s || !s.d || s.error) return 0;
  return CONTROL_TABLE[s.d.def.cls].RegWrite ? s.d.rd : 0;
};

/** Registers an instruction reads. */
function sources(d: Decoded | null): number[] {
  if (!d) return [];
  switch (d.def.cls) {
    case 'op':
    case 'branch':
    case 'store':
      return [d.rs1, d.rs2];
    case 'op-imm':
    case 'load':
    case 'jalr':
      return [d.rs1];
    case 'system':
      return [10, 17];
    default:
      return [];
  }
}

/** Advance one clock cycle. */
export function pipelineStep(p: PipelineState): CycleRecord | null {
  if (p.done) return null;
  const m = p.machine;
  p.cycle++;
  const rec: CycleRecord = {
    cycle: p.cycle,
    stages: { IF: null, ID: null, EX: null, MEM: null, WB: null },
    stalled: false,
    flushed: [],
    forwards: [],
    committed: null,
  };

  // WB: commit in order.
  const wb = p.memwb;
  rec.stages.WB = wb?.seq ?? null;
  if (wb) {
    if (wb.error) {
      m.halted = true;
      m.error = wb.error;
      p.done = true;
    } else if (wb.d) {
      const c = CONTROL_TABLE[wb.d.def.cls];
      if (c.RegWrite && wb.d.rd !== 0) m.regs[wb.d.rd] = c.WBSel === 'mem' ? wb.memValue : wb.result;
      if (wb.d.def.cls === 'system') {
        const fault = environmentCall(m, wb.d.name);
        if (fault) {
          m.halted = true;
          m.error = fault;
        }
        if (m.halted) p.done = true;
      }
      m.steps++;
      p.committed++;
      rec.committed = wb.seq;
    }
  }
  if (p.done) {
    for (const s of [p.exmem, p.idex, p.ifid]) if (s) markSquashed(p, s.seq);
    p.memwb = p.exmem = p.idex = p.ifid = null;
    pushRecord(p, rec);
    return rec;
  }

  // MEM.
  const mem = p.exmem;
  rec.stages.MEM = mem?.seq ?? null;
  let newMemwb: Slot | null = null;
  if (mem) {
    newMemwb = { ...mem };
    if (!mem.error && mem.d) {
      const cls = mem.d.def.cls;
      if (cls === 'load' || cls === 'store') {
        const size = mem.d.name.endsWith('b') || mem.d.name === 'lbu' ? 1 : mem.d.name.endsWith('h') || mem.d.name === 'lhu' ? 2 : 4;
        const addr = mem.result >>> 0;
        if (addr % size !== 0) newMemwb.error = `misaligned ${mem.d.name} at 0x${addr.toString(16)}: a ${size}-byte access needs an address divisible by ${size}`;
        else if (addr + size > MEMORY_SIZE) newMemwb.error = `${mem.d.name} at 0x${addr.toString(16)}, outside the ${MEMORY_SIZE / 1024} KiB memory`;
        else if (cls === 'load') newMemwb.memValue = load(m.mem, addr, size, mem.d.name !== 'lbu' && mem.d.name !== 'lhu')!;
        else storeValue(m.mem, addr, size, mem.rs2Value);
      }
    }
  }

  // EX, with forwarding from the old EX/MEM and MEM/WB registers.
  const ex = p.idex;
  rec.stages.EX = ex?.seq ?? null;
  let newExmem: Slot | null = null;
  let redirect: number | null = null;
  if (ex) {
    newExmem = { ...ex };
    if (!ex.error && ex.d) {
      const d = ex.d;
      const forward = (r: number, value: number, operand: 'rs1' | 'rs2'): number => {
        if (!p.options.forwarding || r === 0) return value;
        if (mem && writes(mem) === r && mem.d && CONTROL_TABLE[mem.d.def.cls].WBSel !== 'mem') {
          rec.forwards.push({ operand, from: 'EX/MEM', reg: r });
          return mem.result;
        }
        if (wb && writes(wb) === r && wb.d) {
          rec.forwards.push({ operand, from: 'MEM/WB', reg: r });
          return CONTROL_TABLE[wb.d.def.cls].WBSel === 'mem' ? wb.memValue : wb.result;
        }
        return value;
      };
      const srcs = sources(d);
      const a = srcs.includes(d.rs1) && d.def.cls !== 'system' ? forward(d.rs1, ex.rs1Value, 'rs1') : ex.rs1Value;
      const b = d.def.cls === 'op' || d.def.cls === 'branch' || d.def.cls === 'store' ? forward(d.rs2, ex.rs2Value, 'rs2') : ex.rs2Value;
      const c = CONTROL_TABLE[d.def.cls];
      const imm = immValue(d);
      const aluA = c.ASel === 'rs1' ? a : c.ASel === 'pc' ? ex.pc : 0;
      const aluB = c.BSel === 'rs2' ? b : imm;
      const result = Number(BigInt.asIntN(32, alu(aluOpFor(d), BigInt(aluA >>> 0), BigInt(aluB >>> 0), 32).result));
      newExmem.rs1Value = a;
      newExmem.rs2Value = b;
      newExmem.result = c.WBSel === 'pc4' ? (ex.pc + 4) | 0 : result;
      let target = (ex.pc + 4) | 0;
      if (d.def.cls === 'branch' && branchTaken(d.name, a, b)) target = (ex.pc + imm) | 0;
      else if (d.def.cls === 'jal') target = result;
      else if (d.def.cls === 'jalr') target = result & ~1;
      if (target !== ((ex.pc + 4) | 0)) redirect = target;
    }
  }

  // ID: hazard detection, then register read (after this cycle's write-back).
  const id = p.ifid;
  rec.stages.ID = id?.seq ?? null;
  let stall = false;
  if (id && id.d && !id.error) {
    const srcs = sources(id.d).filter((r) => r !== 0);
    if (p.options.forwarding) {
      // Load-use: the load in EX now has its value only after MEM.
      if (ex && ex.d && ex.d.def.cls === 'load' && !ex.error && srcs.includes(writes(ex))) stall = true;
      // Environment calls read a0 and a7 at WB, so they need nothing forwarded.
    } else {
      for (const older of [ex, mem]) if (older && writes(older) !== 0 && srcs.includes(writes(older))) stall = true;
    }
    if (id.d.def.cls === 'system') stall = false;
  }
  let newIdex: Slot | null = null;
  if (id && !stall) {
    newIdex = { ...id };
    if (id.d) {
      newIdex.rs1Value = m.regs[id.d.rs1];
      newIdex.rs2Value = m.regs[id.d.rs2];
    }
  }

  // IF.
  let newIfid: Slot | null = id;
  if (!stall) {
    const pc = p.fetchPc;
    const seq = p.nextSeq++;
    let word = 0;
    let error: string | null = null;
    if (pc % 4 !== 0 || pc < 0 || pc + 4 > m.mem.length) error = `the PC (0x${(pc >>> 0).toString(16)}) is outside memory or misaligned`;
    else word = load(m.mem, pc, 4, false)! >>> 0;
    const d = error ? null : decode(word);
    if (!error && !d) error = `the word at 0x${pc.toString(16)} is not an instruction${pc >= m.textEnd ? ': the program ran past its last instruction' : ''}`;
    newIfid = { seq, pc, word, d, rs1Value: 0, rs2Value: 0, result: 0, memValue: 0, error };
    rec.stages.IF = seq;
    p.fetched.push({ seq, pc, text: d ? disassemble(word, pc) : '??', squashed: false });
    if (p.fetched.length > MAX_HISTORY) p.fetched.shift();
    p.fetchPc = (pc + 4) | 0;
  } else {
    rec.stalled = true;
    p.stalls++;
    // The stalled instruction stays in ID and nothing new is fetched.
    rec.stages.ID = id?.seq ?? null;
  }

  // A wrong guess in EX flushes the two younger instructions.
  if (redirect !== null) {
    for (const s of [newIdex === null && stall ? null : newIdex, newIfid]) {
      if (s) {
        rec.flushed.push(s.seq);
        markSquashed(p, s.seq);
      }
    }
    newIdex = null;
    newIfid = null;
    p.fetchPc = redirect;
    p.flushes++;
  }

  p.memwb = newMemwb;
  p.exmem = newExmem;
  p.idex = stall ? null : newIdex;
  p.ifid = newIfid;
  pushRecord(p, rec);
  return rec;
}

function markSquashed(p: PipelineState, seq: number) {
  const f = p.fetched.find((x) => x.seq === seq);
  if (f) f.squashed = true;
}

function pushRecord(p: PipelineState, rec: CycleRecord) {
  p.cycles.push(rec);
  if (p.cycles.length > MAX_HISTORY) p.cycles.shift();
}

/** The environment call at WB, reading a0 and a7 from the (now up-to-date) register file. Returns an error message or null. */
function environmentCall(m: Machine, name: string): string | null {
  if (name === 'ebreak') {
    m.halted = true;
    return null;
  }
  const a0 = m.regs[10];
  let printed = '';
  switch (m.regs[17]) {
    case 1:
      printed = String(a0);
      break;
    case 11:
      printed = String.fromCodePoint(a0 & 0xff);
      break;
    case 4: {
      const bytes: number[] = [];
      let a = a0 >>> 0;
      for (; a < m.mem.length && m.mem[a] !== 0 && bytes.length < 400; a++) bytes.push(m.mem[a]);
      if (a >= m.mem.length || bytes.length >= 400) return `no string ends at 0x${(a0 >>> 0).toString(16)}`;
      printed = new TextDecoder().decode(new Uint8Array(bytes));
      break;
    }
    case 10:
      m.halted = true;
      m.exitCode = 0;
      break;
    case 93:
      m.halted = true;
      m.exitCode = a0;
      break;
    default:
      return `ecall with a7 = ${m.regs[17]}: this machine knows 1 (print integer), 4 (print string), 11 (print character), 10 and 93 (exit)`;
  }
  if (printed) m.output = (m.output + printed).slice(-MAX_OUTPUT);
  return null;
}

/** Run until done or `maxCycles`. */
export function runPipeline(p: PipelineState, maxCycles = 400_000): { cycles: number; done: boolean } {
  let n = 0;
  while (!p.done && n < maxCycles) {
    pipelineStep(p);
    n++;
  }
  return { cycles: n, done: p.done };
}

/** Cycles per instruction so far. */
export const cpi = (p: PipelineState) => (p.committed ? p.cycle / p.committed : 0);

/**
 * One instruction on the single-cycle datapath, split into the phases a textbook names: fetch,
 * decode (with register read and immediate generation), execute, memory access, write-back and
 * the PC update. In a single-cycle processor these all happen within one clock period, one after
 * another as signals flow through the gates; splitting them shows the order and which wires each
 * phase uses. Each phase carries a register-transfer description, such as "Reg[rd] ← ALU result".
 */
import { assemble } from './assembler';
import { createMachine, step, type StepRecord } from './cpu';
import { activeWires, type DatapathWire } from './datapath';
import { ABI_NAMES } from './riscv-isa';

export type PhaseId = 'fetch' | 'decode' | 'execute' | 'memory' | 'writeback' | 'pc';

interface Phase {
  id: PhaseId;
  title: string;
  /** Register-transfer lines, e.g. "instruction ← Mem[PC]". */
  rtl: string[];
  /** What happened, with the values. */
  detail: string;
  /** The datapath wires this phase uses (a subset of the instruction's). */
  wires: Set<DatapathWire>;
  /** False when the instruction does nothing in this phase. */
  active: boolean;
}

const WIRES_OF: Record<PhaseId, readonly DatapathWire[]> = {
  fetch: ['pc-imem', 'pc-add4'],
  decode: ['imem-ctrl', 'imem-regs', 'imem-imm'],
  execute: ['rs1-amux', 'pc-amux', 'rs2-bmux', 'imm-bmux', 'amux-alu', 'bmux-alu', 'pc-tadd', 'imm-tadd', 'alu-taken'],
  memory: ['alu-dmem', 'rs2-dmem'],
  writeback: ['alu-wb', 'dmem-wb', 'add4-wb', 'wb-regs'],
  pc: ['add4-pcmux', 'tadd-pcmux', 'alu-pcmux', 'pcmux-pc'],
};

const hex = (v: number) => `0x${(v >>> 0).toString(16)}`;
const reg = (k: number) => `${ABI_NAMES[k]}`;

/** The phases of one executed instruction. Empty for a record with no instruction. */
export function instructionPhases(r: StepRecord | null): Phase[] {
  if (!r || !r.decoded || !r.control) return [];
  const all = activeWires(r);
  const d = r.decoded;
  const c = r.control;
  const cls = d.def.cls;
  const wires = (id: PhaseId) => new Set(WIRES_OF[id].filter((w) => all.has(w)));
  const phases: Phase[] = [];

  phases.push({
    id: 'fetch',
    title: 'Fetch',
    rtl: ['instruction ← Mem[PC]', 'PC + 4 computed'],
    detail: `The PC holds ${hex(r.pc)}. Instruction memory returns the word there, 0x${(r.word >>> 0).toString(16).padStart(8, '0')}, while an adder computes PC + 4 = ${hex(r.pcPlus4)}.`,
    wires: wires('fetch'),
    active: true,
  });

  const reads: string[] = [];
  if (c.ASel === 'rs1' && cls !== 'system' && cls !== 'lui') reads.push(`${reg(d.rs1)} = ${r.rs1Value}`);
  if (c.BSel === 'rs2' || cls === 'store') reads.push(`${reg(d.rs2)} = ${r.rs2Value}`);
  const decodeRtl = ['control ← CONTROL_TABLE[opcode]'];
  if (reads.length) decodeRtl.push(`read ${reads.map((s) => s.split(' =')[0]).join(', ')}`);
  if (c.ImmSel !== '-') decodeRtl.push(`imm ← ${c.ImmSel}-type immediate`);
  phases.push({
    id: 'decode',
    title: 'Decode',
    rtl: decodeRtl,
    detail:
      `The opcode ${(d.word & 0x7f).toString(2).padStart(7, '0')} selects the ${cls} row of the control table.` +
      (reads.length ? ` The register file reads ${reads.join(' and ')}.` : '') +
      (c.ImmSel !== '-' ? ` The immediate generator assembles the ${c.ImmSel}-type immediate ${r.imm}.` : ''),
    wires: wires('decode'),
    active: true,
  });

  const aName = c.ASel === 'rs1' ? reg(d.rs1) : c.ASel === 'pc' ? 'PC' : '0';
  const bName = c.BSel === 'rs2' ? reg(d.rs2) : 'imm';
  let execDetail: string;
  let execRtl: string[];
  if (cls === 'system') {
    execRtl = ['(no ALU work)'];
    execDetail = d.name === 'ecall' ? 'ecall asks the environment for a service, chosen by the number in a7; the ALU has nothing to do.' : 'ebreak stops the machine; the ALU has nothing to do.';
  } else if (cls === 'branch') {
    execRtl = [`compare ${reg(d.rs1)} with ${reg(d.rs2)} (${r.aluOp})`, 'target ← PC + imm'];
    execDetail = `The ALU compares ${r.rs1Value} with ${r.rs2Value} for ${d.name}: the branch is ${r.taken ? 'taken' : 'not taken'}. A second adder computes the target PC + ${r.imm} = ${hex((r.pc + r.imm) | 0)}.`;
  } else {
    execRtl = [`ALU result ← ${aName} ${r.aluOp} ${bName}`];
    const purpose = cls === 'load' || cls === 'store' ? 'the memory address' : cls === 'jal' || cls === 'jalr' ? 'the jump target' : 'the result';
    execDetail = `The ALU's operation is ${r.aluOp}: ${r.aluA} and ${r.aluB} give ${r.aluResult}, ${purpose}.`;
  }
  phases.push({ id: 'execute', title: 'Execute', rtl: execRtl, detail: execDetail, wires: wires('execute'), active: cls !== 'system' });

  const memActive = cls === 'load' || cls === 'store';
  phases.push({
    id: 'memory',
    title: 'Memory',
    rtl: cls === 'load' ? ['loaded ← Mem[ALU result]'] : cls === 'store' ? [`Mem[ALU result] ← ${reg(d.rs2)}`] : ['(no memory access)'],
    detail:
      cls === 'load'
        ? `Data memory reads address ${hex(r.memAddress ?? 0)} and returns ${r.memValue ?? '?'}.`
        : cls === 'store'
          ? `Data memory writes ${r.store?.value ?? r.rs2Value} to address ${hex(r.memAddress ?? 0)}.`
          : 'This instruction does not touch data memory, so this phase does nothing.',
    wires: wires('memory'),
    active: memActive,
  });

  const wb = r.writeback;
  phases.push({
    id: 'writeback',
    title: 'Write back',
    rtl: wb ? [`${reg(wb.rd)} ← ${c.WBSel === 'mem' ? 'loaded' : c.WBSel === 'pc4' ? 'PC + 4' : 'ALU result'}`] : ['(no register written)'],
    detail: wb
      ? wb.rd === 0
        ? 'The result goes to x0, which always reads 0, so nothing changes.'
        : `${reg(wb.rd)} changes from ${wb.old} to ${wb.value}${c.WBSel === 'pc4' ? ', the return address' : ''}.`
      : 'This instruction writes no register.',
    wires: wires('writeback'),
    active: Boolean(wb),
  });

  const pcSource = cls === 'jal' || cls === 'jalr' ? 'ALU result' : cls === 'branch' && r.taken ? 'branch target' : 'PC + 4';
  phases.push({
    id: 'pc',
    title: 'Next PC',
    rtl: [`PC ← ${pcSource}`],
    detail: r.halted ? 'The machine has stopped, so the PC stays put.' : `At the clock edge the PC takes ${hex(r.nextPc)} (${pcSource}).`,
    wires: wires('pc'),
    active: true,
  });
  return phases;
}

/** Registers given to the single instructions in the phase and control-table demos. */
export const SETUP_REGISTERS: Record<string, number> = { t0: 0x2000, t1: 7, t2: 5, s0: 12 };

/**
 * Run one instruction on a machine whose registers are set up first (t0 = 0x2000 pointing at a
 * small data array, t1 = 7, t2 = 5, s0 = 12). Returns the record of that instruction, or the
 * assembler's first error.
 */
export function runSingle(instruction: string): { record: StepRecord | null; error: string | null } {
  const text = instruction.split('\n')[0].trim();
  if (!text) return { record: null, error: 'type an instruction' };
  if (/^[A-Za-z_.][\w.]*:/.test(text)) return { record: null, error: 'type one instruction without a label' };
  const setup = Object.entries(SETUP_REGISTERS).map(([r, v]) => `li ${r}, ${v}`);
  const lines = ['.data', 'arr: .word 40, 41, 42, 43', '.text', ...setup, 'j here', 'here:', text, 'li a7, 10', 'ecall'];
  const p = assemble(lines.join('\n'));
  const userLine = lines.indexOf(text) + 1;
  if (p.errors.length) {
    const e = p.errors.find((x) => x.line === userLine) ?? p.errors[0];
    return { record: null, error: e.message };
  }
  const entries = p.listing.filter((e) => e.line === userLine);
  if (entries.length !== 1) return { record: null, error: entries.length ? 'this is a pseudo-instruction that becomes more than one real instruction; try a single real one' : 'type an instruction' };
  const m2 = createMachine(p);
  let guard = 0;
  while (!m2.halted && m2.pc !== entries[0].address && guard++ < 50) step(m2);
  if (m2.pc !== entries[0].address) return { record: null, error: 'the setup did not reach the instruction' };
  return { record: step(m2), error: null };
}

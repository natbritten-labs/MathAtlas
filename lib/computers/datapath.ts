/**
 * Which wires of the single-cycle datapath an instruction uses, from the machine's step record.
 * The datapath has: a PC and a multiplexer choosing the next PC; an adder for PC + 4; a second
 * adder for branch targets (PC + immediate); instruction memory; the control unit; the register
 * file; the immediate generator; multiplexers choosing the ALU's two inputs; the ALU (which also
 * compares for branches); data memory; and the write-back multiplexer.
 */
import type { StepRecord } from './cpu';

export const DATAPATH_WIRES = [
  'pc-imem',
  'pc-add4',
  'pc-tadd',
  'imm-tadd',
  'add4-pcmux',
  'tadd-pcmux',
  'alu-pcmux',
  'alu-taken',
  'pcmux-pc',
  'imem-ctrl',
  'imem-regs',
  'imem-imm',
  'rs1-amux',
  'pc-amux',
  'rs2-bmux',
  'imm-bmux',
  'amux-alu',
  'bmux-alu',
  'alu-dmem',
  'rs2-dmem',
  'alu-wb',
  'dmem-wb',
  'add4-wb',
  'wb-regs',
] as const;

export type DatapathWire = (typeof DATAPATH_WIRES)[number];

export function activeWires(r: StepRecord | null): Set<DatapathWire> {
  const on = new Set<DatapathWire>();
  if (!r || !r.decoded || !r.control) return on;
  const c = r.control;
  const cls = r.decoded.def.cls;
  on.add('pc-imem');
  on.add('pc-add4');
  on.add('imem-ctrl');
  on.add('imem-regs');
  on.add('pcmux-pc');
  if (c.ImmSel !== '-') on.add('imem-imm');
  if (cls !== 'system') {
    if (c.ASel === 'rs1') on.add('rs1-amux');
    if (c.ASel === 'pc') on.add('pc-amux');
    if (c.BSel === 'rs2') on.add('rs2-bmux');
    else on.add('imm-bmux');
    on.add('amux-alu');
    on.add('bmux-alu');
  }
  if (cls === 'load' || cls === 'store') on.add('alu-dmem');
  if (cls === 'store') on.add('rs2-dmem');
  if (c.RegWrite) {
    on.add('wb-regs');
    if (c.WBSel === 'alu') on.add('alu-wb');
    if (c.WBSel === 'mem') on.add('dmem-wb');
    if (c.WBSel === 'pc4') on.add('add4-wb');
  }
  if (cls === 'branch') {
    on.add('pc-tadd');
    on.add('imm-tadd');
    on.add('alu-taken');
  }
  if (r.halted && !r.error && cls === 'system') return on;
  if (cls === 'jal' || cls === 'jalr') on.add('alu-pcmux');
  else if (cls === 'branch' && r.taken) on.add('tadd-pcmux');
  else on.add('add4-pcmux');
  return on;
}

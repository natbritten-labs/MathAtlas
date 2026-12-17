/**
 * The subset of RISC-V RV32I used in this module: its instruction formats, encoding, decoding and
 * disassembly, following "The RISC-V Instruction Set Manual, Volume I: Unprivileged ISA"
 * (RV32I Base Integer Instruction Set, version 2.1; chapter 2 for the formats, chapter 37 / the
 * "RV32/64G Instruction Set Listings" table for the opcode and funct fields).
 *
 * Supported: LUI, AUIPC, JAL, JALR, the six branches, LB/LH/LW/LBU/LHU, SB/SH/SW, the nine
 * register–immediate operations, the ten register–register operations, ECALL and EBREAK. Left
 * out: FENCE and the CSR instructions, which a single program on a simple machine never needs.
 */

export type Format = 'R' | 'I' | 'S' | 'B' | 'U' | 'J';

export type InstrClass = 'op' | 'op-imm' | 'load' | 'store' | 'branch' | 'jal' | 'jalr' | 'lui' | 'auipc' | 'system';

export interface InstrDef {
  name: string;
  format: Format;
  cls: InstrClass;
  opcode: number;
  funct3?: number;
  funct7?: number;
}

export const OPCODES: Record<InstrClass, number> = {
  lui: 0b0110111,
  auipc: 0b0010111,
  jal: 0b1101111,
  jalr: 0b1100111,
  branch: 0b1100011,
  load: 0b0000011,
  store: 0b0100011,
  'op-imm': 0b0010011,
  op: 0b0110011,
  system: 0b1110011,
};

const def = (name: string, cls: InstrClass, format: Format, funct3?: number, funct7?: number): InstrDef => ({ name, cls, format, opcode: OPCODES[cls], funct3, funct7 });

export const INSTRUCTIONS: readonly InstrDef[] = [
  def('lui', 'lui', 'U'),
  def('auipc', 'auipc', 'U'),
  def('jal', 'jal', 'J'),
  def('jalr', 'jalr', 'I', 0b000),
  def('beq', 'branch', 'B', 0b000),
  def('bne', 'branch', 'B', 0b001),
  def('blt', 'branch', 'B', 0b100),
  def('bge', 'branch', 'B', 0b101),
  def('bltu', 'branch', 'B', 0b110),
  def('bgeu', 'branch', 'B', 0b111),
  def('lb', 'load', 'I', 0b000),
  def('lh', 'load', 'I', 0b001),
  def('lw', 'load', 'I', 0b010),
  def('lbu', 'load', 'I', 0b100),
  def('lhu', 'load', 'I', 0b101),
  def('sb', 'store', 'S', 0b000),
  def('sh', 'store', 'S', 0b001),
  def('sw', 'store', 'S', 0b010),
  def('addi', 'op-imm', 'I', 0b000),
  def('slti', 'op-imm', 'I', 0b010),
  def('sltiu', 'op-imm', 'I', 0b011),
  def('xori', 'op-imm', 'I', 0b100),
  def('ori', 'op-imm', 'I', 0b110),
  def('andi', 'op-imm', 'I', 0b111),
  def('slli', 'op-imm', 'I', 0b001, 0b0000000),
  def('srli', 'op-imm', 'I', 0b101, 0b0000000),
  def('srai', 'op-imm', 'I', 0b101, 0b0100000),
  def('add', 'op', 'R', 0b000, 0b0000000),
  def('sub', 'op', 'R', 0b000, 0b0100000),
  def('sll', 'op', 'R', 0b001, 0b0000000),
  def('slt', 'op', 'R', 0b010, 0b0000000),
  def('sltu', 'op', 'R', 0b011, 0b0000000),
  def('xor', 'op', 'R', 0b100, 0b0000000),
  def('srl', 'op', 'R', 0b101, 0b0000000),
  def('sra', 'op', 'R', 0b101, 0b0100000),
  def('or', 'op', 'R', 0b110, 0b0000000),
  def('and', 'op', 'R', 0b111, 0b0000000),
  def('ecall', 'system', 'I', 0b000),
  def('ebreak', 'system', 'I', 0b000),
];

export const BY_NAME = new Map(INSTRUCTIONS.map((d) => [d.name, d]));

/** ABI register names, x0 to x31. */
export const ABI_NAMES = [
  'zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2',
  's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5',
  'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7',
  's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6',
] as const;

/** Register number for "x5", "t0", "fp", …; null if not a register. */
export function regNumber(name: string): number | null {
  const n = name.trim().toLowerCase();
  const m = /^x(\d{1,2})$/.exec(n);
  if (m) {
    const k = Number(m[1]);
    return k < 32 ? k : null;
  }
  if (n === 'fp') return 8;
  const k = (ABI_NAMES as readonly string[]).indexOf(n);
  return k >= 0 ? k : null;
}

export interface Instr {
  name: string;
  rd?: number;
  rs1?: number;
  rs2?: number;
  /** The immediate as a signed value (for U-type, the 20-bit upper value, 0 to 0xFFFFF). */
  imm?: number;
}

export interface Decoded extends Required<Instr> {
  word: number;
  def: InstrDef;
}

/** Sign-extend the low `bits` bits of v. */
export const signExtend = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);

/** Immediate ranges each format can encode. */
export function immRange(d: InstrDef): [number, number] {
  if (d.cls === 'op-imm' && (d.name === 'slli' || d.name === 'srli' || d.name === 'srai')) return [0, 31];
  switch (d.format) {
    case 'I':
    case 'S':
      return [-2048, 2047];
    case 'B':
      return [-4096, 4094];
    case 'J':
      return [-1048576, 1048574];
    case 'U':
      return [0, 0xfffff];
    default:
      return [0, 0];
  }
}

/** Encode an instruction as a 32-bit word (unsigned). Throws on an out-of-range field. */
export function encode(ins: Instr): number {
  const d = BY_NAME.get(ins.name);
  if (!d) throw new Error(`unknown instruction ${ins.name}`);
  const rd = ins.rd ?? 0;
  const rs1 = ins.rs1 ?? 0;
  const rs2 = ins.rs2 ?? 0;
  const imm = ins.imm ?? 0;
  for (const r of [rd, rs1, rs2]) if (!Number.isInteger(r) || r < 0 || r > 31) throw new Error('register out of range');
  if (d.cls !== 'system' && d.cls !== 'op') {
    const [lo, hi] = immRange(d);
    if (!Number.isInteger(imm) || imm < lo || imm > hi) throw new Error(`immediate ${imm} out of range ${lo} to ${hi}`);
    if ((d.format === 'B' || d.format === 'J') && imm % 2 !== 0) throw new Error('branch and jump offsets must be even');
  }
  let w: number;
  switch (d.format) {
    case 'R':
      w = (d.funct7! << 25) | (rs2 << 20) | (rs1 << 15) | (d.funct3! << 12) | (rd << 7) | d.opcode;
      break;
    case 'I':
      if (d.name === 'ecall') w = 0x00000073;
      else if (d.name === 'ebreak') w = 0x00100073;
      else if (d.funct7 !== undefined) w = (d.funct7 << 25) | ((imm & 0x1f) << 20) | (rs1 << 15) | (d.funct3! << 12) | (rd << 7) | d.opcode;
      else w = ((imm & 0xfff) << 20) | (rs1 << 15) | (d.funct3! << 12) | (rd << 7) | d.opcode;
      break;
    case 'S':
      w = (((imm >> 5) & 0x7f) << 25) | (rs2 << 20) | (rs1 << 15) | (d.funct3! << 12) | ((imm & 0x1f) << 7) | d.opcode;
      break;
    case 'B':
      w =
        (((imm >> 12) & 1) << 31) |
        (((imm >> 5) & 0x3f) << 25) |
        (rs2 << 20) |
        (rs1 << 15) |
        (d.funct3! << 12) |
        (((imm >> 1) & 0xf) << 8) |
        (((imm >> 11) & 1) << 7) |
        d.opcode;
      break;
    case 'U':
      w = ((imm & 0xfffff) << 12) | (rd << 7) | d.opcode;
      break;
    case 'J':
      w = (((imm >> 20) & 1) << 31) | (((imm >> 1) & 0x3ff) << 21) | (((imm >> 11) & 1) << 20) | (((imm >> 12) & 0xff) << 12) | (rd << 7) | d.opcode;
      break;
  }
  return w >>> 0;
}

/** Decode a 32-bit word, or null if it is not an instruction of the subset. */
export function decode(word: number): Decoded | null {
  const w = word >>> 0;
  const opcode = w & 0x7f;
  const rd = (w >>> 7) & 0x1f;
  const funct3 = (w >>> 12) & 0x7;
  const rs1 = (w >>> 15) & 0x1f;
  const rs2 = (w >>> 20) & 0x1f;
  const funct7 = (w >>> 25) & 0x7f;
  const cls = (Object.keys(OPCODES) as InstrClass[]).find((c) => OPCODES[c] === opcode);
  if (!cls) return null;
  const out = (d: InstrDef, f: Partial<Instr>): Decoded => ({ word: w, def: d, name: d.name, rd: f.rd ?? 0, rs1: f.rs1 ?? 0, rs2: f.rs2 ?? 0, imm: f.imm ?? 0 });
  const iImm = signExtend(w >>> 20, 12);
  switch (cls) {
    case 'lui':
    case 'auipc':
      return out(BY_NAME.get(cls)!, { rd, imm: w >>> 12 });
    case 'jal': {
      const imm = signExtend((((w >>> 31) & 1) << 20) | (((w >>> 12) & 0xff) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 0x3ff) << 1), 21);
      return out(BY_NAME.get('jal')!, { rd, imm });
    }
    case 'jalr':
      return funct3 === 0 ? out(BY_NAME.get('jalr')!, { rd, rs1, imm: iImm }) : null;
    case 'branch': {
      const d = INSTRUCTIONS.find((x) => x.cls === 'branch' && x.funct3 === funct3);
      if (!d) return null;
      const imm = signExtend((((w >>> 31) & 1) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 0x3f) << 5) | (((w >>> 8) & 0xf) << 1), 13);
      return out(d, { rs1, rs2, imm });
    }
    case 'load': {
      const d = INSTRUCTIONS.find((x) => x.cls === 'load' && x.funct3 === funct3);
      return d ? out(d, { rd, rs1, imm: iImm }) : null;
    }
    case 'store': {
      const d = INSTRUCTIONS.find((x) => x.cls === 'store' && x.funct3 === funct3);
      if (!d) return null;
      const imm = signExtend((funct7 << 5) | rd, 12);
      return out(d, { rs1, rs2, imm });
    }
    case 'op-imm': {
      if (funct3 === 0b001 || funct3 === 0b101) {
        const d = INSTRUCTIONS.find((x) => x.cls === 'op-imm' && x.funct3 === funct3 && x.funct7 === funct7);
        return d ? out(d, { rd, rs1, imm: rs2 }) : null;
      }
      const d = INSTRUCTIONS.find((x) => x.cls === 'op-imm' && x.funct3 === funct3 && x.funct7 === undefined);
      return d ? out(d, { rd, rs1, imm: iImm }) : null;
    }
    case 'op': {
      const d = INSTRUCTIONS.find((x) => x.cls === 'op' && x.funct3 === funct3 && x.funct7 === funct7);
      return d ? out(d, { rd, rs1, rs2 }) : null;
    }
    case 'system':
      if (w === 0x00000073) return out(BY_NAME.get('ecall')!, {});
      if (w === 0x00100073) return out(BY_NAME.get('ebreak')!, {});
      return null;
  }
}

/** A register's name for display. */
export const regName = (k: number, abi = true) => (abi ? ABI_NAMES[k] : `x${k}`);

/**
 * Disassemble a word as assembly text. Branch and jump targets are shown as absolute addresses
 * when `pc` is given, otherwise as offsets.
 */
export function disassemble(word: number, pc?: number, abi = true): string {
  const d = decode(word);
  if (!d) return `.word 0x${(word >>> 0).toString(16).padStart(8, '0')}`;
  const r = (k: number) => regName(k, abi);
  const target = (off: number) => (pc === undefined ? String(off) : `0x${((pc + off) >>> 0).toString(16)}`);
  switch (d.def.cls) {
    case 'lui':
    case 'auipc':
      return `${d.name} ${r(d.rd)}, 0x${d.imm.toString(16)}`;
    case 'jal':
      return `jal ${r(d.rd)}, ${target(d.imm)}`;
    case 'jalr':
      return `jalr ${r(d.rd)}, ${d.imm}(${r(d.rs1)})`;
    case 'branch':
      return `${d.name} ${r(d.rs1)}, ${r(d.rs2)}, ${target(d.imm)}`;
    case 'load':
      return `${d.name} ${r(d.rd)}, ${d.imm}(${r(d.rs1)})`;
    case 'store':
      return `${d.name} ${r(d.rs2)}, ${d.imm}(${r(d.rs1)})`;
    case 'op-imm':
      return `${d.name} ${r(d.rd)}, ${r(d.rs1)}, ${d.imm}`;
    case 'op':
      return `${d.name} ${r(d.rd)}, ${r(d.rs1)}, ${r(d.rs2)}`;
    case 'system':
      return d.name;
  }
}

/** One field of an encoded instruction, for colouring the bits. */
export interface Field {
  name: 'opcode' | 'rd' | 'funct3' | 'rs1' | 'rs2' | 'funct7' | 'imm';
  /** Bit positions, high and low inclusive. */
  hi: number;
  lo: number;
  value: number;
  /** For immediate pieces: which immediate bits these are, e.g. "imm[11:5]". */
  label: string;
}

/** The fields of a word in the given format, from bit 31 down to bit 0. */
export function fields(word: number, format: Format): Field[] {
  const w = word >>> 0;
  const f = (name: Field['name'], hi: number, lo: number, label: string = name): Field => ({ name, hi, lo, value: (w >>> lo) & ((1 << (hi - lo + 1)) - 1), label });
  switch (format) {
    case 'R':
      return [f('funct7', 31, 25), f('rs2', 24, 20), f('rs1', 19, 15), f('funct3', 14, 12), f('rd', 11, 7), f('opcode', 6, 0)];
    case 'I':
      return [f('imm', 31, 20, 'imm[11:0]'), f('rs1', 19, 15), f('funct3', 14, 12), f('rd', 11, 7), f('opcode', 6, 0)];
    case 'S':
      return [f('imm', 31, 25, 'imm[11:5]'), f('rs2', 24, 20), f('rs1', 19, 15), f('funct3', 14, 12), f('imm', 11, 7, 'imm[4:0]'), f('opcode', 6, 0)];
    case 'B':
      return [
        f('imm', 31, 31, 'imm[12]'),
        f('imm', 30, 25, 'imm[10:5]'),
        f('rs2', 24, 20),
        f('rs1', 19, 15),
        f('funct3', 14, 12),
        f('imm', 11, 8, 'imm[4:1]'),
        f('imm', 7, 7, 'imm[11]'),
        f('opcode', 6, 0),
      ];
    case 'U':
      return [f('imm', 31, 12, 'imm[31:12]'), f('rd', 11, 7), f('opcode', 6, 0)];
    case 'J':
      return [f('imm', 31, 31, 'imm[20]'), f('imm', 30, 21, 'imm[10:1]'), f('imm', 20, 20, 'imm[11]'), f('imm', 19, 12, 'imm[19:12]'), f('rd', 11, 7), f('opcode', 6, 0)];
  }
}

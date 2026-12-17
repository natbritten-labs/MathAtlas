/**
 * A two-pass assembler for the RV32I subset in riscv-isa.ts, with the common pseudo-instructions
 * and a few data directives. It never throws: every problem becomes an error with its line number.
 *
 * Memory layout (see MEMORY_LAYOUT): code from address 0, data from DATA_BASE, and the stack
 * pointer starting at the top of memory and growing down.
 *
 * Syntax: one instruction per line, `label:` before any line, comments after `#`. Registers by
 * number (x10) or ABI name (a0). Immediates in decimal, hex (0x1F), binary (0b101) or a character
 * ('A'). Loads and stores use offset(register). Directives: .text, .data, .word, .half, .byte,
 * .space, .align, .asciz/.string. Pseudo-instructions: nop, li, la, mv, not, neg, seqz, snez,
 * sltz, sgtz, j, jr, jal label, jalr rs, call, ret, beqz, bnez, blez, bgez, bltz, bgtz, bgt, ble,
 * bgtu, bleu.
 */
import { BY_NAME, encode, immRange, regNumber, signExtend, type Instr } from './riscv-isa';

export const MEMORY_SIZE = 0x10000;
export const TEXT_BASE = 0x0;
export const DATA_BASE = 0x2000;
export const STACK_TOP = MEMORY_SIZE;
export const MEMORY_LAYOUT = { size: MEMORY_SIZE, text: TEXT_BASE, data: DATA_BASE, stackTop: STACK_TOP } as const;

const MAX_LINES = 4000;
const MAX_INSTRUCTIONS = (DATA_BASE - TEXT_BASE) / 4;

export interface AsmError {
  line: number;
  message: string;
}

export interface ListingEntry {
  address: number;
  word: number;
  /** 1-based source line. */
  line: number;
  source: string;
  /** For an expanded pseudo-instruction, which real instruction this is ("1 of 2"). */
  part?: [number, number];
}

export interface Program {
  /** Instruction words in address order from TEXT_BASE. */
  text: number[];
  /** Initial data bytes from DATA_BASE. */
  data: number[];
  labels: Map<string, number>;
  listing: ListingEntry[];
  errors: AsmError[];
  /** Address → listing entry, for highlighting the running line. */
  byAddress: Map<number, ListingEntry>;
}

type Operand = string;

interface Stmt {
  line: number;
  source: string;
  op: string;
  args: Operand[];
  section: 'text' | 'data';
  address: number;
  size: number;
}

/** Parse an integer literal; null if malformed. */
export function parseImmediate(text: string): number | null {
  const t = text.trim();
  const ch = /^'(\\?.)'$/.exec(t);
  if (ch) {
    const c = ch[1];
    const esc: Record<string, number> = { '\\n': 10, '\\t': 9, '\\0': 0, "\\'": 39, '\\\\': 92 };
    if (c.length === 2) return esc[c] ?? null;
    return c.codePointAt(0)!;
  }
  const m = /^([+-]?)(0x[0-9a-f_]+|0b[01_]+|\d[\d_]*)$/i.exec(t);
  if (!m) return null;
  const body = m[2].replace(/_/g, '').toLowerCase();
  const v = body.startsWith('0x') ? parseInt(body.slice(2), 16) : body.startsWith('0b') ? parseInt(body.slice(2), 2) : parseInt(body, 10);
  if (!Number.isFinite(v) || v > 0xffffffff) return null;
  return m[1] === '-' ? -v : v;
}

/** Split operands on commas, keeping string literals intact. */
function splitArgs(s: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' && s[i - 1] !== '\\') inStr = !inStr;
    if (c === ',' && !inStr) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Remove a trailing comment, ignoring # inside strings and character literals. */
function stripComment(line: string): string {
  let inStr = false;
  let inChar = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && !inChar && line[i - 1] !== '\\') inStr = !inStr;
    else if (c === "'" && !inStr && line[i - 1] !== '\\') inChar = !inChar;
    else if (!inStr && !inChar && (c === '#' || c === ';' || (c === '/' && line[i + 1] === '/'))) return line.slice(0, i);
  }
  return line;
}

function parseString(arg: string): number[] | null {
  const m = /^"((?:[^"\\]|\\.)*)"$/.exec(arg.trim());
  if (!m) return null;
  const out: number[] = [];
  const s = m[1];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') {
      const e = s[++i];
      out.push(e === 'n' ? 10 : e === 't' ? 9 : e === '0' ? 0 : e.charCodeAt(0));
    } else {
      for (const b of new TextEncoder().encode(s[i])) out.push(b);
    }
  }
  return out;
}

/** How many real instructions a pseudo-instruction (or instruction) expands to. */
function instrSize(op: string, args: Operand[]): number {
  if (op === 'la') return 2;
  if (op === 'li') {
    const v = args[1] !== undefined ? parseImmediate(args[1]) : null;
    if (v === null) return 1;
    const s = signExtend(v | 0, 32);
    return s >= -2048 && s <= 2047 ? 1 : (s & 0xfff) === 0 ? 1 : 2;
  }
  return 1;
}

const DIRECTIVES = new Set(['.text', '.data', '.word', '.half', '.byte', '.space', '.align', '.asciz', '.string', '.globl', '.global', '.section']);

const PSEUDO = new Set(['nop', 'li', 'la', 'mv', 'not', 'neg', 'seqz', 'snez', 'sltz', 'sgtz', 'j', 'jr', 'call', 'ret', 'beqz', 'bnez', 'blez', 'bgez', 'bltz', 'bgtz', 'bgt', 'ble', 'bgtu', 'bleu']);

export function assemble(source: string): Program {
  const errors: AsmError[] = [];
  const labels = new Map<string, number>();
  const stmts: Stmt[] = [];
  const lines = source.split(/\r?\n/);
  if (lines.length > MAX_LINES) {
    return { text: [], data: [], labels, listing: [], errors: [{ line: MAX_LINES, message: `keep the program under ${MAX_LINES} lines` }], byAddress: new Map() };
  }
  let section: 'text' | 'data' = 'text';
  let pc = TEXT_BASE;
  let dp = DATA_BASE;
  const err = (line: number, message: string) => errors.push({ line, message });

  // Pass 1: labels and sizes.
  lines.forEach((raw, idx) => {
    const line = idx + 1;
    let text = stripComment(raw).trim();
    for (;;) {
      const m = /^([A-Za-z_.$][\w.$]*)\s*:/.exec(text);
      if (!m) break;
      const name = m[1];
      if (labels.has(name)) err(line, `label “${name}” is defined twice`);
      else if (regNumber(name) !== null) err(line, `“${name}” is a register name, so it cannot be a label`);
      else labels.set(name, section === 'text' ? pc : dp);
      text = text.slice(m[0].length).trim();
    }
    if (!text) return;
    const sp = text.search(/\s/);
    const op = (sp < 0 ? text : text.slice(0, sp)).toLowerCase();
    const args = sp < 0 ? [] : splitArgs(text.slice(sp + 1));
    if (op.startsWith('.')) {
      if (!DIRECTIVES.has(op)) {
        err(line, `unknown directive ${op}`);
        return;
      }
      if (op === '.text') section = 'text';
      else if (op === '.data') section = 'data';
      else if (op === '.section') section = args[0] === '.data' ? 'data' : 'text';
      else if (op === '.globl' || op === '.global') return;
      else {
        if (section !== 'data') {
          err(line, `put ${op} in the .data section`);
          return;
        }
        let size = 0;
        if (op === '.word') size = 4 * args.length;
        else if (op === '.half') size = 2 * args.length;
        else if (op === '.byte') size = args.length;
        else if (op === '.space') {
          const n = parseImmediate(args[0] ?? '');
          if (n === null || n < 0 || n > 0x4000) {
            err(line, '.space needs a size from 0 to 16384');
            return;
          }
          size = n;
        } else if (op === '.align') {
          const n = parseImmediate(args[0] ?? '');
          if (n === null || n < 0 || n > 4) {
            err(line, '.align needs a power of two from 0 to 4');
            return;
          }
          const a = 1 << n;
          size = (a - (dp % a)) % a;
        } else {
          const bytes = parseString(args[0] ?? '');
          if (!bytes || args.length !== 1) {
            err(line, `${op} needs one string in double quotes`);
            return;
          }
          size = bytes.length + 1;
        }
        stmts.push({ line, source: raw.trim(), op, args, section: 'data', address: dp, size });
        dp += size;
        if (dp > STACK_TOP - 0x1000) err(line, 'the data section is too large');
      }
      return;
    }
    if (section === 'data') {
      err(line, `instructions go in the .text section; “${op}” is in .data`);
      return;
    }
    if (!BY_NAME.has(op) && !PSEUDO.has(op)) {
      err(line, `unknown instruction “${op}”`);
      return;
    }
    const size = instrSize(op, args);
    stmts.push({ line, source: raw.trim(), op, args, section: 'text', address: pc, size: size * 4 });
    pc += size * 4;
  });
  if (pc - TEXT_BASE > MAX_INSTRUCTIONS * 4) err(lines.length, `the program is longer than ${MAX_INSTRUCTIONS} instructions`);

  // Pass 2: encode.
  const text: number[] = [];
  const data: number[] = [];
  const listing: ListingEntry[] = [];
  for (const s of stmts) {
    if (s.section === 'data') {
      encodeData(s, data, labels, err);
      continue;
    }
    let instrs: Instr[] | null;
    try {
      instrs = expand(s, labels);
    } catch (e) {
      err(s.line, (e as Error).message);
      instrs = null;
    }
    const n = s.size / 4;
    if (!instrs || instrs.length !== n) {
      for (let k = 0; k < n; k++) text.push(0);
      continue;
    }
    instrs.forEach((ins, k) => {
      let word = 0;
      try {
        word = encode(ins);
      } catch (e) {
        err(s.line, (e as Error).message);
      }
      text.push(word);
      listing.push({ address: s.address + 4 * k, word, line: s.line, source: s.source, part: n > 1 ? [k + 1, n] : undefined });
    });
  }
  errors.sort((a, b) => a.line - b.line);
  const byAddress = new Map(listing.map((e) => [e.address, e]));
  return { text, data, labels, listing, errors, byAddress };
}

function encodeData(s: Stmt, data: number[], labels: Map<string, number>, err: (l: number, m: string) => void) {
  const at = s.address - DATA_BASE;
  while (data.length < at) data.push(0);
  const put = (v: number, bytes: number) => {
    for (let k = 0; k < bytes; k++) data.push((v >>> (8 * k)) & 0xff);
  };
  const value = (a: string) => {
    const v = parseImmediate(a);
    if (v !== null) return v;
    if (labels.has(a.trim())) return labels.get(a.trim())!;
    err(s.line, `“${a}” is not a number or label`);
    return 0;
  };
  switch (s.op) {
    case '.word':
      s.args.forEach((a) => put(value(a), 4));
      break;
    case '.half':
      s.args.forEach((a) => put(value(a), 2));
      break;
    case '.byte':
      s.args.forEach((a) => put(value(a), 1));
      break;
    case '.space':
    case '.align':
      for (let k = 0; k < s.size; k++) data.push(0);
      break;
    default: {
      const bytes = parseString(s.args[0])!;
      data.push(...bytes, 0);
    }
  }
}

function reg(a: Operand | undefined, what = 'register'): number {
  if (a === undefined) throw new Error(`missing ${what}`);
  const r = regNumber(a);
  if (r === null) throw new Error(`“${a}” is not a register`);
  return r;
}

function imm(a: Operand | undefined): number {
  if (a === undefined) throw new Error('missing immediate');
  const v = parseImmediate(a);
  if (v === null) throw new Error(`“${a}” is not a number`);
  return v;
}

/** A label (or number) used as a branch or jump target, as an offset from pc. */
function offset(a: Operand | undefined, pc: number, labels: Map<string, number>): number {
  if (a === undefined) throw new Error('missing target');
  const t = a.trim();
  if (labels.has(t)) return labels.get(t)! - pc;
  const v = parseImmediate(t);
  if (v !== null) return v;
  throw new Error(`label “${t}” is not defined`);
}

/** "8(sp)" or "(sp)" → [offset, register]. */
function memOperand(a: Operand | undefined): [number, number] {
  if (a === undefined) throw new Error('missing memory operand, such as 8(sp)');
  const m = /^(.*)\(\s*([\w]+)\s*\)$/.exec(a.trim());
  if (!m) throw new Error(`“${a}” should look like offset(register), such as 8(sp)`);
  const off = m[1].trim() === '' ? 0 : imm(m[1]);
  return [off, reg(m[2])];
}

function expect(args: Operand[], n: number, form: string) {
  if (args.length !== n) throw new Error(`expected ${form}`);
}

/** Expand one statement into real instructions. */
function expand(s: Stmt, labels: Map<string, number>): Instr[] {
  const { op, args, address: pc } = s;
  const d = BY_NAME.get(op);
  if (d) {
    switch (d.cls) {
      case 'op':
        expect(args, 3, `${op} rd, rs1, rs2`);
        return [{ name: op, rd: reg(args[0]), rs1: reg(args[1]), rs2: reg(args[2]) }];
      case 'op-imm': {
        expect(args, 3, `${op} rd, rs1, immediate`);
        const v = imm(args[2]);
        const [lo, hi] = immRange(d);
        if (v < lo || v > hi) throw new Error(`${op} takes an immediate from ${lo} to ${hi}; use li to load larger numbers into a register`);
        return [{ name: op, rd: reg(args[0]), rs1: reg(args[1]), imm: v }];
      }
      case 'load': {
        expect(args, 2, `${op} rd, offset(rs1)`);
        const [o, r] = memOperand(args[1]);
        return [{ name: op, rd: reg(args[0]), rs1: r, imm: o }];
      }
      case 'store': {
        expect(args, 2, `${op} rs2, offset(rs1)`);
        const [o, r] = memOperand(args[1]);
        return [{ name: op, rs2: reg(args[0]), rs1: r, imm: o }];
      }
      case 'branch':
        expect(args, 3, `${op} rs1, rs2, label`);
        return [{ name: op, rs1: reg(args[0]), rs2: reg(args[1]), imm: checkedBranch(offset(args[2], pc, labels)) }];
      case 'jal':
        if (args.length === 1) return [{ name: 'jal', rd: 1, imm: checkedJump(offset(args[0], pc, labels)) }];
        expect(args, 2, 'jal rd, label');
        return [{ name: 'jal', rd: reg(args[0]), imm: checkedJump(offset(args[1], pc, labels)) }];
      case 'jalr':
        if (args.length === 1) return [{ name: 'jalr', rd: 1, rs1: reg(args[0]), imm: 0 }];
        if (args.length === 2) {
          const [o, r] = memOperand(args[1]);
          return [{ name: 'jalr', rd: reg(args[0]), rs1: r, imm: o }];
        }
        expect(args, 3, 'jalr rd, rs1, offset');
        return [{ name: 'jalr', rd: reg(args[0]), rs1: reg(args[1]), imm: imm(args[2]) }];
      case 'lui':
      case 'auipc': {
        expect(args, 2, `${op} rd, immediate`);
        const v = imm(args[1]);
        if (v < 0 || v > 0xfffff) throw new Error(`${op} takes a 20-bit immediate, 0 to 0xFFFFF`);
        return [{ name: op, rd: reg(args[0]), imm: v }];
      }
      case 'system':
        expect(args, 0, op);
        return [{ name: op }];
    }
  }
  const zero = 0;
  switch (op) {
    case 'nop':
      expect(args, 0, 'nop');
      return [{ name: 'addi', rd: 0, rs1: 0, imm: 0 }];
    case 'li': {
      expect(args, 2, 'li rd, number');
      const rd = reg(args[0]);
      const raw = imm(args[1]);
      if (raw < -2147483648 || raw > 0xffffffff) throw new Error('li takes a 32-bit number');
      const v = raw | 0;
      if (v >= -2048 && v <= 2047) return [{ name: 'addi', rd, rs1: zero, imm: v }];
      const lo = signExtend(v & 0xfff, 12);
      const hi = ((v - lo) >>> 12) & 0xfffff;
      if (lo === 0) return [{ name: 'lui', rd, imm: hi }];
      return [
        { name: 'lui', rd, imm: hi },
        { name: 'addi', rd, rs1: rd, imm: lo },
      ];
    }
    case 'la': {
      expect(args, 2, 'la rd, label');
      const rd = reg(args[0]);
      const t = args[1].trim();
      if (!labels.has(t)) throw new Error(`label “${t}” is not defined`);
      const off = labels.get(t)! - pc;
      const lo = signExtend(off & 0xfff, 12);
      const hi = ((off - lo) >>> 12) & 0xfffff;
      return [
        { name: 'auipc', rd, imm: hi },
        { name: 'addi', rd, rs1: rd, imm: lo },
      ];
    }
    case 'mv':
      expect(args, 2, 'mv rd, rs');
      return [{ name: 'addi', rd: reg(args[0]), rs1: reg(args[1]), imm: 0 }];
    case 'not':
      expect(args, 2, 'not rd, rs');
      return [{ name: 'xori', rd: reg(args[0]), rs1: reg(args[1]), imm: -1 }];
    case 'neg':
      expect(args, 2, 'neg rd, rs');
      return [{ name: 'sub', rd: reg(args[0]), rs1: zero, rs2: reg(args[1]) }];
    case 'seqz':
      expect(args, 2, 'seqz rd, rs');
      return [{ name: 'sltiu', rd: reg(args[0]), rs1: reg(args[1]), imm: 1 }];
    case 'snez':
      expect(args, 2, 'snez rd, rs');
      return [{ name: 'sltu', rd: reg(args[0]), rs1: zero, rs2: reg(args[1]) }];
    case 'sltz':
      expect(args, 2, 'sltz rd, rs');
      return [{ name: 'slt', rd: reg(args[0]), rs1: reg(args[1]), rs2: zero }];
    case 'sgtz':
      expect(args, 2, 'sgtz rd, rs');
      return [{ name: 'slt', rd: reg(args[0]), rs1: zero, rs2: reg(args[1]) }];
    case 'j':
      expect(args, 1, 'j label');
      return [{ name: 'jal', rd: 0, imm: checkedJump(offset(args[0], pc, labels)) }];
    case 'jr':
      expect(args, 1, 'jr rs');
      return [{ name: 'jalr', rd: 0, rs1: reg(args[0]), imm: 0 }];
    case 'call':
      expect(args, 1, 'call label');
      return [{ name: 'jal', rd: 1, imm: checkedJump(offset(args[0], pc, labels)) }];
    case 'ret':
      expect(args, 0, 'ret');
      return [{ name: 'jalr', rd: 0, rs1: 1, imm: 0 }];
    case 'beqz':
    case 'bnez':
    case 'blez':
    case 'bgez':
    case 'bltz':
    case 'bgtz': {
      expect(args, 2, `${op} rs, label`);
      const r = reg(args[0]);
      const o = checkedBranch(offset(args[1], pc, labels));
      const map: Record<string, Instr> = {
        beqz: { name: 'beq', rs1: r, rs2: zero },
        bnez: { name: 'bne', rs1: r, rs2: zero },
        blez: { name: 'bge', rs1: zero, rs2: r },
        bgez: { name: 'bge', rs1: r, rs2: zero },
        bltz: { name: 'blt', rs1: r, rs2: zero },
        bgtz: { name: 'blt', rs1: zero, rs2: r },
      };
      return [{ ...map[op], imm: o }];
    }
    case 'bgt':
    case 'ble':
    case 'bgtu':
    case 'bleu': {
      expect(args, 3, `${op} rs1, rs2, label`);
      const a = reg(args[0]);
      const b = reg(args[1]);
      const o = checkedBranch(offset(args[2], pc, labels));
      const name = op === 'bgt' ? 'blt' : op === 'ble' ? 'bge' : op === 'bgtu' ? 'bltu' : 'bgeu';
      return [{ name, rs1: b, rs2: a, imm: o }];
    }
  }
  throw new Error(`unknown instruction “${op}”`);
}

function checkedBranch(o: number) {
  if (o % 2 !== 0) throw new Error('branch target must be an even offset');
  if (o < -4096 || o > 4094) throw new Error('branch target is too far away (±4 KiB)');
  return o;
}

function checkedJump(o: number) {
  if (o % 2 !== 0) throw new Error('jump target must be an even offset');
  if (o < -1048576 || o > 1048574) throw new Error('jump target is too far away (±1 MiB)');
  return o;
}

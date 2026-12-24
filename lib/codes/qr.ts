import { GF256 } from './gf';
import { rsChecks, rsDecode, type RsResult } from './reed-solomon';

/**
 * QR Code (Model 2) symbols, versions 1 to 10, written from the rules of ISO/IEC 18004: numeric,
 * alphanumeric and byte segments, all four error correction levels, all eight masks, format and version
 * information, and Reed–Solomon blocks. The decoder starts from a grid of modules rather than a photo:
 * finding and squaring up the symbol is a separate job that it does not attempt.
 *
 * QR Code is a registered trademark of DENSO WAVE INCORPORATED in Japan and in other countries.
 */

export const LEVELS = ['L', 'M', 'Q', 'H'] as const;
export type Level = (typeof LEVELS)[number];
export type Mode = 'numeric' | 'alphanumeric' | 'byte';
export const MAX_VERSION = 10;

const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const CHECKS: Record<Level, readonly number[]> = {
  L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
  M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
  Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
  H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28],
};
const BLOCKS: Record<Level, readonly number[]> = {
  L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
  M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
  Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
  H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8],
};
const ALIGNMENT = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
/** The two format bits for each level. */
const LEVEL_BITS: Record<Level, number> = { L: 1, M: 0, Q: 3, H: 2 };
const ALPHANUMERIC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
/** Check codewords the standard keeps back in the smallest symbols, to make a wrong answer less likely. */
const HELD_BACK: Partial<Record<string, number>> = { '1L': 3, '1M': 2, '1Q': 1, '1H': 1, '2L': 2, '3L': 1 };

export const sizeOf = (version: number): number => 17 + 4 * version;

export interface BlockPlan {
  /** Data codewords in each block; the shorter blocks come first. */
  data: number[];
  checks: number;
  total: number;
  dataTotal: number;
  /** Wrong codewords each block may repair under the standard's rule. */
  repairs: number;
  heldBack: number;
}

export function blockPlan(version: number, level: Level): BlockPlan {
  const total = TOTAL[version - 1];
  const checks = CHECKS[level][version - 1];
  const blocks = BLOCKS[level][version - 1];
  const dataTotal = total - checks * blocks;
  const short = Math.floor(dataTotal / blocks);
  const long = dataTotal - short * blocks;
  const heldBack = HELD_BACK[`${version}${level}`] ?? 0;
  return {
    data: Array.from({ length: blocks }, (_, i) => (i < blocks - long ? short : short + 1)),
    checks, total, dataTotal, heldBack,
    repairs: Math.floor((checks - heldBack) / 2),
  };
}

export function modeFor(text: string): Mode {
  if (/^\d+$/.test(text)) return 'numeric';
  return text !== '' && [...text].every((c) => ALPHANUMERIC.includes(c)) ? 'alphanumeric' : 'byte';
}

const MODE_BITS: Record<Mode, number> = { numeric: 1, alphanumeric: 2, byte: 4 };
const countBits = (mode: Mode, version: number): number =>
  version <= 9 ? { numeric: 10, alphanumeric: 9, byte: 8 }[mode] : { numeric: 12, alphanumeric: 11, byte: 16 }[mode];

function pushBits(out: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i--) out.push((value >> i) & 1);
}

function payload(text: string, mode: Mode): { bits: number[]; count: number } {
  const bits: number[] = [];
  if (mode === 'numeric') {
    for (let i = 0; i < text.length; i += 3) {
      const part = text.slice(i, i + 3);
      pushBits(bits, Number(part), 1 + 3 * part.length);
    }
    return { bits, count: text.length };
  }
  if (mode === 'alphanumeric') {
    for (let i = 0; i < text.length; i += 2) {
      const a = ALPHANUMERIC.indexOf(text[i]);
      if (i + 1 < text.length) pushBits(bits, a * 45 + ALPHANUMERIC.indexOf(text[i + 1]), 11);
      else pushBits(bits, a, 6);
    }
    return { bits, count: text.length };
  }
  const bytes = new TextEncoder().encode(text);
  for (const b of bytes) pushBits(bits, b, 8);
  return { bits, count: bytes.length };
}

/** Smallest version that holds the text at this level, or null when version 10 is too small. */
export function versionFor(text: string, level: Level): number | null {
  const mode = modeFor(text);
  const { bits } = payload(text, mode);
  for (let v = 1; v <= MAX_VERSION; v++) if (4 + countBits(mode, v) + bits.length <= 8 * blockPlan(v, level).dataTotal) return v;
  return null;
}

/** The message as data codewords: mode, length, payload, terminator, then the pad bytes 236 and 17. */
export function dataCodewords(text: string, version: number, level: Level): number[] {
  const mode = modeFor(text);
  const { bits: body, count } = payload(text, mode);
  const capacity = 8 * blockPlan(version, level).dataTotal;
  const bits: number[] = [];
  pushBits(bits, MODE_BITS[mode], 4);
  pushBits(bits, count, countBits(mode, version));
  bits.push(...body);
  if (bits.length > capacity) throw new Error('text too long for this version');
  for (let i = 0; i < 4 && bits.length < capacity; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; out.length < capacity / 8; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/** For each codeword in the order it is laid down: which block it belongs to and its index there. */
export function interleaving(version: number, level: Level): { block: number; index: number }[] {
  const plan = blockPlan(version, level);
  const out: { block: number; index: number }[] = [];
  const longest = Math.max(...plan.data);
  for (let i = 0; i < longest; i++) plan.data.forEach((k, block) => i < k && out.push({ block, index: i }));
  for (let i = 0; i < plan.checks; i++) plan.data.forEach((k, block) => out.push({ block, index: k + i }));
  return out;
}

/** BCH(15,5) format word for a level and mask, with the standard's fixed XOR pattern applied. */
export function formatWord(level: Level, mask: number): number {
  const data = (LEVEL_BITS[level] << 3) | mask;
  let r = data << 10;
  for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10);
  return ((data << 10) | r) ^ 0x5412;
}

function versionWord(version: number): number {
  let r = version << 12;
  for (let i = 17; i >= 12; i--) if ((r >> i) & 1) r ^= 0x1f25 << (i - 12);
  return (version << 12) | r;
}

/** What each module is for. */
export type Part = 'finder' | 'timing' | 'alignment' | 'format' | 'version' | 'data';

export interface Layout {
  version: number;
  size: number;
  part: Part[];
  /** Fixed colour of each function module, −1 where the module varies. */
  fixed: number[];
  /** Module index of every data bit, in placement order. */
  path: number[];
  /** Codeword number for each module, −1 outside the data area and for leftover bits. */
  codeword: number[];
  /** The two copies of the 15 format bits, bit 14 first. */
  formatA: number[];
  formatB: number[];
}

const layouts = new Map<number, Layout>();

export function layoutOf(version: number): Layout {
  const known = layouts.get(version);
  if (known) return known;
  const size = sizeOf(version);
  const part = new Array<Part>(size * size).fill('data');
  const fixed = new Array<number>(size * size).fill(-1);
  const at = (row: number, col: number) => row * size + col;
  const set = (row: number, col: number, p: Part, dark: number) => {
    if (row < 0 || col < 0 || row >= size || col >= size) return;
    part[at(row, col)] = p;
    fixed[at(row, col)] = dark;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, 'timing', (i + 1) % 2);
    set(i, 6, 'timing', (i + 1) % 2);
  }
  for (const [r0, c0] of [[3, 3], [3, size - 4], [size - 4, 3]])
    for (let dr = -4; dr <= 4; dr++)
      for (let dc = -4; dc <= 4; dc++) {
        const ring = Math.max(Math.abs(dr), Math.abs(dc));
        set(r0 + dr, c0 + dc, 'finder', ring === 2 || ring === 4 ? 0 : 1);
      }
  const centres = ALIGNMENT[version - 1];
  for (const r of centres)
    for (const c of centres) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, 'alignment', Math.max(Math.abs(dr), Math.abs(dc)) === 1 ? 0 : 1);
    }
  const formatA: number[] = [];
  const formatB: number[] = [];
  for (let i = 0; i <= 5; i++) formatA.push(at(8, i));
  formatA.push(at(8, 7), at(8, 8), at(7, 8));
  for (let i = 5; i >= 0; i--) formatA.push(at(i, 8));
  for (let i = 0; i < 7; i++) formatB.push(at(size - 1 - i, 8));
  for (let i = 0; i < 8; i++) formatB.push(at(8, size - 8 + i));
  for (const m of [...formatA, ...formatB]) {
    part[m] = 'format';
    fixed[m] = -1;
  }
  set(size - 8, 8, 'format', 1);
  if (version >= 7) {
    const w = versionWord(version);
    for (let i = 0; i < 18; i++) {
      const bit = (w >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      set(a, b, 'version', bit);
      set(b, a, 'version', bit);
    }
  }
  const path: number[] = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let v = 0; v < size; v++)
      for (let j = 0; j < 2; j++) {
        const m = at(upward ? size - 1 - v : v, right - j);
        if (part[m] === 'data') path.push(m);
      }
  }
  const codeword = new Array<number>(size * size).fill(-1);
  path.forEach((m, i) => {
    if (i < TOTAL[version - 1] * 8) codeword[m] = i >> 3;
  });
  const layout: Layout = { version, size, part, fixed, path, codeword, formatA, formatB };
  layouts.set(version, layout);
  return layout;
}

/** Whether mask number `mask` inverts the module at this row and column. */
export function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

export interface Penalty {
  runs: number;
  squares: number;
  lookalikes: number;
  balance: number;
  total: number;
}

/** The standard's four penalty rules, used to choose the mask that is easiest to scan. */
export function penalty(modules: readonly number[], size: number): Penalty {
  let runs = 0;
  let squares = 0;
  let lookalikes = 0;
  const lines: number[][] = [];
  for (let i = 0; i < size; i++) {
    lines.push(Array.from({ length: size }, (_, j) => modules[i * size + j]), Array.from({ length: size }, (_, j) => modules[j * size + i]));
  }
  for (const line of lines) {
    let run = 1;
    for (let j = 1; j <= size; j++) {
      if (j < size && line[j] === line[j - 1]) run++;
      else {
        if (run >= 5) runs += run - 2;
        run = 1;
      }
    }
    const s = line.join('');
    for (let j = 0; j + 11 <= size; j++) {
      const w = s.slice(j, j + 11);
      if (w === '10111010000' || w === '00001011101') lookalikes += 40;
    }
  }
  for (let r = 0; r + 1 < size; r++)
    for (let c = 0; c + 1 < size; c++) {
      const v = modules[r * size + c];
      if (v === modules[r * size + c + 1] && v === modules[(r + 1) * size + c] && v === modules[(r + 1) * size + c + 1]) squares += 3;
    }
  const dark = modules.reduce((a, b) => a + b, 0);
  const balance = 10 * Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5);
  return { runs, squares, lookalikes, balance, total: runs + squares + lookalikes + balance };
}

export interface QrCode {
  text: string;
  mode: Mode;
  version: number;
  level: Level;
  mask: number;
  size: number;
  /** 1 is dark. Row by row. */
  modules: number[];
  /** Codewords as laid down, interleaved. */
  codewords: number[];
  /** Penalty score for each of the eight masks. */
  penalties: Penalty[];
}

function draw(version: number, level: Level, mask: number, codewords: readonly number[]): number[] {
  const { size, fixed, path, formatA, formatB } = layoutOf(version);
  const modules = fixed.map((v) => (v < 0 ? 0 : v));
  path.forEach((m, i) => {
    const bit = i >> 3 < codewords.length ? (codewords[i >> 3] >> (7 - (i & 7))) & 1 : 0;
    modules[m] = bit ^ (maskBit(mask, Math.floor(m / size), m % size) ? 1 : 0);
  });
  const f = formatWord(level, mask);
  for (let i = 0; i < 15; i++) modules[formatA[i]] = modules[formatB[i]] = (f >> (14 - i)) & 1;
  return modules;
}

export interface EncodeOptions {
  level: Level;
  /** Forced mask; the lowest-penalty mask when absent. */
  mask?: number;
  /** Use at least this version. */
  minVersion?: number;
}

/** Encode text, or return null when it does not fit in version 10 at this level. */
export function encodeQr(text: string, { level, mask, minVersion = 1 }: EncodeOptions): QrCode | null {
  const needed = versionFor(text, level);
  if (needed === null) return null;
  const version = Math.min(MAX_VERSION, Math.max(needed, minVersion));
  const plan = blockPlan(version, level);
  const data = dataCodewords(text, version, level);
  const blocks: number[][] = [];
  let from = 0;
  for (const k of plan.data) {
    const part = data.slice(from, from + k);
    blocks.push([...part, ...rsChecks(GF256, part, plan.checks)]);
    from += k;
  }
  const codewords = interleaving(version, level).map(({ block, index }) => blocks[block][index]);
  const drawn = Array.from({ length: 8 }, (_, m) => draw(version, level, m, codewords));
  const penalties = drawn.map((d) => penalty(d, sizeOf(version)));
  let best = 0;
  penalties.forEach((p, i) => p.total < penalties[best].total && (best = i));
  const chosen = mask ?? best;
  return { text, mode: modeFor(text), version, level, mask: chosen, size: sizeOf(version), modules: drawn[chosen], codewords, penalties };
}

export interface BlockReport {
  result: RsResult;
  /** Codewords in the block, and how many of them are data. */
  length: number;
  data: number;
  /** Known-bad codewords (erasures) handed to the block. */
  erased: number;
}

export interface QrReading {
  ok: boolean;
  text: string | null;
  /** Why reading stopped, in words. */
  problem: string | null;
  version: number;
  format: { level: Level; mask: number; distance: number } | null;
  blocks: BlockReport[];
}

/** Read the format information: the nearest of the 32 valid words to either copy, if within 3 bits. */
export function readFormat(modules: readonly number[], version: number): { level: Level; mask: number; distance: number } | null {
  const { formatA, formatB } = layoutOf(version);
  let best: { level: Level; mask: number; distance: number } | null = null;
  for (const copy of [formatA, formatB]) {
    const seen = copy.reduce((v, m) => (v << 1) | modules[m], 0);
    for (const level of LEVELS)
      for (let mask = 0; mask < 8; mask++) {
        let x = seen ^ formatWord(level, mask);
        let distance = 0;
        for (; x; x &= x - 1) distance++;
        if (!best || distance < best.distance) best = { level, mask, distance };
      }
  }
  return best && best.distance <= 3 ? best : null;
}

function parseText(data: readonly number[], version: number): string {
  let at = 0;
  const take = (n: number) => {
    if (at + n > data.length * 8) throw new Error('the message ends in the middle of a character');
    let v = 0;
    for (let i = 0; i < n; i++, at++) v = v * 2 + ((data[at >> 3] >> (7 - (at & 7))) & 1);
    return v;
  };
  let text = '';
  while (data.length * 8 - at >= 4) {
    const bits = take(4);
    if (bits === 0) break;
    const mode = (Object.keys(MODE_BITS) as Mode[]).find((m) => MODE_BITS[m] === bits);
    if (!mode) throw new Error('the message starts with an unknown kind of text');
    let count = take(countBits(mode, version));
    if (mode === 'numeric') {
      for (; count > 0; count -= 3) {
        const digits = Math.min(3, count);
        const v = take(1 + 3 * digits);
        if (v >= 10 ** digits) throw new Error('a group of digits is out of range');
        text += String(v).padStart(digits, '0');
      }
    } else if (mode === 'alphanumeric') {
      for (; count > 0; count -= 2) {
        const v = take(count > 1 ? 11 : 6);
        if (v >= (count > 1 ? 2025 : 45)) throw new Error('a pair of characters is out of range');
        text += count > 1 ? ALPHANUMERIC[Math.floor(v / 45)] + ALPHANUMERIC[v % 45] : ALPHANUMERIC[v];
      }
    } else {
      const bytes = Uint8Array.from({ length: count }, () => take(8));
      try {
        text += new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        text += Array.from(bytes, (b) => String.fromCharCode(b)).join('');
      }
    }
  }
  return text;
}

/**
 * Read a grid of modules. `erasedModules`, when given, marks modules known to be unreadable: every
 * codeword touching one becomes an erasure, which costs half as much to repair as an unknown error.
 */
export function decodeQr(modules: readonly number[], erasedModules?: ReadonlySet<number>): QrReading {
  const size = Math.sqrt(modules.length);
  const version = (size - 17) / 4;
  if (!Number.isInteger(version) || version < 1 || version > MAX_VERSION) throw new Error('not a grid this reader handles');
  const format = readFormat(modules, version);
  if (!format) return { ok: false, text: null, problem: 'the format information is unreadable', version, format: null, blocks: [] };
  const { path } = layoutOf(version);
  const plan = blockPlan(version, format.level);
  const words = new Array<number>(plan.total).fill(0);
  const erasedWords = new Set<number>();
  for (let i = 0; i < plan.total * 8; i++) {
    const m = path[i];
    words[i >> 3] = (words[i >> 3] << 1) | (modules[m] ^ (maskBit(format.mask, Math.floor(m / size), m % size) ? 1 : 0));
    if (erasedModules?.has(m)) erasedWords.add(i >> 3);
  }
  const blocks: number[][] = plan.data.map((k) => new Array<number>(k + plan.checks).fill(0));
  const erased: number[][] = plan.data.map(() => []);
  interleaving(version, format.level).forEach(({ block, index }, i) => {
    blocks[block][index] = words[i];
    if (erasedWords.has(i)) erased[block].push(index);
  });
  const reports: BlockReport[] = blocks.map((word, b) => {
    let result = rsDecode(GF256, word, plan.checks, erased[b]);
    // The small symbols stop short of the code's full strength.
    const unknown = result.positions.length - erased[b].length;
    if (result.ok && result.positions.length > 0 && 2 * unknown + erased[b].length > plan.checks - plan.heldBack)
      result = { ...result, ok: false, reason: 'no consistent locations', word, changed: [] };
    return { result, length: word.length, data: plan.data[b], erased: erased[b].length };
  });
  const base = { version, format, blocks: reports };
  const bad = reports.filter((r) => !r.result.ok).length;
  if (bad > 0) return { ...base, ok: false, text: null, problem: reports.length === 1 ? 'the block is damaged beyond repair' : `${bad} of ${reports.length} blocks ${bad === 1 ? 'is' : 'are'} damaged beyond repair` };
  try {
    return { ...base, ok: true, text: parseText(reports.flatMap((r) => r.result.word.slice(0, r.data)), version), problem: null };
  } catch (e) {
    return { ...base, ok: false, text: null, problem: (e as Error).message };
  }
}

/** Modules in the three finder patterns that no longer have their proper colour. */
export function finderDamage(modules: readonly number[]): number {
  const { part, fixed } = layoutOf((Math.sqrt(modules.length) - 17) / 4);
  return part.reduce((n, p, i) => n + (p === 'finder' && modules[i] !== fixed[i] ? 1 : 0), 0);
}

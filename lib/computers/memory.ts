/**
 * Memory for the Memory lesson: a small RAM built from gates and flip-flops (an address decoder
 * choosing which register to write, and multiplexers choosing which to read), a model of DRAM
 * cells whose charge leaks away until refreshed, address-width arithmetic, and the memory map of
 * the module's RISC-V machine.
 */
import { CircuitBuilder, bus, busValue, readBus, resetState } from './circuits';
import { LogicSim, type Bit, type Circuit } from './logic';
import { DATA_BASE, MEMORY_SIZE, STACK_TOP, TEXT_BASE } from './assembler';
import { clockPulse } from './sequential';

// ── A RAM from registers ────────────────────────────────────────────────────

/**
 * A RAM of 2^addressBits words of `width` bits. Inputs: A0… (address), DI0… (data in), WE (write
 * enable), CLK. A decoder turns the address into one select line sel_k; word k's flip-flops
 * w{k}_{i} load DI on a rising edge when sel_k ∧ WE, and otherwise keep their value. Reading is
 * combinational: DO_i is the OR over k of sel_k ∧ w{k}_{i}, a multiplexer built from the same
 * decoder lines.
 */
function ram(addressBits: number, width: number): Circuit {
  const b = new CircuitBuilder();
  const words = 1 << addressBits;
  bus('A', addressBits).forEach((id) => b.input(id));
  bus('DI', width).forEach((id) => b.input(id));
  b.input('WE');
  b.input('CLK');
  const nots = bus('A', addressBits).map((id) => b.not(id, `n${id}`));
  for (let k = 0; k < words; k++) {
    const terms = bus('A', addressBits).map((id, j) => ((k >> j) & 1 ? id : nots[j]));
    if (terms.length === 1) b.gate('BUF', terms, `sel${k}`);
    else b.gate('AND', terms, `sel${k}`);
    const ld = b.and(`sel${k}`, 'WE', `ld${k}`);
    const nld = b.not(ld, `nld${k}`);
    for (let i = 0; i < width; i++) {
      const keep = b.and(`w${k}_${i}`, nld, `keep${k}_${i}`);
      const load = b.and(`DI${i}`, ld, `load${k}_${i}`);
      const d = b.or(keep, load, `d${k}_${i}`);
      b.dff(d, 'CLK', `w${k}_${i}`);
    }
  }
  for (let i = 0; i < width; i++) {
    const picks = Array.from({ length: words }, (_, k) => b.and(`sel${k}`, `w${k}_${i}`, `rd${k}_${i}`));
    b.output(`DO${i}`, b.gate('OR', picks, `or${i}`));
  }
  return b.build();
}

/** Flip-flop ids of word k. */
const wordBits = (k: number, width: number) => Array.from({ length: width }, (_, i) => `w${k}_${i}`);

/** A RAM simulator with every word cleared to zero, reading address 0. */
export function ramSim(addressBits: number, width: number): LogicSim {
  const sim = new LogicSim(ram(addressBits, width));
  const all: string[] = [];
  for (let k = 0; k < 1 << addressBits; k++) all.push(...wordBits(k, width));
  resetState(sim, all);
  sim.apply({ ...busValue('A', addressBits, 0), ...busValue('DI', width, 0), WE: 0, CLK: 0 });
  return sim;
}

/** Put an address on the RAM's address lines and let the read path settle. */
export function ramSelect(sim: LogicSim, addressBits: number, address: number) {
  sim.apply(busValue('A', addressBits, address));
}

/** Write a word: address and data on the lines, WE high, one clock pulse, WE low again. */
export function ramWrite(sim: LogicSim, addressBits: number, width: number, address: number, value: number) {
  sim.apply({ ...busValue('A', addressBits, address), ...busValue('DI', width, value), WE: 1 });
  clockPulse(sim);
  sim.apply({ WE: 0 });
}

/** The word on the data-out lines, or null while any bit is X. */
export const ramRead = (sim: LogicSim, width: number) => {
  const v = readBus((id) => sim.get(id), 'DO', width);
  return v === null ? null : Number(v);
};

/** The word stored at address k, read straight from its flip-flops. */
export function ramWord(sim: LogicSim, k: number, width: number): number | null {
  let v = 0;
  for (let i = 0; i < width; i++) {
    const b = sim.get(`w${k}_${i}`);
    if (b !== 0 && b !== 1) return null;
    v |= b << i;
  }
  return v;
}

/** Which select line is lit, or -1. */
export function ramSelected(sim: LogicSim, addressBits: number): number {
  for (let k = 0; k < 1 << addressBits; k++) if (sim.get(`sel${k}`) === 1) return k;
  return -1;
}

// ── DRAM cells ──────────────────────────────────────────────────────────────

/**
 * A DRAM cell stores a bit as charge on a tiny capacitor, which leaks away. Here the charge on a
 * cell written with 1 decays exponentially, V(t) = e^(−t/τ) of full charge, and a sense amplifier
 * reads 1 while V is above `threshold` (one half). Refreshing reads the cell and writes the value
 * back at full charge. The time constant is illustrative, not a measured value: real leakage
 * varies from cell to cell and grows with temperature.
 */
export const SENSE_THRESHOLD = 0.5;

/** Charge left after t time units, as a fraction of full. */
export const charge = (t: number, tau: number) => (tau > 0 ? Math.exp(-Math.max(0, t) / tau) : 0);

/** How long a full cell keeps reading as 1: τ · ln(1/threshold). */
export const retentionTime = (tau: number, threshold = SENSE_THRESHOLD) => tau * Math.log(1 / threshold);

interface DramCell {
  /** The bit the cell is meant to hold. */
  bit: Bit;
  /** The bit it now reads as (a 1 lost to leakage reads 0, for good). */
  reads: Bit;
  /** Time of the last write or refresh. */
  since: number;
}

export interface DramState {
  cells: DramCell[];
  /** Rows of the array; refresh visits one row at a time. */
  rows: number;
  time: number;
  /** Time of the next row refresh, and which row it is. */
  nextRefresh: number;
  nextRow: number;
  /** Cells whose 1 has decayed to 0. */
  lost: number;
}

export function dramCreate(bits: readonly Bit[], rows: number, refreshInterval: number): DramState {
  const r = Math.max(1, Math.min(rows, bits.length));
  return {
    cells: bits.map((bit) => ({ bit, reads: bit, since: 0 })),
    rows: r,
    time: 0,
    nextRefresh: refreshInterval / r,
    nextRow: 0,
    lost: 0,
  };
}

/** The cells of row r (cells are laid out row by row). */
export function dramRow(state: DramState, r: number): number[] {
  const per = Math.ceil(state.cells.length / state.rows);
  const out: number[] = [];
  for (let k = r * per; k < Math.min(state.cells.length, (r + 1) * per); k++) out.push(k);
  return out;
}

/**
 * Advance the DRAM by dt. Rows are refreshed one at a time, spread evenly so every row is
 * refreshed once per `refreshInterval` (Infinity: never). A cell whose charge fell below the
 * threshold before its refresh reads 0, and refreshing then writes back the 0.
 */
export function dramAdvance(state: DramState, dt: number, tau: number, refreshInterval: number): DramState {
  const end = state.time + Math.max(0, dt);
  const cells = state.cells.map((c) => ({ ...c }));
  let { nextRefresh, nextRow, lost } = state;
  const decay = (c: DramCell, t: number) => {
    if (c.reads === 1 && charge(t - c.since, tau) < SENSE_THRESHOLD) {
      c.reads = 0;
      if (c.bit === 1) lost++;
    }
  };
  const step = refreshInterval / state.rows;
  let guard = 0;
  while (Number.isFinite(step) && step > 0 && nextRefresh <= end && guard++ < 10_000) {
    const row = dramRow(state, nextRow);
    for (const k of row) {
      decay(cells[k], nextRefresh);
      cells[k].since = nextRefresh;
    }
    nextRow = (nextRow + 1) % state.rows;
    nextRefresh += step;
  }
  if (!Number.isFinite(step) || step <= 0) nextRefresh = Infinity;
  for (const c of cells) decay(c, end);
  return { ...state, cells, time: end, nextRefresh, nextRow, lost };
}

/** Charge on a cell now, as a fraction of full (0 for a cell reading 0). */
export const cellCharge = (state: DramState, k: number, tau: number) => {
  const c = state.cells[k];
  return c.reads === 1 ? charge(state.time - c.since, tau) : 0;
};

// ── Addresses ───────────────────────────────────────────────────────────────

/** Number of addressable locations with an n-bit address: 2ⁿ, as a bigint so n = 64 is exact. */
export const locations = (n: number) => BigInt(2) ** BigInt(Math.max(0, Math.floor(n)));

const UNITS = ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'] as const;

/** A byte count that is a power of two, in binary units: 2¹⁶ → "64 KiB". */
export function binarySize(bytes: bigint): string {
  const K = BigInt(1024);
  let u = 0;
  let v = bytes;
  while (u < UNITS.length - 1 && v >= K && v % K === BigInt(0)) {
    v /= K;
    u++;
  }
  return `${v.toLocaleString('en-US')} ${v === BigInt(1) && u === 0 ? 'byte' : UNITS[u]}`;
}

/** Bits needed to address `count` locations: ⌈log₂ count⌉. */
export function addressBitsFor(count: number): number {
  if (!(count > 1)) return 0;
  return Math.ceil(Math.log2(count) - 1e-12);
}

// ── The module machine's memory map ─────────────────────────────────────────

type Region = 'code' | 'data' | 'free' | 'stack' | 'outside';

interface RegionInfo {
  id: Region;
  name: string;
  start: number;
  end: number;
}

/**
 * The machine's 64 KiB: code from 0, data from 0x2000, and the stack, which starts at the top
 * (sp = 0x10000) and grows down. Where data ends and stack begins depends on the program: here
 * everything from 0x8000 up is drawn as stack space, purely as a picture.
 */
const STACK_REGION_START = 0x8000;

export const MEMORY_MAP: readonly RegionInfo[] = [
  { id: 'code', name: 'code', start: TEXT_BASE, end: DATA_BASE },
  { id: 'data', name: 'data', start: DATA_BASE, end: STACK_REGION_START },
  { id: 'stack', name: 'stack (grows down)', start: STACK_REGION_START, end: STACK_TOP },
];

/** The region an address falls in. */
export function regionOf(address: number): Region {
  if (!Number.isInteger(address) || address < 0 || address >= MEMORY_SIZE) return 'outside';
  return MEMORY_MAP.find((r) => address >= r.start && address < r.end)?.id ?? 'free';
}

/** Parse an address typed as hex (0x…), binary (0b…) or decimal; null if malformed or negative. */
export function parseAddress(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/_/g, '');
  let v: number;
  if (/^0x[0-9a-f]{1,8}$/.test(t)) v = parseInt(t.slice(2), 16);
  else if (/^0b[01]{1,32}$/.test(t)) v = parseInt(t.slice(2), 2);
  else if (/^\d{1,10}$/.test(t)) v = parseInt(t, 10);
  else return null;
  return Number.isSafeInteger(v) && v <= 0xffffffff ? v : null;
}

/**
 * Cyclic redundancy checks. The plain form (no reflection, zero start) shows the idea on bits; crc32 is the
 * version used by Ethernet, zip and PNG, with its bit-reversed register and inverted ends.
 */
export interface CrcStep {
  /** Place of the divisor's leading 1. */
  at: number;
  /** The working row after this subtraction. */
  row: number[];
}

/** Long division of the message (with r zeros appended) by the polynomial, one row for each subtraction. */
export function divide(message: readonly number[], divisor: readonly number[]): { start: number[]; steps: CrcStep[]; remainder: number[] } {
  const r = divisor.length - 1;
  const start = [...message, ...new Array<number>(r).fill(0)];
  const row = [...start];
  const steps: CrcStep[] = [];
  for (let i = 0; i < message.length; i++) {
    if (!row[i]) continue;
    for (let j = 0; j <= r; j++) row[i + j] ^= divisor[j];
    steps.push({ at: i, row: [...row] });
  }
  return { start, steps, remainder: row.slice(message.length) };
}

/** Remainder of a whole received word (message then checks); all zero means it passes. */
export function remainderOf(word: readonly number[], divisor: readonly number[]): number[] {
  const r = divisor.length - 1;
  const row = [...word];
  for (let i = 0; i + r < row.length; i++) if (row[i]) for (let j = 0; j <= r; j++) row[i + j] ^= divisor[j];
  return row.slice(-r);
}

export const withCrc = (message: readonly number[], divisor: readonly number[]): number[] => [...message, ...divide(message, divisor).remainder];

export const CRC_POLYNOMIALS = [
  { id: 'crc3', name: 'CRC-3', bits: '1011', use: 'x³ + x + 1, small enough to follow by hand' },
  { id: 'crc5', name: 'CRC-5', bits: '100101', use: 'x⁵ + x² + 1, used in USB token packets' },
  { id: 'crc8', name: 'CRC-8', bits: '100000111', use: 'x⁸ + x² + x + 1, used in ATM cell headers and SMBus' },
] as const;

/** Fraction of bursts of length L that a degree-r CRC misses (first and last bits of the burst wrong, the rest random). */
export function burstMissRate(length: number, r: number): number {
  if (length <= r) return 0;
  return length === r + 1 ? 2 ** -(r - 1) : 2 ** -r;
}

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: ArrayLike<number>): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Four bytes that, appended to `bytes`, make the CRC-32 come out as `target`. They always exist: running
 * the register backwards from the goal gives them directly.
 */
export function forgeSuffix(bytes: ArrayLike<number>, target: number): number[] {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  let want = (target ^ 0xffffffff) >>> 0;
  // Undo four steps: the top byte of each register value identifies the table row that made it.
  const rows: number[] = [];
  for (let i = 0; i < 4; i++) {
    const n = TABLE.findIndex((t) => t >>> 24 === want >>> 24);
    rows.unshift(n);
    want = ((want ^ TABLE[n]) << 8) >>> 0;
  }
  const out: number[] = [];
  for (const n of rows) {
    out.push((n ^ c) & 255);
    c = (TABLE[n] ^ (c >>> 8)) >>> 0;
  }
  return out;
}

/** The sum used in Internet packet headers: 16-bit words added with the carry brought round. */
export function internetChecksum(bytes: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    sum += (bytes[i] << 8) | (i + 1 < bytes.length ? bytes[i + 1] : 0);
    sum = (sum & 0xffff) + (sum >>> 16);
  }
  return ~sum & 0xffff;
}

export const hex = (v: number, digits: number): string => (v >>> 0).toString(16).toUpperCase().padStart(digits, '0');

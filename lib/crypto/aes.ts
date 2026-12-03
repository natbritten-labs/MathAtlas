/**
 * AES (FIPS 197), written for reading rather than speed, with a trace of every step.
 *
 * The state is 16 bytes in FIPS order: byte i sits in row i mod 4, column ⌊i/4⌋. Each round applies
 * SubBytes (the S-box: inversion in GF(2⁸) followed by an affine map), ShiftRows (row r turns left by
 * r), MixColumns (each column times a fixed polynomial over GF(2⁸)) and AddRoundKey; the last round
 * skips MixColumns. AES-128, -192 and -256 run 10, 12 and 14 rounds. The tests check the FIPS 197
 * examples (Appendix B and C.1–C.3).
 */

/** Multiply in GF(2⁸) modulo x⁸ + x⁴ + x³ + x + 1. */
export function gmul(a: number, b: number): number {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    const hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= 0x1b;
    b >>= 1;
  }
  return p;
}

/** Inverse in GF(2⁸) (0 maps to 0), by a²⁵⁴. */
export function ginv(a: number): number {
  if (a === 0) return 0;
  let r = 1;
  let base = a;
  let e = 254;
  while (e) {
    if (e & 1) r = gmul(r, base);
    base = gmul(base, base);
    e >>= 1;
  }
  return r;
}

function rotl8(x: number, s: number): number {
  return ((x << s) | (x >> (8 - s))) & 0xff;
}

/** The S-box built from its definition: b ↦ A·b⁻¹ + 0x63. */
export const SBOX: readonly number[] = Array.from({ length: 256 }, (_, i) => {
  const b = ginv(i);
  return b ^ rotl8(b, 1) ^ rotl8(b, 2) ^ rotl8(b, 3) ^ rotl8(b, 4) ^ 0x63;
});

export const INV_SBOX: readonly number[] = (() => {
  const inv = new Array<number>(256);
  SBOX.forEach((v, i) => (inv[v] = i));
  return inv;
})();

export type AesState = Uint8Array;

export function subBytes(s: AesState): AesState {
  return s.map((b) => SBOX[b]);
}

function invSubBytes(s: AesState): AesState {
  return s.map((b) => INV_SBOX[b]);
}

/** Row r moves left by r places. */
export function shiftRows(s: AesState): AesState {
  const out = new Uint8Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[4 * c + r] = s[4 * ((c + r) % 4) + r];
  return out;
}

function invShiftRows(s: AesState): AesState {
  const out = new Uint8Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[4 * ((c + r) % 4) + r] = s[4 * c + r];
  return out;
}

function mixWith(s: AesState, m: readonly number[]): AesState {
  const out = new Uint8Array(16);
  for (let c = 0; c < 4; c++) {
    const col = [s[4 * c], s[4 * c + 1], s[4 * c + 2], s[4 * c + 3]];
    for (let r = 0; r < 4; r++) {
      let v = 0;
      for (let k = 0; k < 4; k++) v ^= gmul(m[(k - r + 4) % 4], col[k]);
      out[4 * c + r] = v;
    }
  }
  return out;
}

/** Each column times 3x³ + x² + x + 2 modulo x⁴ + 1 (the circulant matrix [2 3 1 1]). */
export function mixColumns(s: AesState): AesState {
  return mixWith(s, [2, 3, 1, 1]);
}

function invMixColumns(s: AesState): AesState {
  return mixWith(s, [14, 11, 13, 9]);
}

export function addRoundKey(s: AesState, k: Uint8Array): AesState {
  return s.map((b, i) => b ^ k[i]);
}

/** The key schedule: Nr + 1 round keys of 16 bytes for a 16-, 24- or 32-byte key. */
export function expandKey(key: Uint8Array): Uint8Array[] {
  const nk = key.length / 4;
  if (![4, 6, 8].includes(nk)) throw new RangeError('AES keys are 16, 24 or 32 bytes');
  const nr = nk + 6;
  const words: number[][] = [];
  for (let i = 0; i < nk; i++) words.push([key[4 * i], key[4 * i + 1], key[4 * i + 2], key[4 * i + 3]]);
  let rcon = 1;
  for (let i = nk; i < 4 * (nr + 1); i++) {
    let t = words[i - 1].slice();
    if (i % nk === 0) {
      t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]];
      rcon = gmul(rcon, 2);
    } else if (nk > 6 && i % nk === 4) {
      t = t.map((b) => SBOX[b]);
    }
    words.push(words[i - nk].map((b, j) => b ^ t[j]));
  }
  const keys: Uint8Array[] = [];
  for (let r = 0; r <= nr; r++) keys.push(Uint8Array.from(words.slice(4 * r, 4 * r + 4).flat()));
  return keys;
}

export type AesStep = 'input' | 'SubBytes' | 'ShiftRows' | 'MixColumns' | 'AddRoundKey';

export interface AesTraceEntry {
  round: number;
  step: AesStep;
  state: AesState;
}

/** Encrypt one 16-byte block, recording the state after every step (round 0 is the first AddRoundKey). */
export function encryptBlockTrace(block: Uint8Array, key: Uint8Array | Uint8Array[]): AesTraceEntry[] {
  if (block.length !== 16) throw new RangeError('AES blocks are 16 bytes');
  const keys = Array.isArray(key) ? key : expandKey(key);
  const nr = keys.length - 1;
  const trace: AesTraceEntry[] = [{ round: 0, step: 'input', state: block.slice() }];
  let s = addRoundKey(block, keys[0]);
  trace.push({ round: 0, step: 'AddRoundKey', state: s });
  for (let r = 1; r <= nr; r++) {
    s = subBytes(s);
    trace.push({ round: r, step: 'SubBytes', state: s });
    s = shiftRows(s);
    trace.push({ round: r, step: 'ShiftRows', state: s });
    if (r < nr) {
      s = mixColumns(s);
      trace.push({ round: r, step: 'MixColumns', state: s });
    }
    s = addRoundKey(s, keys[r]);
    trace.push({ round: r, step: 'AddRoundKey', state: s });
  }
  return trace;
}

export function encryptBlock(block: Uint8Array, key: Uint8Array | Uint8Array[]): Uint8Array {
  const t = encryptBlockTrace(block, key);
  return t[t.length - 1].state;
}

export function decryptBlock(block: Uint8Array, key: Uint8Array | Uint8Array[]): Uint8Array {
  if (block.length !== 16) throw new RangeError('AES blocks are 16 bytes');
  const keys = Array.isArray(key) ? key : expandKey(key);
  const nr = keys.length - 1;
  let s = addRoundKey(block, keys[nr]);
  for (let r = nr - 1; r >= 0; r--) {
    s = invShiftRows(s);
    s = invSubBytes(s);
    s = addRoundKey(s, keys[r]);
    if (r > 0) s = invMixColumns(s);
  }
  return s;
}

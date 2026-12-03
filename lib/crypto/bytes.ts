/**
 * Bytes, text, hex and bits: the plumbing every cipher shares.
 */

const ZERO = BigInt(0);
const EIGHT = BigInt(8);

/** UTF-8 encode a string. */
export function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** UTF-8 decode, replacing invalid sequences with U+FFFD (decrypting with a wrong key gives garbage, not an error). */
export function fromUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

/** Bytes as lower-case hex, optionally grouped with spaces every `group` bytes. */
export function toHex(bytes: Uint8Array, group = 0): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    if (group > 0 && i > 0 && i % group === 0) s += ' ';
    s += bytes[i].toString(16).padStart(2, '0');
  }
  return s;
}

/** Hex (spaces ignored) to bytes, or null if it is not an even-length hex string. */
export function fromHex(hex: string): Uint8Array | null {
  const h = hex.replace(/\s+/g, '');
  if (h.length % 2 !== 0 || /[^0-9a-fA-F]/.test(h)) return null;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16);
  return out;
}

/** XOR of two byte strings, as long as the shorter one. */
export function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const n = Math.min(a.length, b.length);
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = a[i] ^ b[i];
  return out;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Number of 1 bits in a byte. */
function popcount8(b: number): number {
  let c = 0;
  for (let x = b & 0xff; x; x &= x - 1) c++;
  return c;
}

/** Number of bit positions where a and b differ (over the shorter length). */
export function hammingDistance(a: Uint8Array, b: Uint8Array): number {
  let d = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) d += popcount8(a[i] ^ b[i]);
  return d;
}

/** Bit i of a byte string, counting from the most significant bit of byte 0. */
export function getBit(bytes: Uint8Array, i: number): number {
  return (bytes[i >> 3] >> (7 - (i & 7))) & 1;
}

/** A copy with bit i flipped (same bit order as `getBit`). */
export function flipBit(bytes: Uint8Array, i: number): Uint8Array {
  const out = bytes.slice();
  out[i >> 3] ^= 1 << (7 - (i & 7));
  return out;
}

/** PKCS#7 padding to a multiple of `block` bytes (always adds 1 to `block` bytes). */
export function pkcs7Pad(data: Uint8Array, block = 16): Uint8Array {
  const n = block - (data.length % block);
  const out = new Uint8Array(data.length + n);
  out.set(data);
  out.fill(n, data.length);
  return out;
}

/** Remove PKCS#7 padding, or null when the padding is malformed (the check a padding oracle leaks). */
export function pkcs7Unpad(data: Uint8Array, block = 16): Uint8Array | null {
  if (data.length === 0 || data.length % block !== 0) return null;
  const n = data[data.length - 1];
  if (n < 1 || n > block) return null;
  for (let i = data.length - n; i < data.length; i++) if (data[i] !== n) return null;
  return data.slice(0, data.length - n);
}

/** Big-endian bytes to a non-negative BigInt. */
export function bytesToBig(bytes: Uint8Array): bigint {
  let n = ZERO;
  for (const b of bytes) n = (n << EIGHT) | BigInt(b);
  return n;
}

/** A non-negative BigInt to big-endian bytes, left-padded to `length` if given (null if it does not fit). */
export function bigToBytes(n: bigint, length?: number): Uint8Array | null {
  if (n < ZERO) return null;
  const out: number[] = [];
  let m = n;
  while (m > ZERO) {
    out.unshift(Number(m & BigInt(255)));
    m >>= EIGHT;
  }
  if (length === undefined) return Uint8Array.from(out.length ? out : [0]);
  if (out.length > length) return null;
  const r = new Uint8Array(length);
  r.set(out, length - out.length);
  return r;
}

/** Split into blocks of `size` bytes (the last may be short). */
export function chunks(data: Uint8Array, size: number): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += size) out.push(data.slice(i, i + size));
  return out;
}

/** A byte as a printable character for display: printable ASCII as itself, anything else as "·". */
export function printable(b: number): string {
  return b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '·';
}

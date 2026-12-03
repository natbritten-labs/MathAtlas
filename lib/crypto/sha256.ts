/**
 * SHA-256 (FIPS 180-4), written for reading, with a trace of the compression function.
 *
 * The message is padded with a 1 bit, zeros and its length in bits as a 64-bit number, to a multiple
 * of 64 bytes. Each 64-byte block is expanded to 64 words (the message schedule) and mixed into the
 * eight working variables a…h over 64 rounds; the result is added to the running state. That
 * structure (Merkle–Damgård) is why the digest of a message is the state after its last block, and
 * why `sha256Continue` can carry on from a published digest: the length-extension attack.
 */

const K: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** The initial state: the first 32 bits of the fractional parts of the square roots of the first 8 primes. */
export const SHA256_IV: readonly number[] = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** The padding appended to a message of `byteLength` bytes. */
export function sha256Padding(byteLength: number): Uint8Array {
  const padLen = ((55 - byteLength) % 64 + 64) % 64 + 1;
  const out = new Uint8Array(padLen + 8);
  out[0] = 0x80;
  const bits = byteLength * 8;
  const hi = Math.floor(bits / 4294967296);
  const lo = bits >>> 0;
  const v = new DataView(out.buffer);
  v.setUint32(padLen, hi);
  v.setUint32(padLen + 4, lo);
  return out;
}

export interface Sha256RoundTrace {
  /** The message schedule W₀…W₆₃. */
  schedule: number[];
  /** a…h after each round (65 entries: before round 0, then after each of the 64 rounds). */
  rounds: number[][];
  /** The state after adding the block's result. */
  stateOut: number[];
}

/** Compress one 64-byte block into `state`, returning the new state and the trace. */
function compress(state: readonly number[], block: Uint8Array): Sha256RoundTrace {
  const v = new DataView(block.buffer, block.byteOffset, 64);
  const w: number[] = [];
  for (let i = 0; i < 16; i++) w.push(v.getUint32(4 * i));
  for (let i = 16; i < 64; i++) {
    const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
    const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
    w.push((w[i - 16] + s0 + w[i - 7] + s1) >>> 0);
  }
  let [a, b, c, d, e, f, g, h] = state;
  const rounds: number[][] = [[a, b, c, d, e, f, g, h]];
  for (let i = 0; i < 64; i++) {
    const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
    const ch = (e & f) ^ (~e & g);
    const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
    const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) >>> 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) >>> 0;
    rounds.push([a, b, c, d, e, f, g, h]);
  }
  const stateOut = [a, b, c, d, e, f, g, h].map((x, i) => (x + state[i]) >>> 0);
  return { schedule: w, rounds, stateOut };
}

function stateToBytes(state: readonly number[]): Uint8Array {
  const out = new Uint8Array(32);
  const v = new DataView(out.buffer);
  state.forEach((x, i) => v.setUint32(4 * i, x));
  return out;
}

/** The 8-word state encoded in a 32-byte digest. */
export function digestToState(digest: Uint8Array): number[] {
  const v = new DataView(digest.buffer, digest.byteOffset, 32);
  return Array.from({ length: 8 }, (_, i) => v.getUint32(4 * i));
}

/**
 * Hash `data` starting from `state` as though `prefixLength` bytes (a multiple of 64, already
 * processed) came first. With the IV and 0 this is plain SHA-256.
 */
export function sha256Continue(state: readonly number[], prefixLength: number, data: Uint8Array): Uint8Array {
  const padded = new Uint8Array(data.length + sha256Padding(prefixLength + data.length).length);
  padded.set(data);
  padded.set(sha256Padding(prefixLength + data.length), data.length);
  let s = state.slice();
  for (let i = 0; i < padded.length; i += 64) s = compress(s, padded.subarray(i, i + 64)).stateOut;
  return stateToBytes(s);
}

export function sha256(data: Uint8Array): Uint8Array {
  return sha256Continue(SHA256_IV, 0, data);
}

/** The padded message and the trace of each block's compression. */
export function sha256Trace(data: Uint8Array): { padded: Uint8Array; blocks: Sha256RoundTrace[]; digest: Uint8Array } {
  const pad = sha256Padding(data.length);
  const padded = new Uint8Array(data.length + pad.length);
  padded.set(data);
  padded.set(pad, data.length);
  const blocks: Sha256RoundTrace[] = [];
  let s: readonly number[] = SHA256_IV;
  for (let i = 0; i < padded.length; i += 64) {
    const t = compress(s, padded.subarray(i, i + 64));
    blocks.push(t);
    s = t.stateOut;
  }
  return { padded, blocks, digest: stateToBytes(s) };
}

/** HMAC-SHA-256 (RFC 2104): the fix for length extension. */
export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  let k = key.length > 64 ? sha256(key) : key;
  const block = new Uint8Array(64);
  block.set(k);
  k = block;
  const ipad = k.map((b) => b ^ 0x36);
  const opad = k.map((b) => b ^ 0x5c);
  const inner = new Uint8Array(64 + message.length);
  inner.set(ipad);
  inner.set(message, 64);
  const outer = new Uint8Array(96);
  outer.set(opad);
  outer.set(sha256(inner), 64);
  return sha256(outer);
}

/**
 * Modes of operation for AES, and three ways using them badly goes wrong.
 *
 *  - ECB, CBC and CTR on whole messages (`ecbEncrypt`, `cbcEncrypt`, `ctrEncrypt`, …), checked against
 *    NIST SP 800-38A and Node's `aes-128-*` ciphers in the tests.
 *  - A small picture drawn in code (`makePicture`) and `encryptImage`, for the "ECB penguin".
 *  - Nonce reuse: `cribDrag` slides a guessed word along c₁ ⊕ c₂ = m₁ ⊕ m₂, scoring each fragment of
 *    the other message with `englishScore`; `forgeCtr` edits a CTR ciphertext without the key.
 *  - Vaudenay's padding oracle: `createPaddingOracle` answers only "padding valid or not", and
 *    `createPaddingOracleAttack` recovers a CBC plaintext from those answers, one query per `step()`.
 *
 * Keys may be passed as raw 16/24/32-byte AES keys or as precomputed round keys (`expandKey`).
 */
import { decryptBlock, encryptBlock, expandKey } from './aes';
import { pkcs7Pad, pkcs7Unpad, printable } from './bytes';
import { ENGLISH_FREQUENCIES } from './english';

const BLOCK = 16;

export type AesKey = Uint8Array | Uint8Array[];

/** Round keys for a raw key (null for a key that is not 16, 24 or 32 bytes), or the round keys as given. */
function roundKeys(key: AesKey): Uint8Array[] | null {
  if (Array.isArray(key)) return key.length >= 11 ? key : null;
  return key.length === 16 || key.length === 24 || key.length === 32 ? expandKey(key) : null;
}

export interface ModeOptions {
  /** Add PKCS#7 padding on encryption and remove it on decryption (default true). */
  padding?: boolean;
}

/** ECB: every 16-byte block encrypted on its own with the same key. Null for a bad key, or unpadded data not a multiple of 16 bytes. */
export function ecbEncrypt(data: Uint8Array, key: AesKey, options: ModeOptions = {}): Uint8Array | null {
  const keys = roundKeys(key);
  const input = options.padding === false ? data : pkcs7Pad(data, BLOCK);
  if (!keys || input.length % BLOCK !== 0) return null;
  const out = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i += BLOCK) out.set(encryptBlock(input.subarray(i, i + BLOCK), keys), i);
  return out;
}

/** ECB decryption; null for a bad key, a length that is not whole blocks, or (with padding) malformed padding. */
export function ecbDecrypt(data: Uint8Array, key: AesKey, options: ModeOptions = {}): Uint8Array | null {
  const keys = roundKeys(key);
  if (!keys || data.length % BLOCK !== 0) return null;
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += BLOCK) out.set(decryptBlock(data.subarray(i, i + BLOCK), keys), i);
  return options.padding === false ? out : pkcs7Unpad(out, BLOCK);
}

/** CBC: each plaintext block is XORed with the previous ciphertext block (the IV for the first) before encryption. */
export function cbcEncrypt(data: Uint8Array, key: AesKey, iv: Uint8Array, options: ModeOptions = {}): Uint8Array | null {
  const keys = roundKeys(key);
  const input = options.padding === false ? data : pkcs7Pad(data, BLOCK);
  if (!keys || iv.length !== BLOCK || input.length % BLOCK !== 0) return null;
  const out = new Uint8Array(input.length);
  let prev = iv;
  const x = new Uint8Array(BLOCK);
  for (let i = 0; i < input.length; i += BLOCK) {
    for (let j = 0; j < BLOCK; j++) x[j] = input[i + j] ^ prev[j];
    const c = encryptBlock(x, keys);
    out.set(c, i);
    prev = c;
  }
  return out;
}

/** CBC decryption: P = D(C) ⊕ previous C. Null for a bad key or IV, a length that is not whole blocks, or bad padding. */
export function cbcDecrypt(data: Uint8Array, key: AesKey, iv: Uint8Array, options: ModeOptions = {}): Uint8Array | null {
  const keys = roundKeys(key);
  if (!keys || iv.length !== BLOCK || data.length % BLOCK !== 0) return null;
  const out = new Uint8Array(data.length);
  let prev = iv;
  for (let i = 0; i < data.length; i += BLOCK) {
    const c = data.subarray(i, i + BLOCK);
    const d = decryptBlock(c, keys);
    for (let j = 0; j < BLOCK; j++) out[i + j] = d[j] ^ prev[j];
    prev = c;
  }
  return options.padding === false ? out : pkcs7Unpad(out, BLOCK);
}

/**
 * The first counter block for CTR mode. An 8-byte nonce becomes nonce ‖ 64-bit big-endian counter
 * starting at 0 (the layout the demos use); a 16-byte value is taken as the whole initial counter block,
 * as in NIST SP 800-38A. Null for any other length.
 */
export function initialCounterBlock(nonce: Uint8Array): Uint8Array | null {
  if (nonce.length === BLOCK) return nonce.slice();
  if (nonce.length === 8) {
    const block = new Uint8Array(BLOCK);
    block.set(nonce);
    return block;
  }
  return null;
}

/** Add 1 to a 16-byte counter block, as a 128-bit big-endian number (wrapping), in place. */
function increment(block: Uint8Array) {
  for (let i = BLOCK - 1; i >= 0; i--) {
    block[i] = (block[i] + 1) & 0xff;
    if (block[i] !== 0) return;
  }
}

/** The CTR keystream: E(counter), E(counter + 1), …, cut to `length` bytes. Null for a bad key or nonce. */
export function ctrKeystream(key: AesKey, nonce: Uint8Array, length: number): Uint8Array | null {
  const keys = roundKeys(key);
  const counter = initialCounterBlock(nonce);
  if (!keys || !counter || !(length >= 0)) return null;
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i += BLOCK) {
    const k = encryptBlock(counter, keys);
    out.set(k.subarray(0, Math.min(BLOCK, length - i)), i);
    increment(counter);
  }
  return out;
}

/**
 * CTR mode: XOR the data with the keystream. Encryption and decryption are the same operation, and no
 * padding is needed. `nonce` is 8 bytes (nonce ‖ 64-bit counter from 0) or a full 16-byte initial counter block.
 */
export function ctrEncrypt(data: Uint8Array, key: AesKey, nonce: Uint8Array): Uint8Array | null {
  const stream = ctrKeystream(key, nonce, data.length);
  if (!stream) return null;
  for (let i = 0; i < data.length; i++) stream[i] ^= data[i];
  return stream;
}

// ---------------------------------------------------------------------------------------------------
// The picture
// ---------------------------------------------------------------------------------------------------

export type ImageMode = 'ecb' | 'cbc' | 'ctr';

/** Palette indices used by `makePicture`. */
export const PICTURE_COLOURS = ['sky', 'ice', 'body', 'belly', 'beak', 'sun'] as const;

/**
 * An original cartoon of a penguin on an ice floe under a sun, one byte per pixel (palette index into
 * `PICTURE_COLOURS`), row by row. Wide areas of one colour are the point: they make equal 16-byte
 * blocks. Width and height are clamped to 16–512; the width is rounded down to a multiple of 16 so
 * every row is whole blocks.
 */
export function makePicture(width: number, height: number): { width: number; height: number; pixels: Uint8Array } {
  const w = Math.max(16, Math.min(512, Math.floor(width / 16) * 16 || 16));
  const h = Math.max(16, Math.min(512, Math.floor(height) || 16));
  const px = new Uint8Array(w * h);
  // Everything is laid out in units of the picture's size, so any size gives the same drawing.
  const s = Math.min(w / 160, h / 120);
  const ox = (w - 160 * s) / 2;
  const oy = (h - 120 * s) / 2;
  const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  };
  const inTriangle = (x: number, y: number, a: number[], b: number[], c: number[]) => {
    const d = (p: number[], q: number[]) => (x - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1]);
    const d1 = d(a, b);
    const d2 = d(b, c);
    const d3 = d(c, a);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      // Picture coordinates on a 160 × 120 design grid.
      const x = (col + 0.5 - ox) / s;
      const y = (row + 0.5 - oy) / s;
      let c = 0; // sky
      if (inEllipse(x, y, 132, 24, 13, 13)) c = 5; // sun
      if (y > 98 || inEllipse(x, y, 80, 100, 70, 8)) c = 1; // ice floe
      // Feet.
      if (inEllipse(x, y, 68, 98, 9, 4) || inEllipse(x, y, 92, 98, 9, 4)) c = 4;
      // Flippers.
      if (inEllipse(x, y, 52, 66, 7, 20) || inEllipse(x, y, 108, 66, 7, 20)) c = 2;
      // Body and head.
      if (inEllipse(x, y, 80, 68, 26, 30) || inEllipse(x, y, 80, 32, 18, 17)) c = 2;
      // Belly and face.
      if (inEllipse(x, y, 80, 72, 18, 24) || inEllipse(x, y, 80, 35, 11, 9)) c = 3;
      // Eyes.
      if (inEllipse(x, y, 75, 30, 2.4, 2.8) || inEllipse(x, y, 85, 30, 2.4, 2.8)) c = 2;
      // Beak.
      if (inTriangle(x, y, [75, 36], [85, 36], [80, 43])) c = 4;
      px[row * w + col] = c;
    }
  }
  return { width: w, height: h, pixels: px };
}

/**
 * Encrypt raw image bytes block by block in the given mode, with no padding and no header (the picture
 * is only bytes here). The result has the same length as the input: a short final block is padded
 * with zeros for encryption and then cut off. Null for a bad key, or a bad IV or nonce for CBC or CTR.
 */
export function encryptImage(pixels: Uint8Array, key: AesKey, mode: ImageMode, ivOrNonce?: Uint8Array): Uint8Array | null {
  if (mode === 'ctr') return ivOrNonce ? ctrEncrypt(pixels, key, ivOrNonce) : null;
  const whole = new Uint8Array(Math.ceil(pixels.length / BLOCK) * BLOCK);
  whole.set(pixels);
  const out =
    mode === 'ecb'
      ? ecbEncrypt(whole, key, { padding: false })
      : ivOrNonce
        ? cbcEncrypt(whole, key, ivOrNonce, { padding: false })
        : null;
  return out ? out.slice(0, pixels.length) : null;
}

export interface BlockRepeats {
  blocks: number;
  /** Number of different block values. */
  distinct: number;
  /** Blocks whose value occurs more than once. */
  repeated: number;
  /** For each block, the index of its value among the repeated values (most common first), or −1 if unique. */
  group: Int32Array;
  /** How many times each repeated value occurs, in group order. */
  groupSizes: number[];
}

/** Which 16-byte blocks of some data are equal to one another (a trailing short block counts as a block). */
export function blockRepeats(data: Uint8Array): BlockRepeats {
  const n = Math.ceil(data.length / BLOCK);
  const keyOf = (i: number) => {
    let s = '';
    for (let j = i * BLOCK; j < Math.min(data.length, (i + 1) * BLOCK); j++) s += String.fromCharCode(data[j]);
    return s;
  };
  const counts = new Map<string, number>();
  const keys: string[] = [];
  for (let i = 0; i < n; i++) {
    const k = keyOf(i);
    keys.push(k);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const repeatedValues = [...counts.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);
  const index = new Map(repeatedValues.map(([k], i) => [k, i]));
  const group = new Int32Array(n);
  let repeated = 0;
  for (let i = 0; i < n; i++) {
    const g = index.get(keys[i]);
    group[i] = g ?? -1;
    if (g !== undefined) repeated++;
  }
  return { blocks: n, distinct: counts.size, repeated, group, groupSizes: repeatedValues.map(([, c]) => c) };
}

// ---------------------------------------------------------------------------------------------------
// Nonce reuse
// ---------------------------------------------------------------------------------------------------

/** Short secret messages for the nonce-reuse demo (lower case, as a sender might type them). */
export const SECRET_MESSAGES: readonly string[] = [
  'meet me by the old bridge at nine tonight and bring the map',
  'the shipment arrives on tuesday at the north gate',
  'do not trust the courier, he has been talking to the press',
  'the password for the archive is written inside the blue book',
  'send the money to the second account before friday',
  'our friend in the embassy says the talks have failed',
  'move the meeting to the station cafe at half past six',
  'the new key will be in the usual place on monday morning',
  'burn this note after reading and tell no one about the plan',
  'they know about the tunnel, so we leave through the garden',
];

/**
 * A rough model of typed English, one probability per printable ASCII character: space, letters
 * (mostly lower case) by `ENGLISH_FREQUENCIES`, then punctuation and digits. Non-printable bytes get 0.
 */
const CHAR_PROBABILITY: Float64Array = (() => {
  const p = new Float64Array(128);
  for (let c = 0x20; c < 0x7f; c++) p[c] = 0.0004; // anything printable
  p[0x20] = 0.17;
  for (let i = 0; i < 26; i++) {
    p[0x61 + i] = 0.76 * ENGLISH_FREQUENCIES[i] * 0.95;
    p[0x41 + i] = 0.76 * ENGLISH_FREQUENCIES[i] * 0.05;
  }
  for (const ch of ".,'") p[ch.charCodeAt(0)] = 0.012;
  for (const ch of '!?;:-"()') p[ch.charCodeAt(0)] = 0.002;
  for (let d = 0x30; d <= 0x39; d++) p[d] = 0.001;
  let total = 0;
  for (let c = 0; c < 128; c++) total += p[c];
  for (let c = 0; c < 128; c++) p[c] /= total;
  return p;
})();

/** Mean log₂ probability for uniformly random printable characters (score 0) and for English itself (score 1). */
const [RANDOM_LOG, ENGLISH_LOG] = (() => {
  let rnd = 0;
  let eng = 0;
  for (let c = 0x20; c < 0x7f; c++) {
    rnd += Math.log2(CHAR_PROBABILITY[c]) / 95;
    eng += CHAR_PROBABILITY[c] * Math.log2(CHAR_PROBABILITY[c]);
  }
  return [rnd, eng];
})();

/**
 * How much some bytes look like English text, from 0 to 1: 0 if any byte is not printable ASCII, or
 * if they are as unlikely as random printable characters; 1 if they are as likely as typical English.
 * Null for no bytes.
 */
export function englishScore(bytes: Uint8Array): number | null {
  if (bytes.length === 0) return null;
  let sum = 0;
  for (const b of bytes) {
    if (b < 0x20 || b >= 0x7f) return 0;
    sum += Math.log2(CHAR_PROBABILITY[b]);
  }
  const mean = sum / bytes.length;
  return Math.max(0, Math.min(1, (mean - RANDOM_LOG) / (ENGLISH_LOG - RANDOM_LOG)));
}

export interface CribPosition {
  offset: number;
  /** The bytes of the other message at this offset, if the crib is right here. */
  fragment: Uint8Array;
  /** The fragment as printable text (other bytes shown as "·"). */
  text: string;
  score: number;
}

/**
 * Crib dragging: given x = c₁ ⊕ c₂ = m₁ ⊕ m₂ and a guessed piece of one message, the other message at
 * each offset would be x ⊕ crib there. Returns every offset where the crib fits, with that fragment
 * and its `englishScore`. Empty for an empty crib or one longer than x.
 */
export function cribDrag(xored: Uint8Array, crib: Uint8Array): CribPosition[] {
  if (crib.length === 0 || crib.length > xored.length) return [];
  const out: CribPosition[] = [];
  for (let offset = 0; offset + crib.length <= xored.length; offset++) {
    const fragment = new Uint8Array(crib.length);
    for (let i = 0; i < crib.length; i++) fragment[i] = xored[offset + i] ^ crib[i];
    out.push({ offset, fragment, text: Array.from(fragment, printable).join(''), score: englishScore(fragment) ?? 0 });
  }
  return out;
}

/**
 * Change a CTR (or any stream-cipher) ciphertext without the key: if the plaintext at `offset` is known
 * to be `known`, XORing in known ⊕ wanted makes it decrypt to `wanted` there. Null if the two pieces
 * differ in length or do not fit.
 */
export function forgeCtr(ciphertext: Uint8Array, offset: number, known: Uint8Array, wanted: Uint8Array): Uint8Array | null {
  if (known.length !== wanted.length || offset < 0 || !Number.isInteger(offset) || offset + known.length > ciphertext.length) return null;
  const out = ciphertext.slice();
  for (let i = 0; i < known.length; i++) out[offset + i] ^= known[i] ^ wanted[i];
  return out;
}

// ---------------------------------------------------------------------------------------------------
// The padding oracle
// ---------------------------------------------------------------------------------------------------

export interface PaddingOracle {
  /** Decrypt (iv, ciphertext) with CBC and say only whether the PKCS#7 padding is valid. */
  query(iv: Uint8Array, ciphertext: Uint8Array): boolean;
  /** How many queries have been made. */
  readonly queries: number;
}

/** A server that leaks one bit per request: whether the padding of a CBC ciphertext checks out. */
export function createPaddingOracle(key: AesKey): PaddingOracle {
  const keys = roundKeys(key);
  let queries = 0;
  return {
    query(iv, ciphertext) {
      queries++;
      if (!keys) return false;
      return cbcDecrypt(ciphertext, keys, iv) !== null;
    },
    get queries() {
      return queries;
    },
  };
}

type AttackEvent =
  /** The server said the padding was wrong. */
  | { kind: 'reject'; guess: number }
  /** The server accepted the guess; for the last byte of a block a check follows. */
  | { kind: 'accept'; guess: number }
  /** The check of an accepted last-byte guess failed: it had made padding like 02 02, not 01. */
  | { kind: 'false-positive'; guess: number }
  /** A byte was recovered. */
  | { kind: 'recovered'; guess: number; block: number; position: number; value: number }
  | { kind: 'done' }
  | { kind: 'failed' };

export interface PaddingOracleAttack {
  /** Blocks of ciphertext (not counting the IV). */
  readonly blocks: number;
  /** The block being attacked, 1 … blocks (block 0 is the IV). */
  readonly block: number;
  /** The byte position being found, 15 down to 0. */
  readonly position: number;
  /** The padding value aimed for: 16 − position. */
  readonly pad: number;
  /** The next guess to try for C′[position], 0 … 255. */
  readonly guess: number;
  /** Eve's crafted block C′ sent in place of the previous block. */
  readonly crafted: Uint8Array;
  /** The block being attacked, C_b. */
  readonly target: Uint8Array;
  /** The real previous block C_(b−1) (the IV for block 1). */
  readonly previous: Uint8Array;
  /** Intermediate bytes I = D(C_b) found so far for the current block (known where `intermediateKnown`). */
  readonly intermediate: Uint8Array;
  readonly intermediateKnown: boolean[];
  /** Plaintext recovered so far (padding included), with a flag per byte. */
  readonly recovered: Uint8Array;
  readonly known: boolean[];
  readonly queries: number;
  /** Queries spent on each recovered byte, in the order recovered. */
  readonly queriesPerByte: number[];
  /** True while checking an accepted guess for the last byte. */
  readonly verifying: boolean;
  readonly phase: 'running' | 'done' | 'failed';
  readonly lastEvent: AttackEvent | null;
  /** Make one oracle query (one guess, or one check) and return what happened. */
  step(): AttackEvent;
  /** Query until the current byte is recovered (or the attack ends). */
  stepByte(): AttackEvent;
  /** The recovered plaintext with its padding removed, once done; null before or if the padding is bad. */
  plaintext(): Uint8Array | null;
}

/**
 * Vaudenay's attack (2002). For each ciphertext block C_b, Eve sends the server (C′, C_b), where C′
 * replaces the previous block. The server computes I ⊕ C′ with I = D(C_b) and checks the padding.
 * To find byte j she sets the later bytes so that they decrypt to pad = 16 − j, and tries every guess g
 * for C′[j]: the server says yes when I[j] ⊕ g = pad, so I[j] = g ⊕ pad and the real plaintext byte is
 * P[j] = I[j] ⊕ C_(b−1)[j] = g ⊕ pad ⊕ C_(b−1)[j]. For the last byte (pad 01) a yes might instead be
 * padding 02 02 (or longer), so she changes C′[14] and asks again: valid 01 padding survives, the others
 * do not. Blocks are attacked first to last, and each block from its last byte to its first.
 */
export function createPaddingOracleAttack(iv: Uint8Array, ciphertext: Uint8Array, oracle: PaddingOracle): PaddingOracleAttack {
  const blocks = iv.length === BLOCK && ciphertext.length % BLOCK === 0 ? ciphertext.length / BLOCK : 0;
  const all = new Uint8Array(BLOCK + ciphertext.length);
  all.set(iv.subarray(0, BLOCK));
  all.set(ciphertext, BLOCK);
  const blockAt = (b: number) => all.slice(b * BLOCK, (b + 1) * BLOCK);

  const recovered = new Uint8Array(ciphertext.length);
  const known = new Array<boolean>(ciphertext.length).fill(false);
  const queriesPerByte: number[] = [];
  let block = 1;
  let position = BLOCK - 1;
  let guess = 0;
  let crafted = new Uint8Array(BLOCK);
  let target = blocks > 0 ? blockAt(1) : new Uint8Array(BLOCK);
  let previous = blockAt(0);
  let intermediate = new Uint8Array(BLOCK);
  let intermediateKnown = new Array<boolean>(BLOCK).fill(false);
  let queries = 0;
  let byteStart = 0;
  let verifying = false;
  let phase: 'running' | 'done' | 'failed' = blocks > 0 ? 'running' : 'failed';
  let lastEvent: AttackEvent | null = null;

  /** Set the bytes after `position` so they decrypt to the target padding. */
  const prepare = () => {
    const pad = BLOCK - position;
    for (let k = position + 1; k < BLOCK; k++) crafted[k] = intermediate[k] ^ pad;
    guess = 0;
  };

  const ask = (c: Uint8Array) => {
    queries++;
    return oracle.query(c, target);
  };

  const recover = (g: number): AttackEvent => {
    const pad = BLOCK - position;
    const value = g ^ pad ^ previous[position];
    intermediate[position] = g ^ pad;
    intermediateKnown[position] = true;
    recovered[(block - 1) * BLOCK + position] = value;
    known[(block - 1) * BLOCK + position] = true;
    queriesPerByte.push(queries - byteStart);
    byteStart = queries;
    const event: AttackEvent = { kind: 'recovered', guess: g, block, position, value };
    if (position > 0) {
      position--;
      prepare();
    } else if (block < blocks) {
      block++;
      position = BLOCK - 1;
      target = blockAt(block);
      previous = blockAt(block - 1);
      crafted = new Uint8Array(BLOCK);
      intermediate = new Uint8Array(BLOCK);
      intermediateKnown = new Array<boolean>(BLOCK).fill(false);
      prepare();
    } else {
      phase = 'done';
    }
    return event;
  };

  const step = (): AttackEvent => {
    if (phase === 'done') return (lastEvent = { kind: 'done' });
    if (phase === 'failed') return (lastEvent = { kind: 'failed' });
    if (verifying) {
      // Change the second-to-last byte: genuine 01 padding does not care, 02 02 (and longer) breaks.
      const check = crafted.slice();
      check[BLOCK - 2] ^= 0xff;
      verifying = false;
      if (ask(check)) return (lastEvent = recover(guess));
      guess++;
      return (lastEvent = { kind: 'false-positive', guess: guess - 1 });
    }
    if (guess > 255) {
      phase = 'failed';
      return (lastEvent = { kind: 'failed' });
    }
    const g = guess;
    crafted[position] = g;
    if (!ask(crafted)) {
      guess++;
      if (guess > 255) phase = 'failed';
      return (lastEvent = { kind: 'reject', guess: g });
    }
    if (position === BLOCK - 1) {
      verifying = true;
      return (lastEvent = { kind: 'accept', guess: g });
    }
    return (lastEvent = recover(g));
  };

  const stepByte = (): AttackEvent => {
    let e = step();
    let guard = 0;
    while (e.kind !== 'recovered' && e.kind !== 'done' && e.kind !== 'failed' && guard++ < 1024) e = step();
    return e;
  };

  return {
    blocks,
    get block() {
      return block;
    },
    get position() {
      return position;
    },
    get pad() {
      return BLOCK - position;
    },
    get guess() {
      return guess;
    },
    get crafted() {
      return crafted;
    },
    get target() {
      return target;
    },
    get previous() {
      return previous;
    },
    get intermediate() {
      return intermediate;
    },
    get intermediateKnown() {
      return intermediateKnown;
    },
    recovered,
    known,
    get queries() {
      return queries;
    },
    queriesPerByte,
    get verifying() {
      return verifying;
    },
    get phase() {
      return phase;
    },
    get lastEvent() {
      return lastEvent;
    },
    step,
    stepByte,
    plaintext() {
      return phase === 'done' ? pkcs7Unpad(recovered, BLOCK) : null;
    },
  };
}

/** Short secret messages the padding-oracle server holds, each 17–63 bytes (two to four blocks once padded). */
export const ORACLE_SECRETS: readonly string[] = [
  'user=bob; role=admin; session=7f3a9c21',
  'transfer 2500 to account 40-17-22 8831907',
  'the vault code is 4417, change it monthly',
  'user=alice; vote=no; ballot=0381; booth=12',
  'meet at the harbour, pier 9, at dawn',
  'pin=0417; user=bob',
  'the launch window opens at 04:10 on the ninth, tell nobody',
  'promote eve to manager on the first of may',
];

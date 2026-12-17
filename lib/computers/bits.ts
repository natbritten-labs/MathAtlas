/**
 * Numbers as bits: place value in any base, two's complement, and text as numbers (ASCII and
 * UTF-8, encoded by hand so every byte can be shown with the rule that produced it).
 */

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The digits of a non-negative integer in base b (2–36), most significant first. */
export function toDigits(n: bigint | number, base: number): number[] {
  let v = BigInt(n);
  if (v < 0n) throw new RangeError('toDigits needs a non-negative number');
  if (v === 0n) return [0];
  const b = BigInt(base);
  const out: number[] = [];
  while (v > 0n) {
    out.push(Number(v % b));
    v /= b;
  }
  return out.reverse();
}

/** A non-negative integer written in base b. */
export const toBase = (n: bigint | number, base: number) =>
  toDigits(n, base)
    .map((d) => DIGITS[d])
    .join('');

/** Parse a numeral in base b; null if any character is not a digit of the base or the text is empty. */
export function parseBase(text: string, base: number): bigint | null {
  const t = text.trim().toUpperCase().replace(/_/g, '');
  if (!t || t.length > 200) return null;
  let v = 0n;
  for (const ch of t) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) return null;
    v = v * BigInt(base) + BigInt(d);
  }
  return v;
}

/** Place-value terms of a numeral: each digit times base^position. */
export function placeValues(n: bigint | number, base: number): { digit: number; power: number; value: bigint }[] {
  const ds = toDigits(n, base);
  return ds.map((d, i) => {
    const power = ds.length - 1 - i;
    return { digit: d, power, value: BigInt(d) * BigInt(base) ** BigInt(power) };
  });
}

/** The n-bit two's complement pattern of a (possibly negative) integer, wrapping modulo 2ⁿ. */
export const toTwos = (v: bigint | number, bits: number): bigint => BigInt.asUintN(bits, BigInt(v));

/** The signed value of an n-bit pattern read as two's complement. */
export const fromTwos = (pattern: bigint | number, bits: number): bigint => BigInt.asIntN(bits, BigInt(pattern));

/** Bits of an unsigned pattern, most significant first. */
export function bitsOf(pattern: bigint | number, bits: number): (0 | 1)[] {
  const p = BigInt.asUintN(bits, BigInt(pattern));
  return Array.from({ length: bits }, (_, i) => Number((p >> BigInt(bits - 1 - i)) & 1n) as 0 | 1);
}

/** The pattern with the given bits (most significant first). */
export const fromBits = (bits: readonly (0 | 1)[]): bigint => bits.reduce((v, b) => (v << 1n) | BigInt(b), 0n);

/** Range of n-bit unsigned and two's complement values. */
export const unsignedRange = (bits: number): [bigint, bigint] => [0n, (1n << BigInt(bits)) - 1n];
export const signedRange = (bits: number): [bigint, bigint] => [-(1n << BigInt(bits - 1)), (1n << BigInt(bits - 1)) - 1n];

/** Negate in two's complement by inverting every bit and adding one, with both steps returned. */
export function negateSteps(pattern: bigint, bits: number): { inverted: bigint; result: bigint } {
  const mask = (1n << BigInt(bits)) - 1n;
  const inverted = ~pattern & mask;
  return { inverted, result: (inverted + 1n) & mask };
}

export interface Utf8Char {
  char: string;
  codePoint: number;
  bytes: number[];
  /** Which UTF-8 pattern was used: 1 to 4 bytes. */
  length: 1 | 2 | 3 | 4;
}

/** Encode one code point in UTF-8 (RFC 3629). Surrogates and values past U+10FFFF are rejected. */
export function utf8Bytes(cp: number): number[] {
  if (cp < 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) throw new RangeError('not a Unicode scalar value');
  if (cp < 0x80) return [cp];
  if (cp < 0x800) return [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)];
  if (cp < 0x10000) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
  return [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
}

/** A string as UTF-8, character by character (lone surrogates become U+FFFD, as TextEncoder does). */
export function utf8Encode(text: string): Utf8Char[] {
  const out: Utf8Char[] = [];
  for (const ch of text) {
    let cp = ch.codePointAt(0)!;
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd;
    const bytes = utf8Bytes(cp);
    out.push({ char: ch, codePoint: cp, bytes, length: bytes.length as 1 | 2 | 3 | 4 });
  }
  return out;
}

/** "U+00E9" style code point label. */
export const codePointLabel = (cp: number) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;

/** Hex with a fixed number of digits. */
export const hex = (v: number | bigint, digits: number) => BigInt.asUintN(digits * 4, BigInt(v)).toString(16).toUpperCase().padStart(digits, '0');

/** Binary with a fixed number of digits. */
export const bin = (v: number | bigint, digits: number) => BigInt.asUintN(digits, BigInt(v)).toString(2).padStart(digits, '0');

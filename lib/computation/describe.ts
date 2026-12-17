/**
 * A toy description language for binary strings, small enough that the shortest description of a
 * string can be found exactly. It stands in for Kolmogorov complexity (Solomonoff 1964, Kolmogorov
 * 1965, Chaitin 1966), the length of the shortest program that prints a string, which no program
 * can compute for a universal language.
 *
 * A program is one of
 *  - a literal string of bits:          code 00, then the length L in Elias gamma code, then the bits;
 *  - two programs, one after the other: code 01, then both programs;
 *  - a program repeated k ≥ 2 times:    code 1, then k − 1 in Elias gamma code, then the program.
 * The code is prefix-free (no program's code is the start of another's), so programs can be read
 * one after another without separators. Elias gamma writes n ≥ 1 as ⌊log₂ n⌋ zeros followed by n in
 * binary, 2⌊log₂ n⌋ + 1 bits in all.
 */

export type Program = { k: 'lit'; bits: string } | { k: 'cat'; a: Program; b: Program } | { k: 'rep'; times: number; body: Program };

/** Length of the Elias gamma code of n ≥ 1. */
export const gammaLength = (n: number) => 2 * Math.floor(Math.log2(n)) + 1;

export function gamma(n: number): string {
  const b = n.toString(2);
  return '0'.repeat(b.length - 1) + b;
}

/** The size in bits of a program's code. */
export function programSize(p: Program): number {
  if (p.k === 'lit') return 2 + gammaLength(p.bits.length) + p.bits.length;
  if (p.k === 'cat') return 2 + programSize(p.a) + programSize(p.b);
  return 1 + gammaLength(p.times - 1) + programSize(p.body);
}

/** What the program prints. */
export function runProgram(p: Program, limit = 1 << 20): string {
  if (p.k === 'lit') return p.bits;
  if (p.k === 'cat') return runProgram(p.a, limit) + runProgram(p.b, limit);
  const body = runProgram(p.body, limit);
  if (body.length * p.times > limit) throw new Error('output too long');
  return body.repeat(p.times);
}

/** The program's code as a bit string. */
export function encode(p: Program): string {
  if (p.k === 'lit') return '00' + gamma(p.bits.length) + p.bits;
  if (p.k === 'cat') return '01' + encode(p.a) + encode(p.b);
  return '1' + gamma(p.times - 1) + encode(p.body);
}

/** Read one program from the start of a bit string; returns it and the bits used, or null. */
export function decode(code: string, at = 0, depth = 0): { program: Program; end: number } | null {
  if (depth > 200) return null;
  const readGamma = (i: number): { n: number; end: number } | null => {
    let z = 0;
    while (code[i + z] === '0') z++;
    if (i + 2 * z + 1 > code.length) return null;
    return { n: parseInt(code.slice(i + z, i + 2 * z + 1), 2), end: i + 2 * z + 1 };
  };
  if (code[at] === '1') {
    const g = readGamma(at + 1);
    if (!g) return null;
    const body = decode(code, g.end, depth + 1);
    return body ? { program: { k: 'rep', times: g.n + 1, body: body.program }, end: body.end } : null;
  }
  if (code[at] === '0' && code[at + 1] === '0') {
    const g = readGamma(at + 2);
    if (!g || g.end + g.n > code.length) return null;
    return { program: { k: 'lit', bits: code.slice(g.end, g.end + g.n) }, end: g.end + g.n };
  }
  if (code[at] === '0' && code[at + 1] === '1') {
    const a = decode(code, at + 2, depth + 1);
    if (!a) return null;
    const b = decode(code, a.end, depth + 1);
    return b ? { program: { k: 'cat', a: a.program, b: b.program }, end: b.end } : null;
  }
  return null;
}

/** Print a program, e.g. 8×(“01”) · “1”. */
export function showProgram(p: Program): string {
  if (p.k === 'lit') return `“${p.bits}”`;
  if (p.k === 'cat') return `${showProgram(p.a)} · ${showProgram(p.b)}`;
  const inner = showProgram(p.body);
  return `${p.times}×${p.body.k === 'lit' ? inner : `(${inner})`}`;
}

export const MAX_DESCRIBE_LENGTH = 256;

/**
 * The shortest program in the toy language that prints `s` (a non-empty string of 0s and 1s), by
 * dynamic programming over substrings: the best program for a stretch is a literal, the best for
 * two parts one after the other, or a repeat of the best for a block when the stretch is a power
 * of that block. Exact for this language; O(n³) for a string of length n.
 */
export function shortestDescription(s: string): Program {
  const n = s.length;
  if (n === 0) throw new Error('the empty string has no program here');
  if (n > MAX_DESCRIBE_LENGTH) throw new Error(`at most ${MAX_DESCRIBE_LENGTH} bits`);
  if (!/^[01]+$/.test(s)) throw new Error('use only 0s and 1s');
  const { choice } = table(s);
  const build = (i: number, j: number): Program => {
    const c = choice[i * (n + 1) + j];
    if (c === 0) return { k: 'lit', bits: s.slice(i, j) };
    if (c > 0) return { k: 'cat', a: build(i, c), b: build(c, j) };
    const d = -c;
    return { k: 'rep', times: (j - i) / d, body: build(i, i + d) };
  };
  return build(0, n);
}

/** Just the size of the shortest description, for counting over many strings. */
export function descriptionSize(s: string): number {
  return table(s).cost[s.length];
}

function table(s: string): { cost: Int32Array; choice: Int32Array } {
  const n = s.length;
  const W = n + 1;
  const cost = new Int32Array(W * W);
  // choice: 0 literal, k > 0 split at k, −d repeat of the first d bits.
  const choice = new Int32Array(W * W);
  for (let len = 1; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      const j = i + len;
      let best = 2 + gammaLength(len) + len;
      let pick = 0;
      for (let k = i + 1; k < j; k++) {
        const c = 2 + cost[i * W + k] + cost[k * W + j];
        if (c < best) {
          best = c;
          pick = k;
        }
      }
      for (let d = 1; d <= len / 2; d++) {
        if (len % d !== 0) continue;
        let periodic = true;
        for (let t = i + d; t < j && periodic; t++) if (s.charCodeAt(t) !== s.charCodeAt(t - d)) periodic = false;
        if (!periodic) continue;
        const c = 1 + gammaLength(len / d - 1) + cost[i * W + i + d];
        if (c < best) {
          best = c;
          pick = -d;
        }
      }
      cost[i * W + j] = best;
      choice[i * W + j] = pick;
    }
  }
  // cost[n] (index 0·W + n) is the answer for the whole string.
  return { cost, choice };
}

/** A seeded pseudo-random bit string. */
export function randomBits(n: number, seed: number): string {
  let x = seed >>> 0 || 1;
  let out = '';
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    out += x & 1 ? '1' : '0';
  }
  return out;
}

/** The first n bits of the Thue–Morse sequence (bit i is the parity of the 1s in i). */
export function thueMorse(n: number): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let x = i; x; x &= x - 1) c ^= 1;
    out += c;
  }
  return out;
}

/** The binary numerals 1, 10, 11, 100, … written one after another, cut to n bits (Champernowne in base 2). */
export function binaryCounting(n: number): string {
  let out = '';
  for (let k = 1; out.length < n; k++) out += k.toString(2);
  return out.slice(0, n);
}

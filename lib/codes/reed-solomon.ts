import { polyEval, polyMul, type Field } from './gf';

/**
 * Systematic Reed–Solomon codes over GF(2^m), with a decoder for errors and erasures together.
 *
 * A word is written highest power first: symbol i of n is the coefficient of x^(n−1−i). The generator
 * is (x − α^b)(x − α^(b+1)) … with n − k roots; QR codes use b = 0. The decoder computes syndromes,
 * finds the error locator with Berlekamp–Massey (started from the erasure locator), its roots with a
 * Chien search, and the values with Forney's formula, and then checks the result is a codeword.
 *
 * It corrects e errors and s erasures whenever 2e + s ≤ n − k. Beyond that it either reports failure or
 * lands on a different codeword, and it cannot tell which: only someone who knows the original can.
 */

function generatorPolynomial(f: Field, checks: number, b = 0): number[] {
  let g = [1];
  for (let i = 0; i < checks; i++) g = polyMul(f, g, [f.pow(b + i), 1]);
  return g;
}

/** The check symbols for a message, by polynomial division. */
export function rsChecks(f: Field, message: readonly number[], checks: number, b = 0): number[] {
  const g = generatorPolynomial(f, checks, b);
  const rest = new Array<number>(checks).fill(0);
  for (const m of message) {
    const lead = m ^ (rest[0] ?? 0);
    rest.shift();
    rest.push(0);
    if (lead) for (let i = 0; i < checks; i++) rest[i] ^= f.mul(lead, g[checks - 1 - i]);
  }
  return rest;
}

export function rsEncode(f: Field, message: readonly number[], checks: number, b = 0): number[] {
  if (message.length + checks > f.size - 1) throw new Error('codeword too long for the field');
  return [...message, ...rsChecks(f, message, checks, b)];
}

export function syndromes(f: Field, word: readonly number[], checks: number, b = 0): number[] {
  return Array.from({ length: checks }, (_, j) => {
    const x = f.pow(b + j);
    let v = 0;
    for (const s of word) v = f.mul(v, x) ^ s;
    return v;
  });
}

type RsReason = 'clean' | 'corrected' | 'too many erasures' | 'no consistent locations' | 'check failed';

export interface RsResult {
  ok: boolean;
  reason: RsReason;
  /** The decoder's answer; the received word unchanged when it gives up. */
  word: number[];
  /** Indices the decoder changed, erasures included when their value changed. */
  changed: number[];
  /** How many places the decoder was told are missing. */
  erased: number;
  syndromes: number[];
  /** Error-and-erasure locator, lowest power first. */
  locator: number[];
  /** Indices the locator points at. */
  positions: number[];
}

export function rsDecode(f: Field, received: readonly number[], checks: number, erasures: readonly number[] = [], b = 0): RsResult {
  const n = received.length;
  const order = f.size - 1;
  const erased = [...new Set(erasures)].filter((i) => i >= 0 && i < n);
  const word = [...received];
  // The value read at an erased place carries no information; a fixed 0 keeps the arithmetic uniform.
  for (const i of erased) word[i] = 0;
  const S = syndromes(f, word, checks, b);
  const fail = (reason: RsReason, locator: number[] = [1], positions: number[] = []): RsResult => ({
    ok: false, reason, word: [...received], changed: [], erased: erased.length, syndromes: S, locator, positions,
  });
  if (erased.length > checks) return fail('too many erasures');
  if (S.every((s) => s === 0)) {
    return { ok: true, reason: erased.some((i) => received[i] !== 0) ? 'corrected' : 'clean', word, changed: erased.filter((i) => received[i] !== 0), erased: erased.length, syndromes: S, locator: [1], positions: [] };
  }

  // Berlekamp–Massey, starting from the erasure locator Π(1 − X_i x), X_i = α^(power of symbol i).
  const locationOf = (i: number) => f.pow(n - 1 - i);
  let C = [1];
  for (const i of erased) C = polyMul(f, C, [1, locationOf(i)]);
  let B = [...C];
  let L = erased.length;
  let gap = 1;
  let last = 1;
  for (let r = erased.length; r < checks; r++) {
    let d = 0;
    for (let i = 0; i < C.length && i <= r; i++) d ^= f.mul(C[i], S[r - i]);
    if (d === 0) {
      gap++;
      continue;
    }
    const scale = f.div(d, last);
    const next = [...C];
    while (next.length < B.length + gap) next.push(0);
    B.forEach((c, i) => (next[i + gap] ^= f.mul(scale, c)));
    if (2 * L <= r + erased.length) {
      L = r + 1 + erased.length - L;
      B = C;
      last = d;
      gap = 1;
    } else gap++;
    C = next;
  }
  while (C.length > 1 && C[C.length - 1] === 0) C.pop();
  const deg = C.length - 1;

  // Chien search: symbol i is in error when 1/X_i is a root.
  const positions: number[] = [];
  for (let i = 0; i < n; i++) if (polyEval(f, C, f.pow(order - (n - 1 - i))) === 0) positions.push(i);
  if (deg !== L || positions.length !== deg || 2 * (deg - erased.length) + erased.length > checks) return fail('no consistent locations', C, positions);

  // Forney: value = X^(1−b) Ω(1/X) / Λ'(1/X), with Ω = S·Λ mod x^checks.
  const omega = polyMul(f, S, C).slice(0, checks);
  const derivative = C.slice(1).map((c, i) => (i % 2 === 0 ? c : 0));
  for (const i of positions) {
    const xInv = f.inv(locationOf(i));
    const bottom = polyEval(f, derivative, xInv);
    if (bottom === 0) return fail('check failed', C, positions);
    const top = polyEval(f, omega, xInv);
    word[i] ^= f.mul(f.pow((1 - b) * (n - 1 - i)), f.div(top, bottom));
  }
  if (syndromes(f, word, checks, b).some((s) => s !== 0)) return fail('check failed', C, positions);
  return { ok: true, reason: 'corrected', word, changed: word.flatMap((v, i) => (v !== received[i] ? [i] : [])), erased: erased.length, syndromes: S, locator: C, positions };
}

export type Verdict = 'clean' | 'repaired' | 'gave up' | 'fooled';

/** What really happened, judged by someone who knows what was sent. */
export function judge(result: RsResult, sent: readonly number[]): Verdict {
  if (!result.ok) return 'gave up';
  if (result.word.some((v, i) => v !== sent[i])) return 'fooled';
  // A gap filled with the value that happened to be there already is still a repair.
  return result.changed.length === 0 && result.erased === 0 ? 'clean' : 'repaired';
}

/**
 * Share of all words that lie within reach of some codeword, for a decoder repairing t = ⌊checks/2⌋
 * errors. Damage beyond the limit lands more or less at random, so this estimates how often it fools
 * the decoder.
 */
export function coveredShare(f: Field, n: number, checks: number): number {
  const t = Math.floor(checks / 2);
  let term = 1;
  let ball = 1;
  for (let j = 1; j <= t; j++) {
    term *= ((n - j + 1) / j) * (f.size - 1);
    ball += term;
  }
  return ball / f.size ** checks;
}

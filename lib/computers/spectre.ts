/**
 * A teaching model of Spectre variant 1, "bounds check bypass" (P. Kocher, J. Horn, A. Fogh,
 * D. Genkin, D. Gruss, W. Haas, M. Hamburg, M. Lipp, S. Mangard, T. Prescher, M. Schwarz and
 * Y. Yarom, "Spectre Attacks: Exploiting Speculative Execution", disclosed 3 January 2018,
 * IEEE Symposium on Security and Privacy 2019). It is a model, not an attack: it runs on this
 * module's own cache simulator and 2-bit branch predictor, with made-up but typical timings.
 *
 * The victim function is
 *     if (x < array1_size) y = probe[array1[x] × 64];
 * Trained with in-bounds x, the predictor guesses "in bounds". Given an out-of-bounds x, the
 * processor speculatively reads array1[x], which is really a secret byte beyond the array, and
 * loads the probe line that byte selects, before the bounds check resolves and the work is thrown
 * away. The architectural state is rolled back, but the cache is not: timing a read of each of the
 * 256 probe lines shows which one is fast, and its number is the secret.
 */
import { Cache } from './cache';
import { Predictor } from './predictor';

export const PROBE_BASE = 0x10000;
export const PROBE_STRIDE = 64;
export const ARRAY1_SIZE = 16;
/** Model timings, in cycles. */
export const HIT_CYCLES = 4;
export const MISS_CYCLES = 200;

export type Mitigation = 'none' | 'fence' | 'no-speculation';

export interface SpectreRun {
  /** The predictor's guess for the malicious call. */
  predictedInBounds: boolean;
  /** Whether the processor ran the guarded load speculatively. */
  speculated: boolean;
  /** Address of the probe line loaded during speculation, if any. */
  leakedLine: number | null;
  /** Time to read each probe line afterwards. */
  timings: number[];
  /** The byte the attacker reads off the timings: the one fast line, or null if none or many. */
  recovered: number | null;
  /** The 2-bit counter's state before the malicious call (0–3). */
  counter: number;
}

/**
 * Train the bounds-check branch `trainings` times with in-bounds x, flush the probe array, call
 * the victim once with an out-of-bounds x whose array1[x] is `secret`, then time all 256 lines.
 */
export function spectreRound({ trainings, secret, mitigation }: { trainings: number; secret: number; mitigation: Mitigation }): SpectreRun {
  const predictor = new Predictor({
    kind: 'two-bit',
    tableSize: 16,
    historyBits: 0,
  });
  const BRANCH_PC = 0x40;
  // "Taken" here means the branch goes to the in-bounds body.
  for (let i = 0; i < Math.max(0, Math.min(1000, trainings)); i++) predictor.update(BRANCH_PC, true);
  const { predicted, state } = predictor.predict(BRANCH_PC);
  // The attacker flushes the probe array: a fresh cache. 256 lines of 64 bytes fit in 16 KiB.
  const cache = new Cache({
    sets: 512,
    ways: 1,
    blockSize: PROBE_STRIDE,
    policy: 'LRU',
  });
  const s = ((secret % 256) + 256) % 256;
  const speculated = predicted && mitigation === 'none';
  let leakedLine: number | null = null;
  if (speculated) {
    leakedLine = PROBE_BASE + s * PROBE_STRIDE;
    cache.access(leakedLine);
  }
  // The branch resolves as out of bounds; the speculative result is discarded. Now time each line.
  const timings: number[] = [];
  for (let k = 0; k < 256; k++) {
    const hit = cache.lines[cache.split(PROBE_BASE + k * PROBE_STRIDE).set].some((l) => l.valid && l.tag === cache.split(PROBE_BASE + k * PROBE_STRIDE).tag);
    timings.push(hit ? HIT_CYCLES : MISS_CYCLES);
  }
  const fast = timings.map((t, k) => (t < (HIT_CYCLES + MISS_CYCLES) / 2 ? k : -1)).filter((k) => k >= 0);
  predictor.update(BRANCH_PC, false);
  return {
    predictedInBounds: predicted,
    speculated,
    leakedLine,
    timings,
    recovered: fast.length === 1 ? fast[0] : null,
    counter: state,
  };
}

/** Recover a whole string one byte at a time, as the paper's proof of concept does. */
export function leakString(secret: string, trainings: number, mitigation: Mitigation): string {
  const bytes = new TextEncoder().encode(secret.slice(0, 64));
  return Array.from(bytes, (b) => {
    const r = spectreRound({ trainings, secret: b, mitigation }).recovered;
    return r === null ? '·' : String.fromCharCode(r);
  }).join('');
}

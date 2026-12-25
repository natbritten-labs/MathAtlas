/**
 * Timing jobs, shared by the worker and by the fallback on the page's own thread. Each job builds its
 * inputs from a seed, runs once to warm up, repeats for about `budget` milliseconds, and checks its answer.
 */
import { karatsuba, schoolbook, fftMultiply, fromDigits, randomDigits, toDigits } from '@/lib/algorithms/core/multiply';
import { STRASSEN, WINOGRAD } from '@/lib/fast-multiplication/scheme';
import { randomMatrix, runScheme } from '@/lib/fast-multiplication/run';
import { makeRandom } from '@/lib/quantum-mechanics/random';

export type NumberMethod = 'school' | 'karatsuba' | 'fft' | 'bigint';
export type MatrixMethod = 'ordinary' | 'strassen' | 'winograd';

export type Job =
  | { kind: 'numbers'; method: NumberMethod; digits: number; seed: number; budget: number }
  | { kind: 'matrices'; method: MatrixMethod; n: number; stop: number; seed: number; budget: number; check?: boolean };

export interface Timing {
  /** Milliseconds for one run, the best of the samples. */
  ms: number;
  runs: number;
  /** Whether the answer passed its check: against BigInt for numbers, with random vectors for matrices. */
  agrees: boolean;
  /** For matrices, when asked for: the largest difference from the ordinary method's answer. */
  error?: number;
}

/** Browsers round their clocks, to a tenth of a millisecond or worse, so each sample lasts at least this long. */
const SAMPLE = 3;

/** One untimed run to warm up, then samples of as many runs as the clock needs, keeping the fastest sample. */
function repeat(run: () => void, budget: number): { ms: number; runs: number } {
  const start = performance.now();
  run();
  const first = performance.now() - start;
  // A run this long has warmed itself up; on a slow device a second one would only keep the reader waiting.
  if (first > 8 * budget) return { ms: first, runs: 1 };
  let batch = 1;
  let best = Infinity;
  let runs = 0;
  const from = performance.now();
  do {
    const t = performance.now();
    for (let i = 0; i < batch; i++) run();
    const took = performance.now() - t;
    runs += batch;
    if (took < SAMPLE) {
      batch *= took > 0 ? Math.min(16, Math.ceil(SAMPLE / took) + 1) : 16;
      continue;
    }
    best = Math.min(best, took / batch);
  } while (best === Infinity || performance.now() - from < budget);
  return { ms: best, runs };
}

/** Freivalds' check with random real vectors: C x against A (B x), allowing for rounding. */
export function passesCheck(n: number, a: Float64Array, b: Float64Array, c: Float64Array, rand: () => number): boolean {
  const times = (m: Float64Array, x: Float64Array) => {
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) y[i] += m[i * n + j] * x[j];
    return y;
  };
  for (let trial = 0; trial < 2; trial++) {
    const x = Float64Array.from({ length: n }, () => rand() * 2 - 1);
    const want = times(a, times(b, x));
    if (times(c, x).some((v, i) => !(Math.abs(v - want[i]) < 1e-8 * n))) return false;
  }
  return true;
}

export function runJob(job: Job): Timing {
  const rand = makeRandom(job.seed);
  if (job.kind === 'numbers') {
    const x = randomDigits(job.digits, rand);
    const y = randomDigits(job.digits, rand);
    const [bx, by] = [BigInt(x), BigInt(y)];
    if (job.method === 'bigint') {
      let product = BigInt(0);
      const timing = repeat(() => void (product = bx * by), job.budget);
      return { ...timing, agrees: product / by === bx && product % by === BigInt(0) };
    }
    const [dx, dy] = [toDigits(x), toDigits(y)];
    const f = job.method === 'school' ? schoolbook : job.method === 'karatsuba' ? (a: number[], b: number[]) => karatsuba(a, b, 32) : fftMultiply;
    let digits: number[] = [];
    const timing = repeat(() => void (digits = f(dx, dy).digits), job.budget);
    return { ...timing, agrees: fromDigits(digits) === (bx * by).toString() };
  }
  const a = randomMatrix(job.n, rand, 1);
  const b = randomMatrix(job.n, rand, 1);
  for (let i = 0; i < a.length; i++) {
    a[i] = rand() * 2 - 1;
    b[i] = rand() * 2 - 1;
  }
  const scheme = job.method === 'ordinary' ? null : job.method === 'strassen' ? STRASSEN : WINOGRAD;
  let c: Float64Array = new Float64Array(0);
  const timing = repeat(() => void (c = runScheme(scheme, job.n, a, b, job.stop).c), job.budget);
  const agrees = passesCheck(job.n, a, b, c, rand);
  if (!job.check) return { ...timing, agrees };
  const plain = runScheme(null, job.n, a, b).c;
  let error = 0;
  for (let i = 0; i < c.length; i++) error = Math.max(error, Math.abs(c[i] - plain[i]));
  return { ...timing, agrees, error };
}

/** Times within this share of each other are too close to call: repeat runs differ by about as much. */
const TIE = 0.05;
export const tooClose = (x: number, y: number): boolean => Math.max(x, y) / Math.min(x, y) < 1 + TIE;

/** Longest single run a race will start: a few seconds in a worker, much less if it would freeze the page. */
export const patience = (where: 'worker' | 'page'): number => (where === 'worker' ? 6000 : 400);

/** A time in words: 0.0123 ms, 4.56 ms, 1.2 s. */
export function duration(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`;
  if (ms >= 10) return `${ms.toFixed(0)} ms`;
  return ms >= 0.1 ? `${ms.toFixed(2)} ms` : `${(ms * 1000).toPrecision(2)} µs`;
}

/**
 * Timing jobs, shared by the worker and by the fallback on the page's own thread. Each job builds its
 * inputs from a seed, runs once to warm up, then repeats until about `budget` milliseconds have passed.
 */
import { karatsuba, schoolbook, fftMultiply, randomDigits, toDigits } from '@/lib/algorithms/core/multiply';
import { STRASSEN, WINOGRAD } from '@/lib/fast-multiplication/scheme';
import { randomMatrix, runScheme } from '@/lib/fast-multiplication/run';
import { makeRandom } from '@/lib/quantum-mechanics/random';

export type NumberMethod = 'school' | 'karatsuba' | 'fft' | 'bigint';
export type MatrixMethod = 'ordinary' | 'strassen' | 'winograd';

export type Job =
  | { kind: 'numbers'; method: NumberMethod; digits: number; seed: number; budget: number }
  | { kind: 'matrices'; method: MatrixMethod; n: number; stop: number; seed: number; budget: number; check?: boolean };

export interface Timing {
  /** Milliseconds for one run, the best of the repeats. */
  ms: number;
  runs: number;
  /** For matrices: the largest difference from the ordinary method's answer. */
  error?: number;
}

function repeat(run: () => void, budget: number): Timing {
  run();
  let best = Infinity;
  let runs = 0;
  const start = performance.now();
  do {
    const t = performance.now();
    run();
    best = Math.min(best, performance.now() - t);
    runs++;
  } while (performance.now() - start < budget && runs < 200);
  return { ms: best, runs };
}

export function runJob(job: Job): Timing {
  const rand = makeRandom(job.seed);
  if (job.kind === 'numbers') {
    const x = randomDigits(job.digits, rand);
    const y = randomDigits(job.digits, rand);
    if (job.method === 'bigint') {
      const [bx, by] = [BigInt(x), BigInt(y)];
      return repeat(() => void (bx * by), job.budget);
    }
    const [dx, dy] = [toDigits(x), toDigits(y)];
    const f = job.method === 'school' ? schoolbook : job.method === 'karatsuba' ? (a: number[], b: number[]) => karatsuba(a, b, 32) : fftMultiply;
    return repeat(() => void f(dx, dy), job.budget);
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
  if (!job.check) return timing;
  const plain = runScheme(null, job.n, a, b).c;
  let error = 0;
  for (let i = 0; i < c.length; i++) error = Math.max(error, Math.abs(c[i] - plain[i]));
  return { ...timing, error };
}

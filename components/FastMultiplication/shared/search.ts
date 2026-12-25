import { FlipWalk, bitSchoolbook, fromScheme } from '@/lib/fast-multiplication/flips';
import { STRASSEN, nest } from '@/lib/fast-multiplication/scheme';
import { makeRandom } from '@/lib/quantum-mechanics/random';

export type SearchStart = '444' | '444s' | '345';
export interface SearchReport {
  steps: number;
  best: number;
  /** Seconds spent searching. */
  seconds: number;
  /** [flips, products] each time the best fell. */
  trace: [number, number][];
}

/** A long flip walk, run in slices so it can share a thread. */
export class SearchRun {
  private walk: FlipWalk;
  private spent = 0;
  readonly trace: [number, number][];

  constructor(start: SearchStart, seed: number) {
    const begin = start === '444s' ? fromScheme(nest(STRASSEN, STRASSEN)) : start === '345' ? bitSchoolbook(3, 4, 5) : bitSchoolbook(4, 4, 4);
    this.walk = new FlipWalk(begin, makeRandom(seed * 7919 + begin.rows.length), 50_000);
    this.trace = [[1, begin.rows.length]];
  }

  /** Work for about `ms` milliseconds. */
  slice(ms: number): SearchReport {
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      this.walk.run(5000);
      const best = this.walk.best.rows.length;
      if (best < this.trace[this.trace.length - 1][1]) this.trace.push([this.walk.steps, best]);
    }
    this.spent += (performance.now() - t0) / 1000;
    return this.report();
  }

  report(): SearchReport {
    return { steps: this.walk.steps, best: this.walk.best.rows.length, seconds: this.spent, trace: this.trace.slice() };
  }
}

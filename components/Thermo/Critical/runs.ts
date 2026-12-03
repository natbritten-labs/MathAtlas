'use client';

import { useEffect, useRef, useState } from 'react';
import type { Measured } from '@/lib/thermo/ising';
import { Averages } from '@/lib/thermo/criticality';
import { useChunkedLoop } from '../shared/canvas';

/** Long measurements in the background, one cluster at a time, so that no frame is held up. */

export interface Model {
  /** Number of spins. */
  N: number;
  /** One cluster; the number of spins turned over. */
  step(): number;
  /** What to measure. */
  read(): ArrayLike<number>;
  width: number;
}

export class ModelRun {
  readonly averages: Averages;
  /** Clusters between samples, fixed after settling; 0 until then. */
  clusters = 0;
  private turned = 0;
  private steps = 0;
  private second = false;
  private left = 0;
  private owed = 0;

  constructor(
    readonly model: Model,
    /** Sweeps to settle for. */
    private settle = 40,
  ) {
    this.averages = new Averages(model.width);
  }

  get settled(): boolean {
    return this.clusters > 0;
  }

  /** Settle, then take a turn of `samples` samples; true once the turn is over. A turn cut short by the deadline goes on at the next call. */
  work(deadline: number, samples: number): boolean {
    const { model } = this;
    while (!this.settled && performance.now() < deadline) {
      for (let k = 0; k < 16; k++) {
        this.turned += model.step();
        this.steps++;
        if (this.turned > model.N) break;
      }
      if (this.turned < (this.settle * model.N) / 2) continue;
      // The first half, whose clusters may be of another size, does not count towards the number between samples.
      if (this.second) {
        this.clusters = Math.max(1, Math.round((model.N * this.steps) / this.turned));
        this.left = this.clusters;
      }
      this.second = true;
      this.turned = 0;
      this.steps = 0;
    }
    if (!this.settled) return false;
    if (this.owed === 0) this.owed = samples;
    while (this.owed > 0 && performance.now() < deadline) {
      for (let k = 0; this.left > 0 && k < 16; k++, this.left--) model.step();
      if (this.left > 0) continue;
      this.averages.add(model.read());
      this.left = this.clusters;
      this.owed--;
    }
    return this.owed === 0;
  }
}

/**
 * Runs sampled in turn until each has `target` samples. Changing `key` starts
 * afresh. `derive` turns each run's averages into what is shown.
 */
export function useModelRuns(make: (seed: number) => ModelRun[], key: string, running: boolean, target: number, derive: (mean: Float64Array) => ArrayLike<number> = (m) => m, budgetMs = 9) {
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState(false);
  const state = useRef<{ key: string; runs: ModelRun[]; next: number; seed: number; results: (Measured[] | null)[]; frame: number } | null>(null);
  const start = (seed: number) => {
    const runs = make(seed);
    state.current = { key, runs, next: 0, seed, results: runs.map(() => null), frame: 0 };
  };
  if (state.current?.key !== key) start((state.current?.seed ?? 10) + 1);
  const s = state.current as NonNullable<typeof state.current>;
  useEffect(() => setDone(false), [key]);
  useChunkedLoop(
    (budget) => {
      const now = state.current as NonNullable<typeof state.current>;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const run = now.runs[now.next];
        if (!run.work(deadline, 8)) break;
        now.results[now.next] = run.averages.derive(derive);
        now.next = (now.next + 1) % now.runs.length;
        if (now.next === 0 && run.averages.count >= target) {
          now.runs.forEach((r, i) => (now.results[i] = r.averages.derive(derive)));
          setTick((t) => t + 1);
          return false;
        }
      }
      if (now.frame++ % 4 === 0) setTick((t) => t + 1);
      return true;
    },
    running && !done,
    { budgetMs, onDone: () => setDone(true) },
  );
  const restart = () => {
    start(s.seed + 1);
    setDone(false);
    setTick((t) => t + 1);
  };
  return { results: s.results, runs: s.runs, tick, done, restart, samples: s.runs[s.runs.length - 1]?.averages.count ?? 0 };
}

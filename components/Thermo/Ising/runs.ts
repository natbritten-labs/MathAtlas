'use client';

import { useEffect, useRef, useState } from 'react';
import { type Lattice, type Observables, ISING_TC, Tally, createLattice, energy, magnetisation, wolffSettle, wolffSteps } from '@/lib/thermo/ising';
import { magneticAverages, magnetisationSteps } from '@/lib/thermo/ising-counting';
import { useChunkedLoop } from '../shared/canvas';

/** Long measurements in the background: many lattices at many temperatures, a little at a time. */

export interface Run {
  L: number;
  T: number;
  lat: Lattice;
  tally: Tally;
  /** Clusters between samples; 0 until the lattice has been settled. */
  clusters: number;
  result: Observables | null;
}

function makeRuns(sizes: readonly number[], Ts: readonly number[], seed: number): Run[] {
  return Ts.flatMap((T, i) =>
    sizes.map((L, j) => ({
      L,
      T,
      lat: createLattice(L, seed + 101 * i + 7 * j, T < ISING_TC ? 'up' : 'random'),
      tally: new Tally(L * L, T),
      clusters: 0,
      result: null,
    })),
  );
}

/**
 * Wolff runs at every size and temperature, sampled in turn until each has
 * `target` samples. Changing `sizes` or `Ts` (by identity) starts afresh.
 */
export function useRuns(sizes: readonly number[], Ts: readonly number[], running: boolean, target: number) {
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState(false);
  const state = useRef<{ sizes: readonly number[]; Ts: readonly number[]; runs: Run[]; next: number; seed: number } | null>(null);
  if (!state.current || state.current.sizes !== sizes || state.current.Ts !== Ts) {
    const seed = (state.current?.seed ?? 10) + 1;
    state.current = { sizes, Ts, runs: makeRuns(sizes, Ts, seed), next: 0, seed };
  }
  const s = state.current;
  useEffect(() => setDone(false), [sizes, Ts]);
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const run = s.runs[s.next];
        s.next = (s.next + 1) % s.runs.length;
        if (run.clusters === 0) run.clusters = wolffSettle(run.lat, run.T, 60);
        for (let k = 0; k < 8; k++) {
          wolffSteps(run.lat, run.T, run.clusters);
          run.tally.add(energy(run.lat), magnetisation(run.lat));
        }
        run.result = run.tally.results();
        if (s.next === 0 && run.tally.count >= target) {
          setTick((t) => t + 1);
          return false;
        }
      }
      setTick((t) => t + 1);
      return true;
    },
    running && !done,
    { budgetMs: 9, onDone: () => setDone(true) },
  );
  const restart = () => {
    s.seed++;
    s.runs = makeRuns(sizes, Ts, s.seed);
    s.next = 0;
    setDone(false);
    setTick((t) => t + 1);
  };
  return { runs: s.runs, tick, done, restart, samples: s.runs[s.runs.length - 1].tally.count };
}

export interface MagneticPoint {
  T: number;
  m: number;
  chi: number;
  U: number;
}

/** ⟨|m|⟩, χ and U of an L × L lattice (L ≤ 8), summed exactly over all its states at each temperature, in the background. */
export function useExactMagnetic(L: number, Ts: readonly number[], running: boolean): MagneticPoint[] {
  const [points, setPoints] = useState<MagneticPoint[]>([]);
  const job = useRef<{ L: number; Ts: readonly number[]; found: MagneticPoint[]; work: Generator<void, Float64Array> | null }>({ L, Ts, found: [], work: null });
  useEffect(() => {
    job.current = { L, Ts, found: [], work: null };
    setPoints([]);
  }, [L, Ts]);
  useChunkedLoop(
    (budget) => {
      const j = job.current;
      const deadline = performance.now() + budget;
      while (j.found.length < j.Ts.length && performance.now() < deadline) {
        const T = j.Ts[j.found.length];
        j.work ??= magnetisationSteps(j.L, T);
        const { done, value } = j.work.next();
        if (!done) continue;
        j.found.push({ T, ...magneticAverages(value as Float64Array, T) });
        j.work = null;
        setPoints(j.found.slice());
      }
      return j.found.length < j.Ts.length;
    },
    running && points.length < Ts.length,
    { budgetMs: 4 },
  );
  return points;
}

/** The exact distribution of the number of spins up on an L × L lattice (L ≤ 8), worked out in the background; null until it is ready. */
export function useDistribution(L: number, T: number, running: boolean): Float64Array | null {
  const [found, setFound] = useState<{ L: number; T: number; p: Float64Array } | null>(null);
  const job = useRef<{ L: number; T: number; work: Generator<void, Float64Array> } | null>(null);
  const ready = found?.L === L && found.T === T;
  useChunkedLoop(
    (budget) => {
      if (job.current?.L !== L || job.current.T !== T) job.current = { L, T, work: magnetisationSteps(L, T) };
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const { done, value } = job.current.work.next();
        if (!done) continue;
        setFound({ L, T, p: value as Float64Array });
        job.current = null;
        return false;
      }
      return true;
    },
    running && !ready && L <= 8,
    { budgetMs: 6 },
  );
  return ready ? found.p : null;
}

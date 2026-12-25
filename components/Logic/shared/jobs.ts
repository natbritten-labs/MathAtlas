import type { Formula } from '@/lib/logic/formula';
import type { Context } from '@/lib/logic/kernel';
import { findModel, type Search } from '@/lib/logic/model';
import { prove, type ProofSearch } from '@/lib/logic/prover';
import { compareCircuits, packing, sample3Sat, type Circuit, type Comparison, type Shape } from '@/lib/logic/puzzles';
import { refute, type Outcome } from '@/lib/logic/resolution';
import { Solver } from '@/lib/logic/sat';
import { repeating, tilePatch, type Patch, type Tile } from '@/lib/logic/wang';

export interface PhasePoint {
  ratio: number;
  tried: number;
  yes: number;
  gaveUp: number;
  /** Choices and dead ends of each instance that was settled. */
  effort: number[];
}
export interface PackAnswer {
  status: 'running' | 'packed' | 'impossible' | 'gave-up';
  /** The number of the tile on each open cell. */
  board: Record<number, number> | null;
  conflicts: number;
}

const lay = (placements: readonly number[][], model: readonly boolean[]): Record<number, number> => Object.fromEntries(placements.filter((_, i) => model[i]).flatMap((cells, k) => cells.map((c) => [c, k])));

/** Work that may take more than a moment. Each job yields what it has so far, so it can run in a worker or in slices on the page. */
export const JOBS = {
  *prove(i: { hyps: Context; goal: Formula; classical: boolean }): Generator<ProofSearch> {
    yield prove(i.hyps, i.goal, { classical: i.classical });
  },
  *model(i: { sentences: Formula[]; max: number }): Generator<Search> {
    yield findModel(i.sentences, i.max);
  },
  *refute(i: { sentences: Formula[]; maxSteps: number }): Generator<Outcome> {
    yield refute(i.sentences, i.maxSteps);
  },
  *compare(i: { p: Circuit; q: Circuit }): Generator<Comparison> {
    yield compareCircuits(i.p, i.q);
  },
  *tile(i: { tiles: Tile[]; size: number }): Generator<{ size: number; patch: Patch }> {
    yield { size: i.size, patch: tilePatch(i.tiles, i.size, i.size) };
  },
  /** The smallest patch that repeats for ever. */
  *repeat(i: { tiles: Tile[]; max: number }): Generator<{ block: ReturnType<typeof repeating>; max: number }> {
    yield { block: repeating(i.tiles, i.max), max: i.max };
  },
  *pack(i: { open: number[]; width: number; tiles: Shape[] }): Generator<PackAnswer> {
    const p = packing(new Set(i.open), i.width, i.tiles);
    const s = new Solver(p.variables, p.clauses, { maxConflicts: 60_000 });
    for (;;) {
      const status = s.run(400);
      if (status === 'running') yield { status, board: null, conflicts: s.conflicts };
      else return yield { status: status === 'sat' ? 'packed' : status === 'unsat' ? 'impossible' : 'gave-up', board: status === 'sat' ? lay(p.placements, s.model()) : null, conflicts: s.conflicts };
    }
  },
  *phase(i: { n: number; ratios: number[]; rounds: number; seed: number }): Generator<PhasePoint[]> {
    const points: PhasePoint[] = i.ratios.map((ratio) => ({ ratio, tried: 0, yes: 0, gaveUp: 0, effort: [] }));
    for (let r = 0; r < i.rounds; r++) {
      for (const [k, p] of points.entries()) {
        const s = sample3Sat(i.n, p.ratio, i.seed + 7919 * r + 104729 * k);
        p.tried++;
        if (!s) p.gaveUp++;
        else {
          if (s.sat) p.yes++;
          p.effort.push(s.work);
        }
      }
      yield points;
    }
  },
};
export type JobName = keyof typeof JOBS;
export type JobInput<K extends JobName> = Parameters<(typeof JOBS)[K]>[0];
export type JobOutput<K extends JobName> = ReturnType<(typeof JOBS)[K]> extends Generator<infer T> ? T : never;
export const startJob = <K extends JobName>(name: K, input: JobInput<K>): Generator<JobOutput<K>> => (JOBS[name] as unknown as (i: JobInput<K>) => Generator<JobOutput<K>>)(input);

/**
 * Perko's phenomenon, rebuilt. In 1974 Kenneth Perko showed that two 10-crossing knots of the
 * classical tables were the same knot, although their standard diagrams have different writhes;
 * that refuted the belief that minimal diagrams of a knot share their writhe.
 *
 * This file does not use the historical diagrams. It starts from KnotInfo's diagram of 10_161
 * (writhe 10), makes it worse with a fixed pseudo-random sequence of Reidemeister moves, and lets the
 * greedy simplifier bring it back down. The result is another 10-crossing diagram of the same knot,
 * the same by construction, with writhe 8: a minimal diagram pair of the kind Perko found.
 */
import { type Diagram, writhe } from './diagram';
import { seeded } from './examples';
import { type PathStep, greedyPath } from './hard';
import { r1Add, r2Add, r2AddOptions, r3Move, r3Sites } from './moves';
import { diagramOf, findKnot } from './table';

/** Moves that make a diagram worse: finger moves, the occasional kink, and triangle slides, recorded. */
export function mixPath(d: Diagram, rounds: number, seed: number): PathStep[] {
  const rand = seeded(seed);
  let cur = d;
  const out: PathStep[] = [{ diagram: d, move: 'start' }];
  for (let k = 0; k < rounds; k++) {
    const opts = r2AddOptions(cur);
    if (!opts.length) break;
    cur = r2Add(cur, opts[Math.floor(rand() * opts.length)], rand() < 0.5);
    out.push({ diagram: cur, move: 'R2 (add)' });
    if (rand() < 0.3) {
      cur = r1Add(cur, cur.x[Math.floor(rand() * cur.x.length)][0], rand() < 0.5 ? 1 : -1, rand() < 0.5);
      out.push({ diagram: cur, move: 'R1 (add)' });
    }
    for (let j = 0; j < 4; j++) {
      const sites = r3Sites(cur);
      if (!sites.length) break;
      cur = r3Move(cur, sites[Math.floor(rand() * sites.length)]);
      out.push({ diagram: cur, move: 'R3' });
    }
  }
  return out;
}

/** The seed and number of rounds that lead from KnotInfo's 10_161 to a writhe-8 diagram (found by search). */
const PERKO_SEED = 26;
const PERKO_ROUNDS = 4;

/** Every diagram from KnotInfo's 10_161 up through the tangle and back down to its 10-crossing partner. */
export function perkoPath(): PathStep[] {
  const up = mixPath(diagramOf(findKnot('10_161')!), PERKO_ROUNDS, PERKO_SEED);
  return greedyPath(up[up.length - 1].diagram, 200, up);
}

export const perkoWrithes = (path: readonly PathStep[]) => [writhe(path[0].diagram), writhe(path[path.length - 1].diagram)];

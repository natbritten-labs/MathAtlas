/**
 * Example diagrams built by moves, so they are what they claim to be by construction: a tangled
 * unknot made from a round circle by Reidemeister moves, and the same for any knot.
 */
import type { Diagram } from './diagram';
import { r1Add, r2Add, r2AddOptions, kinkedLoop } from './moves';

/** Small deterministic generator, so a "random" example is the same on server and browser. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Scrambles a diagram with `moves` Reidemeister II moves (and an occasional kink), choosing
 * among all possible moves at random. The knot type cannot change.
 */
export function scramble(d: Diagram, moves: number, seed = 1, kinks = false): Diagram {
  const rand = seeded(seed);
  let cur = d.x.length === 0 ? kinkedLoop(1) : d;
  for (let k = 0; k < moves; k++) {
    const opts = r2AddOptions(cur);
    if (!opts.length) break;
    cur = r2Add(cur, opts[Math.floor(rand() * opts.length)], rand() < 0.5);
    if (kinks && rand() < 0.25) cur = r1Add(cur, cur.x[Math.floor(rand() * cur.x.length)][0], rand() < 0.5 ? 1 : -1);
  }
  return cur;
}

/** An unknot diagram with about 2·moves + 1 crossings, made from a circle. */
export const tangledUnknot = (moves = 4, seed = 7) => scramble({ x: [], sign: [], loops: 1 }, moves, seed);

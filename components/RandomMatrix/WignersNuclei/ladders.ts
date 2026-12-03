/**
 * The two simulated level sequences behind `ResonanceLadder`.
 *
 * BOTH ARE SIMULATED. `repellingLadder` comes from a beta = 1 random matrix;
 * `independentLadder` from independent exponential gaps. Neither contains any
 * measured nuclear resonance energy, and the component says so on screen.
 *
 * Both are renormalised so the mean gap is exactly 1. That is not cosmetic: it
 * removes the only difference a reader could spot without engaging with the
 * statistics, and it is how resonance data is compared with theory in the first
 * place, since the absolute energy scale varies from nucleus to nucleus and
 * carries no information about the pattern.
 */

import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { unfoldSemicircle } from '@/lib/random-matrix/statistics';

interface Ladder {
  /** Level positions, starting at 0, in units of the mean spacing. */
  positions: number[];
  /** The gaps between them; mean exactly 1 by construction. */
  gaps: number[];
  kind: 'repelling' | 'independent';
}

function finish(gaps: number[], kind: Ladder['kind']): Ladder {
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const scaled = gaps.map((g) => g / mean);
  const positions = [0];
  for (const g of scaled) positions.push(positions[positions.length - 1] + g);
  return { positions, gaps: scaled, kind };
}

/** A simulated beta = 1 level sequence with `levels` levels. */
export function repellingLadder(levels: number, seed: number): Ladder {
  const random = makeSeededRandom(seed);
  const gaps: number[] = [];
  while (gaps.length < levels - 1) {
    gaps.push(...unfoldSemicircle(betaEnsembleSpectrum(140, 1, random)));
  }
  return finish(gaps.slice(0, levels - 1), 'repelling');
}

/** A simulated sequence of independent levels — exponential gaps. */
export function independentLadder(levels: number, seed: number): Ladder {
  const random = makeSeededRandom(seed);
  const gaps = Array.from({ length: levels - 1 }, () => {
    let u = 0;
    while (u === 0) u = random();
    return -Math.log(u);
  });
  return finish(gaps, 'independent');
}

/** Summary statistics a reader can check by eye against the diagram. */
export function ladderStats(ladder: Ladder): {
  tight: number;
  wide: number;
  largest: number;
  variance: number;
} {
  return {
    tight: ladder.gaps.filter((g) => g < 0.25).length,
    wide: ladder.gaps.filter((g) => g > 2).length,
    largest: Math.max(...ladder.gaps),
    variance: ladder.gaps.reduce((s, g) => s + (g - 1) ** 2, 0) / ladder.gaps.length,
  };
}

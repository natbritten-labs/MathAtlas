import type { Edge } from '@/lib/linear-algebra/markov';

/** The small graphs of the third demo (at most 6 nodes, so their eigenvalues can be computed exactly). */
export interface SpeedPreset {
  id: string;
  label: string;
  n: number;
  edges: Edge[];
  /** What to look for. */
  note: string;
}

const links = (pairs: [number, number][]): Edge[] => pairs.map(([from, to]) => ({ from, to }));

export const SPEED_PRESETS: SpeedPreset[] = [
  {
    id: 'connected',
    label: 'Well connected',
    n: 5,
    edges: links([
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 0],
      [1, 2],
      [1, 4],
      [2, 0],
      [2, 3],
      [2, 4],
      [3, 1],
      [3, 4],
      [3, 0],
      [4, 0],
      [4, 2],
      [4, 1],
    ]),
    note: 'Every page is a link or two from every other, so the probability mixes fast: |λ₂| is small even without damping, and both runs reach rounding level in a few dozen steps.',
  },
  {
    id: 'clusters',
    label: 'Two clusters, one bridge',
    n: 6,
    edges: links([
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 1],
      [3, 4],
      [3, 5],
      [4, 3],
      [4, 5],
      [5, 3],
      [5, 4],
      [2, 3],
      [3, 2],
    ]),
    note: 'Probability spreads quickly inside each triangle but leaks across the single bridge slowly, so λ₂ is close to 1. Its eigenvector is positive on one cluster and negative on the other: the imbalance between them is the last thing to even out.',
  },
  {
    id: 'cycle',
    label: 'A cycle',
    n: 5,
    edges: links([
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ]),
    note: 'Without damping the probability just goes round: the eigenvalues are the fifth roots of unity, all on the unit circle, and the error never falls. Damping pulls them in to radius exactly d.',
  },
  {
    id: 'trap',
    label: 'A dead end and a trap',
    n: 5,
    edges: links([
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 0],
      [2, 4],
      [4, 4],
    ]),
    note: 'Page 4 has no links out (the surfer jumps anywhere from it) and page 5 links only to itself. Without damping the trap swallows everything, so the steady state is all on page 5; damping lets the surfer escape, and every page keeps a share.',
  },
];

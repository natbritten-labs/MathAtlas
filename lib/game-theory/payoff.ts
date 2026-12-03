/**
 * Payoff matrix utilities for 2-player normal-form games
 */

interface Game2x2 {
  name: string;
  description: string;
  /** payoffs[row][col] = [rowPlayerPayoff, colPlayerPayoff] */
  payoffs: [[number, number], [number, number]][];
  rowLabels: [string, string];
  colLabels: [string, string];
}

interface NashEquilibrium {
  type: 'pure' | 'mixed';
  p: number; // row player probability of first strategy
  q: number; // col player probability of first strategy
  rowPayoff: number;
  colPayoff: number;
}

interface DominanceResult {
  player: 'row' | 'col';
  dominated: number;
  by: number;
  strict: boolean;
}

/**
 * Classic 2x2 games
 */
export const CLASSIC_GAMES: Game2x2[] = [
  {
    name: "Prisoner's Dilemma",
    description: 'Both players are better off cooperating, but individual incentives lead to mutual defection.',
    payoffs: [
      [[3, 3], [0, 5]],
      [[5, 0], [1, 1]],
    ],
    rowLabels: ['Cooperate', 'Defect'],
    colLabels: ['Cooperate', 'Defect'],
  },
  {
    name: 'Chicken (Hawk-Dove)',
    description: 'Two drivers head toward each other. Swerving is safe but embarrassing; both refusing to swerve is catastrophic.',
    payoffs: [
      [[3, 3], [1, 5]],
      [[5, 1], [0, 0]],
    ],
    rowLabels: ['Swerve', 'Straight'],
    colLabels: ['Swerve', 'Straight'],
  },
  {
    name: 'Stag Hunt',
    description: 'Cooperating to hunt a stag gives the best outcome, but hunting rabbit alone is safe.',
    payoffs: [
      [[4, 4], [0, 3]],
      [[3, 0], [3, 3]],
    ],
    rowLabels: ['Stag', 'Rabbit'],
    colLabels: ['Stag', 'Rabbit'],
  },
  {
    name: 'Battle of the Sexes',
    description: 'Both prefer to coordinate, but disagree on which event to attend.',
    payoffs: [
      [[3, 2], [0, 0]],
      [[0, 0], [2, 3]],
    ],
    rowLabels: ['Opera', 'Football'],
    colLabels: ['Opera', 'Football'],
  },
  {
    name: 'Matching Pennies',
    description: 'A zero-sum game — one player wants to match, the other wants to mismatch.',
    payoffs: [
      [[1, -1], [-1, 1]],
      [[-1, 1], [1, -1]],
    ],
    rowLabels: ['Heads', 'Tails'],
    colLabels: ['Heads', 'Tails'],
  },
  {
    name: 'Coordination Game',
    description: 'Both players benefit from choosing the same action.',
    payoffs: [
      [[2, 2], [0, 0]],
      [[0, 0], [2, 2]],
    ],
    rowLabels: ['A', 'B'],
    colLabels: ['A', 'B'],
  },
];

/**
 * Find dominated strategies in a 2x2 game.
 */
export function findDominatedStrategies(payoffs: [[number, number], [number, number]][]): DominanceResult[] {
  const results: DominanceResult[] = [];

  // Check row player: is row 0 dominated by row 1 (or vice versa)?
  const r0_vs_c0 = payoffs[0][0][0];
  const r0_vs_c1 = payoffs[0][1][0];
  const r1_vs_c0 = payoffs[1][0][0];
  const r1_vs_c1 = payoffs[1][1][0];

  if (r1_vs_c0 > r0_vs_c0 && r1_vs_c1 > r0_vs_c1) {
    results.push({ player: 'row', dominated: 0, by: 1, strict: true });
  } else if (r1_vs_c0 >= r0_vs_c0 && r1_vs_c1 >= r0_vs_c1 && (r1_vs_c0 > r0_vs_c0 || r1_vs_c1 > r0_vs_c1)) {
    results.push({ player: 'row', dominated: 0, by: 1, strict: false });
  }

  if (r0_vs_c0 > r1_vs_c0 && r0_vs_c1 > r1_vs_c1) {
    results.push({ player: 'row', dominated: 1, by: 0, strict: true });
  } else if (r0_vs_c0 >= r1_vs_c0 && r0_vs_c1 >= r1_vs_c1 && (r0_vs_c0 > r1_vs_c0 || r0_vs_c1 > r1_vs_c1)) {
    results.push({ player: 'row', dominated: 1, by: 0, strict: false });
  }

  // Check col player: is col 0 dominated by col 1 (or vice versa)?
  const c0_vs_r0 = payoffs[0][0][1];
  const c0_vs_r1 = payoffs[1][0][1];
  const c1_vs_r0 = payoffs[0][1][1];
  const c1_vs_r1 = payoffs[1][1][1];

  if (c1_vs_r0 > c0_vs_r0 && c1_vs_r1 > c0_vs_r1) {
    results.push({ player: 'col', dominated: 0, by: 1, strict: true });
  } else if (c1_vs_r0 >= c0_vs_r0 && c1_vs_r1 >= c0_vs_r1 && (c1_vs_r0 > c0_vs_r0 || c1_vs_r1 > c0_vs_r1)) {
    results.push({ player: 'col', dominated: 0, by: 1, strict: false });
  }

  if (c0_vs_r0 > c1_vs_r0 && c0_vs_r1 > c1_vs_r1) {
    results.push({ player: 'col', dominated: 1, by: 0, strict: true });
  } else if (c0_vs_r0 >= c1_vs_r0 && c0_vs_r1 >= c1_vs_r1 && (c0_vs_r0 > c1_vs_r0 || c0_vs_r1 > c1_vs_r1)) {
    results.push({ player: 'col', dominated: 1, by: 0, strict: false });
  }

  return results;
}

/**
 * Find all Nash equilibria of a 2x2 game.
 * Returns pure strategy NE and mixed strategy NE (if it exists).
 */
export function findNashEquilibria(payoffs: [[number, number], [number, number]][]): NashEquilibrium[] {
  const equilibria: NashEquilibrium[] = [];

  // Pure strategy Nash equilibria: check each cell
  // (i, j) is a pure NE if row i is best response to col j AND col j is best response to row i
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const rowBR = payoffs[1 - i][j][0] <= payoffs[i][j][0]; // row i is at least as good as 1-i against col j
      const colBR = payoffs[i][1 - j][1] <= payoffs[i][j][1]; // col j is at least as good as 1-j against row i
      if (rowBR && colBR) {
        equilibria.push({
          type: 'pure',
          p: i === 0 ? 1 : 0,
          q: j === 0 ? 1 : 0,
          rowPayoff: payoffs[i][j][0],
          colPayoff: payoffs[i][j][1],
        });
      }
    }
  }

  // Mixed strategy Nash equilibrium
  // Row player mixes p on row 0 to make Col indifferent: p * a + (1-p) * c = p * b + (1-p) * d
  // where a,b,c,d are col's payoffs
  const a = payoffs[0][0][1], b = payoffs[0][1][1];
  const c = payoffs[1][0][1], d = payoffs[1][1][1];
  const denomP = (a - b - c + d);

  const e = payoffs[0][0][0], f = payoffs[0][1][0];
  const g = payoffs[1][0][0], h = payoffs[1][1][0];
  const denomQ = (e - f - g + h);

  if (Math.abs(denomP) > 1e-10 && Math.abs(denomQ) > 1e-10) {
    const p = (d - c) / denomP;
    const q = (h - f) / denomQ;

    if (p > 0 && p < 1 && q > 0 && q < 1) {
      const rowPayoff = p * (q * e + (1 - q) * f) + (1 - p) * (q * g + (1 - q) * h);
      const colPayoff = q * (p * a + (1 - p) * c) + (1 - q) * (p * b + (1 - p) * d);
      equilibria.push({
        type: 'mixed',
        p,
        q,
        rowPayoff,
        colPayoff,
      });
    }
  }

  return equilibria;
}

/**
 * Compute best response for row player given col player's mix q.
 * Returns expected payoff for each pure strategy.
 */
export function rowBestResponse(
  payoffs: [[number, number], [number, number]][],
  q: number
): [number, number] {
  const eu0 = q * payoffs[0][0][0] + (1 - q) * payoffs[0][1][0];
  const eu1 = q * payoffs[1][0][0] + (1 - q) * payoffs[1][1][0];
  return [eu0, eu1];
}

/**
 * Compute best response for col player given row player's mix p.
 * Returns expected payoff for each pure strategy.
 */
export function colBestResponse(
  payoffs: [[number, number], [number, number]][],
  p: number
): [number, number] {
  const eu0 = p * payoffs[0][0][1] + (1 - p) * payoffs[1][0][1];
  const eu1 = p * payoffs[0][1][1] + (1 - p) * payoffs[1][1][1];
  return [eu0, eu1];
}

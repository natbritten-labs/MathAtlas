/**
 * Evolutionary game theory: replicator dynamics and spatial games
 */

/**
 * Compute replicator dynamics for an n-strategy population.
 * Returns dx/dt where x is the vector of strategy frequencies on the simplex.
 *
 * Payoff matrix A is n x n: A[i][j] = payoff to strategy i against strategy j
 * dxᵢ/dt = xᵢ(fᵢ - f̄) where fᵢ = (Ax)ᵢ and f̄ = x·f
 */
function replicatorDynamic(x: number[], A: number[][]): number[] {
  const f = A.map(row => row.reduce((sum, a, j) => sum + a * x[j], 0));
  const fBar = x.reduce((sum, xi, i) => sum + xi * f[i], 0);
  return x.map((xi, i) => xi * (f[i] - fBar));
}

/**
 * Simulate a replicator dynamics trajectory for an n-strategy game.
 * Returns time series of frequency vectors.
 * Integrates with RK4: forward Euler spirals outward on the neutrally
 * stable cyclic orbits of games like Rock-Paper-Scissors.
 */
export function simulateReplicator(
  A: number[][],
  x0: number[],
  dt: number = 0.01,
  steps: number = 2000
): { t: number; x: number[] }[] {
  const trajectory: { t: number; x: number[] }[] = [];
  let x = [...x0];

  for (let i = 0; i <= steps; i++) {
    trajectory.push({ t: i * dt, x });
    const k1 = replicatorDynamic(x, A);
    const k2 = replicatorDynamic(x.map((xi, j) => xi + (dt / 2) * k1[j]), A);
    const k3 = replicatorDynamic(x.map((xi, j) => xi + (dt / 2) * k2[j]), A);
    const k4 = replicatorDynamic(x.map((xi, j) => xi + dt * k3[j]), A);
    x = x.map((xi, j) => xi + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    // Project numerical drift back onto the simplex
    x = x.map(xi => Math.max(0, Math.min(1, xi)));
    const total = x.reduce((sum, xi) => sum + xi, 0);
    x = x.map(xi => xi / total);
  }

  return trajectory;
}

/**
 * Preset evolutionary games
 */
export const EVOLUTIONARY_GAMES = {
  hawkDove: {
    name: 'Hawk-Dove',
    A: [
      [-1, 2],
      [0, 1],
    ],
    labels: ['Hawk', 'Dove'],
    description: 'Hawks fight for resources; Doves share. The ESS is a mix.',
  },
  prisonersDilemma: {
    name: "Prisoner's Dilemma",
    A: [
      [3, 0],
      [5, 1],
    ],
    labels: ['Cooperate', 'Defect'],
    description: 'Defection dominates — cooperators go extinct.',
  },
  coordination: {
    name: 'Coordination',
    A: [
      [2, 0],
      [0, 2],
    ],
    labels: ['Strategy A', 'Strategy B'],
    description: 'Two stable equilibria — the population converges to whichever starts with more.',
  },
  rockPaperScissors: {
    name: 'Rock-Paper-Scissors',
    A: [
      [0, -1, 1],
      [1, 0, -1],
      [-1, 1, 0],
    ],
    labels: ['Rock', 'Paper', 'Scissors'],
    description: 'Cyclic dominance creates orbits around the center of the simplex.',
  },
} as const;

/**
 * Run a spatial game on a grid. Each cell plays its neighbors,
 * then adopts the strategy of the highest-scoring neighbor.
 * Returns the next generation grid.
 */
export function spatialGameStep(
  grid: number[][],
  A: number[][],
  _numStrategies: number
): number[][] {
  const rows = grid.length;
  const cols = grid[0].length;
  const scores: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));

  // Compute scores
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const myStrat = grid[r][c];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = (r + dr + rows) % rows;
          const nc = (c + dc + cols) % cols;
          scores[r][c] += A[myStrat][grid[nr][nc]];
        }
      }
    }
  }

  // Update: adopt strategy of best-scoring neighbor (including self)
  const newGrid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let bestScore = scores[r][c];
      let bestStrat = grid[r][c];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = (r + dr + rows) % rows;
          const nc = (c + dc + cols) % cols;
          if (scores[nr][nc] > bestScore) {
            bestScore = scores[nr][nc];
            bestStrat = grid[nr][nc];
          }
        }
      }
      newGrid[r][c] = bestStrat;
    }
  }

  return newGrid;
}

/**
 * Initialize a random grid for spatial games.
 */
export function randomGrid(rows: number, cols: number, numStrategies: number): number[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => Math.floor(Math.random() * numStrategies))
  );
}

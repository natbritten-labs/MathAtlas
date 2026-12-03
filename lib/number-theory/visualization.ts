import type { HasseDiagramNode } from "./types";

/**
 * Convert a number to a grid position (0-indexed, row-major order).
 *
 * @param n   - The 0-based index into the grid.
 * @param cols - Number of columns in the grid.
 * @returns The row and column of the cell.
 */
export function numberToGridPosition(
  n: number,
  cols: number
): { row: number; col: number } {
  const row = Math.floor(n / cols);
  const col = n % cols;
  return { row, col };
}

/**
 * Compute the (x, y) position of integer n in an Ulam spiral.
 *
 * The spiral starts at the center with n = 1 at (0, 0) and proceeds:
 *   right → up → left → down → right → …
 *
 * Each "shell" k (k = 1, 2, 3, …) adds a ring around the previous ones.
 * Shell k starts at the number (2k−1)² + 1 and ends at (2k+1)².
 *
 * Layout for small n:
 *
 *   17  16  15  14  13
 *   18   5   4   3  12
 *   19   6   1   2  11
 *   20   7   8   9  10
 *   21  22  23  24  25
 *
 * @param n - Positive integer (n ≥ 1).
 * @returns Cartesian coordinates relative to center (0, 0).
 */
export function ulamSpiralPosition(n: number): { x: number; y: number } {
  if (n === 1) return { x: 0, y: 0 };

  // Determine which shell (ring) n belongs to.
  // Shell k contains numbers from (2k−1)² + 1  to  (2k+1)².
  // The side length of shell k is 2k.
  const k = Math.ceil((Math.sqrt(n) - 1) / 2);
  const sideLength = 2 * k;

  // Position within the shell (0-based).
  // The shell starts at (2k−1)² + 1.
  const shellStart = (2 * k - 1) ** 2 + 1;
  const pos = n - shellStart;

  // Which leg of the shell and offset within that leg.
  const leg = Math.floor(pos / sideLength);
  const offset = pos % sideLength;

  // Starting corner of each leg (the first cell of that leg):
  //   leg 0 (right side, going up):   starts at ( k, -(k-1) )
  //   leg 1 (top side, going left):   starts at ( k,  k )
  //   leg 2 (left side, going down):  starts at (-k,  k )
  //   leg 3 (bottom side, going right): starts at (-k, -k )
  switch (leg) {
    case 0: // right column, moving up
      return { x: k, y: -k + 1 + offset };
    case 1: // top row, moving left
      return { x: k - 1 - offset, y: k };
    case 2: // left column, moving down
      return { x: -k, y: k - 1 - offset };
    case 3: // bottom row, moving right
      return { x: -k + 1 + offset, y: -k };
    default:
      return { x: 0, y: 0 };
  }
}

/**
 * Sacks spiral: place integer n at angle θ = 2π√n and radius r = √n.
 *
 * This is a continuous variant of the Ulam spiral where perfect squares
 * line up along the positive x-axis (θ is a multiple of 2π for perfect
 * squares).
 *
 * @param n - Non-negative integer.
 * @returns Both Cartesian (x, y) and polar (r, theta) coordinates.
 */
export function sacksSpiral(
  n: number
): { x: number; y: number; r: number; theta: number } {
  const r = Math.sqrt(n);
  const theta = 2 * Math.PI * r; // 2π√n
  const x = r * Math.cos(theta);
  const y = r * Math.sin(theta);
  return { x, y, r, theta };
}

/**
 * Layout the divisor lattice (Hasse diagram) of n.
 *
 * Each divisor of n becomes a node. The "level" of a divisor d is the
 * total number of prime factors of d counted with multiplicity (i.e. Ω(d)).
 * So 1 is at level 0, primes at level 1, p² and pq at level 2, etc.
 *
 * Nodes at the same level are spread evenly across the horizontal axis.
 * The vertical axis corresponds to the level.
 *
 * Divisors are computed locally to avoid circular dependencies.
 *
 * @param n - Positive integer (n ≥ 1).
 * @returns Array of HasseDiagramNode objects with layout positions.
 */
export function hasseDiagramLayout(n: number): HasseDiagramNode[] {
  // --- Compute all divisors of n ---
  const divisors: number[] = [];
  if (n >= 1) {
    for (let i = 1; i * i <= n; i++) {
      if (n % i === 0) {
        divisors.push(i);
        if (i !== n / i) {
          divisors.push(n / i);
        }
      }
    }
  }
  divisors.sort((a, b) => a - b);

  // --- Compute Ω(d): number of prime factors with multiplicity ---
  function bigOmega(d: number): number {
    let count = 0;
    let remaining = d;
    for (let p = 2; p * p <= remaining; p++) {
      while (remaining % p === 0) {
        count++;
        remaining /= p;
      }
    }
    if (remaining > 1) {
      count++;
    }
    return count;
  }

  // --- Group divisors by level ---
  const levelMap = new Map<number, number[]>();
  let maxLevel = 0;

  for (const d of divisors) {
    const level = bigOmega(d);
    if (level > maxLevel) maxLevel = level;
    const group = levelMap.get(level);
    if (group) {
      group.push(d);
    } else {
      levelMap.set(level, [d]);
    }
  }

  // --- Assign positions ---
  // y: level (0 at bottom, maxLevel at top … or simply level value).
  // x: evenly spaced within each level, centered at 0.
  const nodes: HasseDiagramNode[] = [];

  for (const [level, group] of levelMap.entries()) {
    const count = group.length;
    for (let i = 0; i < count; i++) {
      // Spread nodes in [-0.5*(count-1) .. +0.5*(count-1)] so they are
      // centered at x = 0 with unit spacing.
      const x = count === 1 ? 0 : i - (count - 1) / 2;
      const y = level;
      nodes.push({ value: group[i], x, y, level });
    }
  }

  return nodes;
}

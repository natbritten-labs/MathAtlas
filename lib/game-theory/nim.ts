/**
 * Nim and Sprague-Grundy theory
 */

export interface NimState {
  heaps: number[];
}

/**
 * Compute the Grundy number (nim-value) of a position.
 * For standard Nim, this is the XOR of all heap sizes.
 */
export function nimValue(state: NimState): number {
  return state.heaps.reduce((xor, h) => xor ^ h, 0);
}

/**
 * Determine if the current position is a winning position
 * (the player about to move can force a win).
 */
export function isWinningPosition(state: NimState): boolean {
  return nimValue(state) !== 0;
}

/**
 * Find the optimal move for the current player.
 * Returns { heap, take } or null if in a losing position.
 */
export function findOptimalMove(state: NimState): { heap: number; take: number } | null {
  const xor = nimValue(state);
  if (xor === 0) return null; // losing position, no optimal move

  for (let i = 0; i < state.heaps.length; i++) {
    const target = state.heaps[i] ^ xor;
    if (target < state.heaps[i]) {
      return { heap: i, take: state.heaps[i] - target };
    }
  }

  return null;
}

/**
 * Make a move: remove `take` objects from `heap`.
 */
export function makeMove(state: NimState, heap: number, take: number): NimState {
  const newHeaps = [...state.heaps];
  newHeaps[heap] -= take;
  return { heaps: newHeaps };
}

/**
 * Check if the game is over (all heaps empty).
 */
export function isGameOver(state: NimState): boolean {
  return state.heaps.every(h => h === 0);
}

/**
 * Format a number as binary string with padding.
 */
export function toBinaryString(n: number, bits: number = 4): string {
  return n.toString(2).padStart(bits, '0');
}

/**
 * Preset Nim configurations
 */
export const NIM_PRESETS = [
  { name: 'Classic (3-4-5)', heaps: [3, 4, 5] },
  { name: 'Simple (1-2-3)', heaps: [1, 2, 3] },
  { name: 'Two heaps (4-7)', heaps: [4, 7] },
  { name: 'Four heaps (1-3-5-7)', heaps: [1, 3, 5, 7] },
  { name: 'Balanced (5-5-5)', heaps: [5, 5, 5] },
] as const;

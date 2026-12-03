import { CubeState, Face, Color } from '../types';

/**
 * Interface for a sticker difference
 */
interface StickerDifference {
  face: Face;
  index: number;
  color1: Color;
  color2: Color;
}

/**
 * Compare two cube states and return differences
 * @param state1 - First cube state
 * @param state2 - Second cube state
 * @returns Array of differences between the two states
 */
export function compareCubeStates(
  state1: CubeState,
  state2: CubeState
): StickerDifference[] {
  const differences: StickerDifference[] = [];
  const faces: Face[] = ['U', 'D', 'L', 'R', 'F', 'B'];

  faces.forEach(face => {
    state1[face].forEach((color1, index) => {
      const color2 = state2[face][index];
      if (color1 !== color2) {
        differences.push({
          face,
          index,
          color1,
          color2,
        });
      }
    });
  });

  return differences;
}

/**
 * Check if two cube states are identical
 * @param state1 - First cube state
 * @param state2 - Second cube state
 * @returns True if states are identical
 */
export function areCubeStatesEqual(state1: CubeState, state2: CubeState): boolean {
  return compareCubeStates(state1, state2).length === 0;
}

/**
 * Create a set of difference keys for quick lookup
 * Used for highlighting different stickers in the UI
 * @param differences - Array of sticker differences
 * @returns Set of "face:index" keys
 */
export function createDifferenceSet(differences: StickerDifference[]): Set<string> {
  return new Set(differences.map(d => `${d.face}:${d.index}`));
}


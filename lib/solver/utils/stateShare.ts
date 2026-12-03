/**
 * State Sharing Utilities
 *
 * Encode and decode cube states and move sequences for URL sharing
 */

import type { CubeState, Move } from '../types';
import { validateCubeState } from '@/lib/solver';

/**
 * Encode a cube state to a compact base64 string
 */
export function encodeCubeState(state: CubeState): string {
  try {
    const json = JSON.stringify(state);
    // Convert to base64 for URL safety
    if (typeof btoa !== 'undefined') {
      return btoa(json);
    } else {
      // Node.js environment
      return Buffer.from(json).toString('base64');
    }
  } catch {
    throw new Error('Failed to encode cube state');
  }
}

/**
 * Decode a cube state from a base64 string
 */
export function decodeCubeState(encoded: string): CubeState {
  try {
    let json: string;
    if (typeof atob !== 'undefined') {
      json = atob(encoded);
    } else {
      // Node.js environment
      json = Buffer.from(encoded, 'base64').toString();
    }
    const state = JSON.parse(json) as CubeState;

    // Validate the decoded state
    const validation = validateCubeState(state);
    if (!validation.valid) {
      throw new Error(`Invalid cube state: ${validation.errors.join(', ')}`);
    }

    return state;
  } catch {
    throw new Error('Failed to decode cube state');
  }
}

/**
 * Encode a move sequence to a URL-friendly string
 */
export function encodeMoves(moves: Move[]): string {
  return moves.join(' ').replace(/'/g, 'p'); // Replace ' with p for URL safety
}

/**
 * Decode a move sequence from a URL string
 */
export function decodeMoves(encoded: string): Move[] {
  if (!encoded || encoded.trim() === '') {
    return [];
  }

  return encoded
    .replace(/p/g, "'") // Restore ' from p
    .split(/\s+/)
    .filter(m => m.length > 0) as Move[];
}

/**
 * Generate a shareable URL with cube state and moves
 */
export function generateShareURL(
  baseURL: string,
  state: CubeState,
  moves: Move[] = []
): string {
  const url = new URL(baseURL);
  url.searchParams.set('state', encodeCubeState(state));

  if (moves.length > 0) {
    url.searchParams.set('moves', encodeMoves(moves));
  }

  return url.toString();
}

/**
 * Parse a shareable URL to extract cube state and moves
 */
export function parseShareURL(url: string): {
  state: CubeState | null;
  moves: Move[];
} {
  try {
    const urlObj = new URL(url);
    const stateParam = urlObj.searchParams.get('state');
    const movesParam = urlObj.searchParams.get('moves');

    const state = stateParam ? decodeCubeState(stateParam) : null;
    const moves = movesParam ? decodeMoves(movesParam) : [];

    return { state, moves };
  } catch {
    return { state: null, moves: [] };
  }
}

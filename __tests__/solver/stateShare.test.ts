import { describe, it, expect, beforeEach } from 'vitest';
import {
  encodeCubeState,
  decodeCubeState,
  encodeMoves,
  decodeMoves,
  generateShareURL,
  parseShareURL,
} from '@/lib/solver/utils/stateShare';
import { RubiksCube, applyMoves } from '@/lib/solver';
import type { CubeState, Move } from '@/lib/solver/types';

describe('State Sharing Utilities', () => {
  let solvedState: CubeState;
  let scrambledState: CubeState;

  beforeEach(() => {
    // Get a solved cube state
    solvedState = new RubiksCube().getState();

    // Get a scrambled cube state
    const scrambledCube = new RubiksCube();
    applyMoves(scrambledCube, ['R', 'U', "R'", "U'"]);
    scrambledState = scrambledCube.getState();
  });

  describe('encodeCubeState / decodeCubeState', () => {
    it('should encode a cube state to base64 string', () => {
      const encoded = encodeCubeState(solvedState);
      expect(typeof encoded).toBe('string');
      expect(encoded.length).toBeGreaterThan(0);
      // Base64 should only contain valid characters
      expect(encoded).toMatch(/^[A-Za-z0-9+/=]+$/);
    });

    it('should decode a cube state from base64 string', () => {
      const encoded = encodeCubeState(solvedState);
      const decoded = decodeCubeState(encoded);
      expect(decoded).toEqual(solvedState);
    });

    it('should round-trip encode/decode for solved cube', () => {
      const encoded = encodeCubeState(solvedState);
      const decoded = decodeCubeState(encoded);
      expect(decoded).toEqual(solvedState);
    });

    it('should round-trip encode/decode for scrambled cube', () => {
      const encoded = encodeCubeState(scrambledState);
      const decoded = decodeCubeState(encoded);
      expect(decoded).toEqual(scrambledState);
    });

    it('should throw error for invalid base64 string', () => {
      expect(() => decodeCubeState('not-valid-base64!!!')).toThrow();
    });

    it('should throw error for invalid cube state JSON', () => {
      const invalidJSON = btoa('{"invalid": "data"}');
      expect(() => decodeCubeState(invalidJSON)).toThrow();
    });

    it('should validate decoded cube state', () => {
      // Create an invalid state (wrong color count)
      const invalidState = {
        ...solvedState,
        U: ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'R'], // Wrong color on U face
      };
      const encoded = btoa(JSON.stringify(invalidState));
      expect(() => decodeCubeState(encoded)).toThrow();
    });
  });

  describe('encodeMoves / decodeMoves', () => {
    it('should encode moves to space-separated string', () => {
      const moves: Move[] = ['R', 'U', 'F', 'L'];
      const encoded = encodeMoves(moves);
      expect(encoded).toBe('R U F L');
    });

    it('should replace prime notation with p', () => {
      const moves: Move[] = ["R'", "U'", "F'"];
      const encoded = encodeMoves(moves);
      expect(encoded).toBe('Rp Up Fp');
      expect(encoded).not.toContain("'");
    });

    it('should handle double moves', () => {
      const moves: Move[] = ['R2', 'U2', 'F2'];
      const encoded = encodeMoves(moves);
      expect(encoded).toBe('R2 U2 F2');
    });

    it('should handle mixed notation', () => {
      const moves: Move[] = ['R', "U'", 'F2', "L'", 'D', 'B2'];
      const encoded = encodeMoves(moves);
      expect(encoded).toBe('R Up F2 Lp D B2');
    });

    it('should decode moves from encoded string', () => {
      const encoded = 'R Up F2 Lp D B2';
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(['R', "U'", 'F2', "L'", 'D', 'B2']);
    });

    it('should round-trip encode/decode moves', () => {
      const original: Move[] = ['R', "U'", 'F2', "L'", 'D', 'B2'];
      const encoded = encodeMoves(original);
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(original);
    });

    it('should handle empty move array', () => {
      const encoded = encodeMoves([]);
      expect(encoded).toBe('');

      const decoded = decodeMoves('');
      expect(decoded).toEqual([]);
    });

    it('should handle whitespace in encoded string', () => {
      const decoded = decodeMoves('  R   U   F  ');
      expect(decoded).toEqual(['R', 'U', 'F']);
    });

    it('should handle Sexy Move sequence', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'"];
      const encoded = encodeMoves(moves);
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(moves);
    });
  });

  describe('generateShareURL / parseShareURL', () => {
    const baseURL = 'https://example.com/playground';

    it('should generate URL with cube state', () => {
      const url = generateShareURL(baseURL, solvedState);
      expect(url).toContain('state=');
      expect(url).toContain('https://example.com/playground');
    });

    it('should generate URL with cube state and moves', () => {
      const moves: Move[] = ['R', 'U', "F'"];
      const url = generateShareURL(baseURL, solvedState, moves);
      expect(url).toContain('state=');
      expect(url).toContain('moves=');
    });

    it('should parse URL with state only', () => {
      const url = generateShareURL(baseURL, solvedState);
      const parsed = parseShareURL(url);
      expect(parsed.state).toEqual(solvedState);
      expect(parsed.moves).toEqual([]);
    });

    it('should parse URL with state and moves', () => {
      const moves: Move[] = ['R', 'U', "F'", 'L2'];
      const url = generateShareURL(baseURL, solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.state).toEqual(solvedState);
      expect(parsed.moves).toEqual(moves);
    });

    it('should round-trip generate/parse URL', () => {
      const moves: Move[] = ['R', "U'", 'F2', "L'"];
      const url = generateShareURL(baseURL, scrambledState, moves);
      const parsed = parseShareURL(url);

      expect(parsed.state).toEqual(scrambledState);
      expect(parsed.moves).toEqual(moves);
    });

    it('should handle URL without moves parameter', () => {
      const url = `${baseURL}?state=${encodeCubeState(solvedState)}`;
      const parsed = parseShareURL(url);
      expect(parsed.state).toEqual(solvedState);
      expect(parsed.moves).toEqual([]);
    });

    it('should return null state for invalid URL', () => {
      const parsed = parseShareURL('not-a-valid-url');
      expect(parsed.state).toBeNull();
      expect(parsed.moves).toEqual([]);
    });

    it('should return null state for invalid state parameter', () => {
      const url = `${baseURL}?state=invalid-data`;
      const parsed = parseShareURL(url);
      expect(parsed.state).toBeNull();
      expect(parsed.moves).toEqual([]);
    });

    it('should handle URL with empty moves parameter', () => {
      const url = `${baseURL}?state=${encodeCubeState(solvedState)}&moves=`;
      const parsed = parseShareURL(url);
      expect(parsed.state).toEqual(solvedState);
      expect(parsed.moves).toEqual([]);
    });

    it('should preserve URL-encoded characters', () => {
      const moves: Move[] = ['R', "U'", "F'", 'L2', "D'", 'B2'];
      const url = generateShareURL(baseURL, solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.moves).toEqual(moves);
    });
  });

  describe('Edge Cases & Error Handling', () => {
    it('should handle very long move sequences in URL', () => {
      const moves: Move[] = Array(50).fill('R').concat(Array(50).fill("U'")) as Move[];
      const url = generateShareURL('https://example.com', solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.moves).toEqual(moves);
    });

    it('should handle all face moves in sequence', () => {
      const moves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', "R'", "U'", "F'", "L'", "D'", "B'"];
      const encoded = encodeMoves(moves);
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(moves);
    });

    it('should handle all double moves', () => {
      const moves: Move[] = ['R2', 'U2', 'F2', 'L2', 'D2', 'B2'];
      const encoded = encodeMoves(moves);
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(moves);
    });

    it('should preserve state equality after multiple encode/decode cycles', () => {
      let state = scrambledState;
      for (let i = 0; i < 10; i++) {
        const encoded = encodeCubeState(state);
        state = decodeCubeState(encoded);
      }
      expect(state).toEqual(scrambledState);
    });

    it('should preserve moves after multiple encode/decode cycles', () => {
      let moves: Move[] = ['R', "U'", 'F2', "L'", 'D', 'B2'];
      for (let i = 0; i < 10; i++) {
        const encoded = encodeMoves(moves);
        moves = decodeMoves(encoded);
      }
      expect(moves).toEqual(['R', "U'", 'F2', "L'", 'D', 'B2']);
    });

    it('should handle state with all different colors', () => {
      // Each sticker is different from its neighbors
      const encoded = encodeCubeState(scrambledState);
      const decoded = decodeCubeState(encoded);
      expect(decoded).toEqual(scrambledState);
    });
  });

  describe('Real-world Scenarios', () => {
    it('should handle Sexy Move pattern', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'"];
      const url = generateShareURL('https://example.com/playground', solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.moves).toEqual(moves);
    });

    it('should handle Sune algorithm', () => {
      const moves: Move[] = ['R', 'U', "R'", 'U', 'R', 'U2', "R'"];
      const url = generateShareURL('https://example.com/playground', solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.moves).toEqual(moves);
    });

    it('should handle commutator pattern', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'", "R'", "F'", 'R', 'F'];
      const encoded = encodeMoves(moves);
      const decoded = decodeMoves(encoded);
      expect(decoded).toEqual(moves);
    });

    it('should handle T-perm algorithm', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"];
      const url = generateShareURL('https://example.com', solvedState, moves);
      const parsed = parseShareURL(url);
      expect(parsed.moves).toEqual(moves);
    });

    it('should share and restore scrambled cube with history', () => {
      // Simulate a user scrambling and sharing their progress
      const scrambleMoves: Move[] = ['R', "U'", 'F2', 'L', "D'", 'B2', 'R', 'U'];
      const url = generateShareURL('https://example.com/playground', scrambledState, scrambleMoves);

      // Another user loads the URL
      const parsed = parseShareURL(url);
      expect(parsed.state).toEqual(scrambledState);
      expect(parsed.moves).toEqual(scrambleMoves);
    });

    it('should handle bookmark scenario - save and reload', () => {
      // User does some moves and bookmarks
      const userMoves: Move[] = ['R', 'U', "R'", 'U', 'R', 'U2', "R'", 'U'];
      const bookmarkURL = generateShareURL('https://mathatlas.com/playground', scrambledState, userMoves);

      // User returns later and loads bookmark
      const restored = parseShareURL(bookmarkURL);
      expect(restored.state).toEqual(scrambledState);
      expect(restored.moves).toEqual(userMoves);
    });
  });

  describe('URL Safety', () => {
    it('should produce URL-safe encoded state', () => {
      const encoded = encodeCubeState(solvedState);
      const url = `https://example.com?state=${encoded}`;
      const urlObj = new URL(url);
      expect(urlObj.searchParams.get('state')).toBe(encoded);
    });

    it('should handle special characters in URL params', () => {
      const moves: Move[] = ["R'", "U'", "F'", "L'", "D'", "B'"];
      const url = generateShareURL('https://example.com', solvedState, moves);
      expect(url).not.toContain("'"); // Should be replaced with 'p'
    });

    it('should decode URL params correctly after browser encoding', () => {
      const moves: Move[] = ['R', "U'", 'F2'];
      const url = generateShareURL('https://example.com', solvedState, moves);

      // Simulate browser URL encoding/decoding
      const encodedURL = encodeURI(url);
      const decodedURL = decodeURI(encodedURL);

      const parsed = parseShareURL(decodedURL);
      expect(parsed.moves).toEqual(moves);
    });
  });
});

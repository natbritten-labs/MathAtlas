import type { Move } from '../types';
import { invertMove } from '../core/moves';

/**
 * Formula utilities for parsing and generating commutators and conjugates
 * Used in Group Theory demonstrations
 */

/**
 * Generate a commutator [A, B] = A B A' B'
 *
 * @param a - First move sequence
 * @param b - Second move sequence
 * @returns The commutator sequence: A B A' B'
 *
 * @example
 * generateCommutator(['R'], ['U']) // Returns: ['R', 'U', "R'", "U'"]
 * generateCommutator(['R', 'U'], ['F']) // Returns: ['R', 'U', 'F', "U'", "R'", "F'"]
 */
export function generateCommutator(a: Move[], b: Move[]): Move[] {
  const aInverse = a.map(invertMove).reverse();
  const bInverse = b.map(invertMove).reverse();

  return [...a, ...b, ...aInverse, ...bInverse];
}

/**
 * Generate a conjugate: A B A'
 * Also called "setup-solve-undo" pattern
 *
 * @param setup - Setup moves (A)
 * @param algorithm - Algorithm to perform (B)
 * @returns The conjugate sequence: A B A'
 *
 * @example
 * generateConjugate(['R'], ['U', "U'"]) // Returns: ['R', 'U', "U'", "R'"]
 * generateConjugate(['F', 'R'], ['U']) // Returns: ['F', 'R', 'U', "R'", "F'"]
 */
export function generateConjugate(setup: Move[], algorithm: Move[]): Move[] {
  const setupInverse = setup.map(invertMove).reverse();

  return [...setup, ...algorithm, ...setupInverse];
}

/**
 * Parse commutator notation: [A, B] → A B A' B'
 *
 * Supports:
 * - [R, U] → R U R' U'
 * - [R U, F] → R U F U' R' F'
 * - Nested: [[R, U], D] → [R U R' U', D] → ...
 *
 * @param notation - Commutator in bracket notation
 * @returns Array of moves
 *
 * @example
 * parseCommutator("[R, U]") // Returns: ['R', 'U', "R'", "U'"]
 * parseCommutator("[R U, F D]") // Returns commutator of "R U" and "F D"
 */
export function parseCommutator(notation: string): Move[] {
  // Remove spaces for easier parsing
  const clean = notation.trim();

  // Check if it's a valid commutator format
  if (!clean.startsWith('[') || !clean.endsWith(']')) {
    throw new Error('Commutator must be in format [A, B]');
  }

  // Remove outer brackets
  const inner = clean.slice(1, -1);

  // Find the comma that separates A and B (not inside nested brackets)
  const commaIndex = findTopLevelComma(inner);

  if (commaIndex === -1) {
    throw new Error('Commutator must contain a comma: [A, B]');
  }

  // Split into A and B
  const aPart = inner.slice(0, commaIndex).trim();
  const bPart = inner.slice(commaIndex + 1).trim();

  // Parse each part (could be nested commutators)
  const a = parseFormula(aPart);
  const b = parseFormula(bPart);

  return generateCommutator(a, b);
}

/**
 * Parse conjugate notation: A (B) → A B A'
 *
 * @param notation - Conjugate with parentheses
 * @returns Array of moves
 *
 * @example
 * parseConjugate("R (U U')") // Returns: ['R', 'U', "U'", "R'"]
 */
export function parseConjugate(notation: string): Move[] {
  const clean = notation.trim();

  // Find parentheses
  const openParen = clean.indexOf('(');
  const closeParen = clean.lastIndexOf(')');

  if (openParen === -1 || closeParen === -1) {
    throw new Error('Conjugate must contain parentheses: A (B)');
  }

  const setupPart = clean.slice(0, openParen).trim();
  const algorithmPart = clean.slice(openParen + 1, closeParen).trim();

  const setup = parseFormula(setupPart);
  const algorithm = parseFormula(algorithmPart);

  return generateConjugate(setup, algorithm);
}

/**
 * Parse a general formula (handles commutators, conjugates, or plain moves)
 *
 * @param formula - Formula string
 * @returns Array of moves
 *
 * @example
 * parseFormula("R U R' U'") // Returns: ['R', 'U', "R'", "U'"]
 * parseFormula("[R, U]") // Returns commutator
 * parseFormula("R (U)") // Returns conjugate
 */
export function parseFormula(formula: string): Move[] {
  const clean = formula.trim();

  if (!clean) {
    return [];
  }

  // Check if it's a commutator
  if (clean.startsWith('[')) {
    return parseCommutator(clean);
  }

  // Check if it's a conjugate
  if (clean.includes('(')) {
    return parseConjugate(clean);
  }

  // Otherwise, parse as space-separated moves
  return clean
    .split(/\s+/)
    .filter(m => m.length > 0)
    .map(m => {
      // Validate move format
      if (!/^[UDLRFB]['2]?$/.test(m)) {
        throw new Error(`Invalid move: ${m}`);
      }
      return m as Move;
    });
}

/**
 * Find the top-level comma in a string (not inside brackets)
 * Used for parsing nested commutators
 *
 * @param str - String to search
 * @returns Index of comma, or -1 if not found
 */
function findTopLevelComma(str: string): number {
  let depth = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (char === '[') {
      depth++;
    } else if (char === ']') {
      depth--;
    } else if (char === ',' && depth === 0) {
      return i;
    }
  }

  return -1;
}

/**
 * Get a display name for a common commutator
 *
 * @param a - First sequence
 * @param b - Second sequence
 * @returns Display name if known, null otherwise
 */
export function getCommutatorName(a: Move[], b: Move[]): string | null {
  const key = `${a.join(' ')}|${b.join(' ')}`;

  const knownCommutators: Record<string, string> = {
    'R|U': 'Sexy Move',
    'R U|F': 'Common Corner 3-Cycle',
    'R|U2': 'R-U2 Commutator',
    'F|R': 'Edge Swap Commutator',
  };

  return knownCommutators[key] || null;
}

/**
 * Format a move sequence as commutator notation
 *
 * @param a - First sequence
 * @param b - Second sequence
 * @returns Commutator notation string
 *
 * @example
 * formatAsCommutator(['R'], ['U']) // Returns: "[R, U]"
 */
export function formatAsCommutator(a: Move[], b: Move[]): string {
  const aStr = a.join(' ');
  const bStr = b.join(' ');
  return `[${aStr}, ${bStr}]`;
}

/**
 * Format a move sequence as conjugate notation
 *
 * @param setup - Setup moves
 * @param algorithm - Algorithm moves
 * @returns Conjugate notation string
 *
 * @example
 * formatAsConjugate(['R'], ['U']) // Returns: "R (U)"
 */
export function formatAsConjugate(setup: Move[], algorithm: Move[]): string {
  const setupStr = setup.join(' ');
  const algStr = algorithm.join(' ');
  return `${setupStr} (${algStr})`;
}

/**
 * Check if a sequence is a commutator
 * A sequence is a commutator if it has the form A B A' B'
 *
 * @param moves - Move sequence to check
 * @returns True if it's a commutator pattern
 */
export function isCommutatorPattern(moves: Move[]): boolean {
  // Must have at least 4 moves and even length
  if (moves.length < 4 || moves.length % 2 !== 0) {
    return false;
  }

  // Try different split points to find a valid commutator pattern
  // A commutator [A, B] has form: A B A' B'
  // We need to find where A ends and B begins
  for (let aLen = 1; aLen <= moves.length / 2; aLen++) {
    for (let bLen = 1; bLen <= moves.length / 2; bLen++) {
      // Check if this split makes a valid commutator
      if (aLen + bLen + aLen + bLen !== moves.length) {
        continue;
      }

      const a = moves.slice(0, aLen);
      const b = moves.slice(aLen, aLen + bLen);
      const aInv = moves.slice(aLen + bLen, aLen + bLen + aLen);
      const bInv = moves.slice(aLen + bLen + aLen);

      // Check if second half is inverse of first half
      const expectedAInv = a.map(invertMove).reverse();
      const expectedBInv = b.map(invertMove).reverse();

      if (
        JSON.stringify(aInv) === JSON.stringify(expectedAInv) &&
        JSON.stringify(bInv) === JSON.stringify(expectedBInv)
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Decompose a commutator into its A and B parts
 *
 * @param moves - Commutator sequence
 * @returns {a, b} parts, or null if not a commutator
 */
export function decomposeCommutator(moves: Move[]): { a: Move[]; b: Move[] } | null {
  // Must have at least 4 moves and even length
  if (moves.length < 4 || moves.length % 2 !== 0) {
    return null;
  }

  // Try different split points to find a valid commutator pattern
  for (let aLen = 1; aLen <= moves.length / 2; aLen++) {
    for (let bLen = 1; bLen <= moves.length / 2; bLen++) {
      // Check if this split makes a valid commutator
      if (aLen + bLen + aLen + bLen !== moves.length) {
        continue;
      }

      const a = moves.slice(0, aLen);
      const b = moves.slice(aLen, aLen + bLen);
      const aInv = moves.slice(aLen + bLen, aLen + bLen + aLen);
      const bInv = moves.slice(aLen + bLen + aLen);

      // Check if second half is inverse of first half
      const expectedAInv = a.map(invertMove).reverse();
      const expectedBInv = b.map(invertMove).reverse();

      if (
        JSON.stringify(aInv) === JSON.stringify(expectedAInv) &&
        JSON.stringify(bInv) === JSON.stringify(expectedBInv)
      ) {
        return { a, b };
      }
    }
  }

  return null;
}

import { describe, it, expect } from 'vitest';
import {
  generateCommutator,
  generateConjugate,
  parseCommutator,
  parseConjugate,
  parseFormula,
  formatAsCommutator,
  formatAsConjugate,
  isCommutatorPattern,
  decomposeCommutator,
  getCommutatorName,
} from '@/lib/solver/utils/formulas';
import type { Move } from '@/lib/solver/types';

describe('Formula Parser - Commutators', () => {
  describe('generateCommutator', () => {
    it('should generate simple commutator [R, U]', () => {
      const result = generateCommutator(['R'], ['U']);
      expect(result).toEqual(['R', 'U', "R'", "U'"]);
    });

    it('should generate commutator with multi-move sequences', () => {
      const result = generateCommutator(['R', 'U'], ['F']);
      expect(result).toEqual(['R', 'U', 'F', "U'", "R'", "F'"]);
    });

    it('should handle R2 moves correctly', () => {
      const result = generateCommutator(['R2'], ['U']);
      expect(result).toEqual(['R2', 'U', 'R2', "U'"]);
    });

    it('should handle prime moves in input', () => {
      const result = generateCommutator(["R'"], ['U']);
      expect(result).toEqual(["R'", 'U', 'R', "U'"]);
    });
  });

  describe('parseCommutator', () => {
    it('should parse [R, U] correctly', () => {
      const result = parseCommutator('[R, U]');
      expect(result).toEqual(['R', 'U', "R'", "U'"]);
    });

    it('should parse [R U, F] correctly', () => {
      const result = parseCommutator('[R U, F]');
      expect(result).toEqual(['R', 'U', 'F', "U'", "R'", "F'"]);
    });

    it('should handle extra spaces', () => {
      const result = parseCommutator('[  R  ,  U  ]');
      expect(result).toEqual(['R', 'U', "R'", "U'"]);
    });

    it('should throw error for invalid format', () => {
      expect(() => parseCommutator('R, U')).toThrow('must be in format [A, B]');
      expect(() => parseCommutator('[R U]')).toThrow('must contain a comma');
    });

    it('should parse commutator with R2 moves', () => {
      const result = parseCommutator('[R2, U]');
      expect(result).toEqual(['R2', 'U', 'R2', "U'"]);
    });
  });

  describe('isCommutatorPattern', () => {
    it('should recognize valid commutator pattern', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'"];
      expect(isCommutatorPattern(moves)).toBe(true);
    });

    it('should reject non-commutator sequences', () => {
      const moves: Move[] = ['R', 'U', 'R', 'U'];
      expect(isCommutatorPattern(moves)).toBe(false);
    });

    it('should reject sequences with wrong length', () => {
      const moves: Move[] = ['R', 'U', "R'"];
      expect(isCommutatorPattern(moves)).toBe(false);
    });

    it('should recognize longer commutators', () => {
      const moves: Move[] = ['R', 'U', 'F', "U'", "R'", "F'"];
      expect(isCommutatorPattern(moves)).toBe(true);
    });
  });

  describe('decomposeCommutator', () => {
    it('should decompose [R, U]', () => {
      const moves: Move[] = ['R', 'U', "R'", "U'"];
      const result = decomposeCommutator(moves);
      expect(result).toEqual({ a: ['R'], b: ['U'] });
    });

    it('should decompose complex commutator', () => {
      const moves: Move[] = ['R', 'U', 'F', "U'", "R'", "F'"];
      const result = decomposeCommutator(moves);
      expect(result).toEqual({ a: ['R', 'U'], b: ['F'] });
    });

    it('should return null for non-commutator', () => {
      const moves: Move[] = ['R', 'U', 'R', 'U'];
      const result = decomposeCommutator(moves);
      expect(result).toBe(null);
    });
  });

  describe('getCommutatorName', () => {
    it('should recognize Sexy Move', () => {
      const name = getCommutatorName(['R'], ['U']);
      expect(name).toBe('Sexy Move');
    });

    it('should return null for unknown commutator', () => {
      const name = getCommutatorName(['D'], ['L']);
      expect(name).toBe(null);
    });
  });

  describe('formatAsCommutator', () => {
    it('should format simple commutator', () => {
      const result = formatAsCommutator(['R'], ['U']);
      expect(result).toBe('[R, U]');
    });

    it('should format multi-move commutator', () => {
      const result = formatAsCommutator(['R', 'U'], ['F', 'D']);
      expect(result).toBe('[R U, F D]');
    });
  });
});

describe('Formula Parser - Conjugates', () => {
  describe('generateConjugate', () => {
    it('should generate simple conjugate R (U)', () => {
      const result = generateConjugate(['R'], ['U']);
      expect(result).toEqual(['R', 'U', "R'"]);
    });

    it('should generate conjugate with multi-move setup', () => {
      const result = generateConjugate(['R', 'U'], ['F']);
      expect(result).toEqual(['R', 'U', 'F', "U'", "R'"]);
    });

    it('should handle R2 in setup', () => {
      const result = generateConjugate(['R2'], ['U']);
      expect(result).toEqual(['R2', 'U', 'R2']);
    });

    it('should handle prime moves in setup', () => {
      const result = generateConjugate(["R'"], ['U']);
      expect(result).toEqual(["R'", 'U', 'R']);
    });
  });

  describe('parseConjugate', () => {
    it('should parse R (U) correctly', () => {
      const result = parseConjugate('R (U)');
      expect(result).toEqual(['R', 'U', "R'"]);
    });

    it('should parse multi-move conjugate', () => {
      const result = parseConjugate('R U (F D)');
      expect(result).toEqual(['R', 'U', 'F', 'D', "U'", "R'"]);
    });

    it('should handle spaces in parentheses', () => {
      const result = parseConjugate('R (  U  D  )');
      expect(result).toEqual(['R', 'U', 'D', "R'"]);
    });

    it('should throw error for missing parentheses', () => {
      expect(() => parseConjugate('R U')).toThrow('must contain parentheses');
    });
  });

  describe('formatAsConjugate', () => {
    it('should format simple conjugate', () => {
      const result = formatAsConjugate(['R'], ['U']);
      expect(result).toBe('R (U)');
    });

    it('should format multi-move conjugate', () => {
      const result = formatAsConjugate(['R', 'U'], ['F', 'D']);
      expect(result).toBe('R U (F D)');
    });
  });
});

describe('Formula Parser - General', () => {
  describe('parseFormula', () => {
    it('should parse plain move sequence', () => {
      const result = parseFormula('R U R\' U\'');
      expect(result).toEqual(['R', 'U', "R'", "U'"]);
    });

    it('should parse commutator notation', () => {
      const result = parseFormula('[R, U]');
      expect(result).toEqual(['R', 'U', "R'", "U'"]);
    });

    it('should parse conjugate notation', () => {
      const result = parseFormula('R (U)');
      expect(result).toEqual(['R', 'U', "R'"]);
    });

    it('should handle empty formula', () => {
      const result = parseFormula('');
      expect(result).toEqual([]);
    });

    it('should handle whitespace-only formula', () => {
      const result = parseFormula('   ');
      expect(result).toEqual([]);
    });

    it('should throw error for invalid move', () => {
      expect(() => parseFormula('R U X')).toThrow('Invalid move: X');
    });

    it('should parse R2 moves', () => {
      const result = parseFormula('R2 U2');
      expect(result).toEqual(['R2', 'U2']);
    });

    it('should parse sequences with prime moves', () => {
      const result = parseFormula("R' U' F'");
      expect(result).toEqual(["R'", "U'", "F'"]);
    });
  });
});

describe('Formula Parser - Edge Cases', () => {
  it('should handle nested commutators (basic)', () => {
    // For now, we just want to ensure it doesn't crash
    // Full nested support can be added later
    const moves = generateCommutator(['R', 'U', "R'", "U'"], ['D']);
    expect(moves).toBeDefined();
    expect(moves.length).toBeGreaterThan(0);
  });

  it('should handle complex sequences', () => {
    const sexy = parseFormula('[R, U]');
    const result = generateConjugate(['F'], sexy);
    expect(result).toEqual(['F', 'R', 'U', "R'", "U'", "F'"]);
  });

  it('should preserve move order correctly', () => {
    const moves: Move[] = ['R', 'U', 'R2', "F'", 'D2'];
    const formula = moves.join(' ');
    const parsed = parseFormula(formula);
    expect(parsed).toEqual(moves);
  });
});

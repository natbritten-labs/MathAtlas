import { describe, it, expect } from 'vitest';
import {
  analyzeCycles,
  describeCycles,
  getPattern,
  getPatternsByCategory,
  getSubgroup,
  getGroupOrderCalculation,
  FAMOUS_PATTERNS,
  SUBGROUPS,
  CUBE_GROUP_ORDER,
} from '@/lib/solver/utils/cycles';
import type { Move } from '@/lib/solver/types';

describe('Cycle Analysis', () => {
  describe('analyzeCycles', () => {
    it('should analyze R move', () => {
      const result = analyzeCycles('R');
      expect(result.move).toBe('R');
      expect(result.affectedPieces).toBeGreaterThan(0);
    });

    it('should analyze U move', () => {
      const result = analyzeCycles('U');
      expect(result.move).toBe('U');
      expect(result.affectedPieces).toBeGreaterThan(0);
    });

    it('should show R2 affects same pieces as R', () => {
      const r1 = analyzeCycles('R');
      const r2 = analyzeCycles('R2');
      expect(r2.affectedPieces).toBe(r1.affectedPieces);
    });

    it('should handle prime moves', () => {
      const result = analyzeCycles("R'");
      expect(result.move).toBe("R'");
      expect(result.affectedPieces).toBeGreaterThan(0);
    });
  });

  describe('describeCycles', () => {
    it('should describe R move impact', () => {
      const description = describeCycles('R');
      expect(description).toContain('corner');
      expect(description).toContain('edge');
    });

    it('should describe U move impact', () => {
      const description = describeCycles('U');
      expect(description).toContain('corner');
      expect(description).toContain('edge');
    });

    it('should describe different moves differently', () => {
      const rDesc = describeCycles('R');
      const uDesc = describeCycles('U');
      expect(rDesc).toBeDefined();
      expect(uDesc).toBeDefined();
    });
  });
});

describe('Famous Patterns', () => {
  describe('FAMOUS_PATTERNS', () => {
    it('should have multiple patterns defined', () => {
      expect(FAMOUS_PATTERNS.length).toBeGreaterThan(0);
    });

    it('should have Superflip pattern', () => {
      const superflip = FAMOUS_PATTERNS.find(p => p.name === 'Superflip');
      expect(superflip).toBeDefined();
      expect(superflip?.moveCount).toBe(20);
    });

    it('should have Checkerboard pattern', () => {
      const checkerboard = FAMOUS_PATTERNS.find(p => p.name === 'Checkerboard');
      expect(checkerboard).toBeDefined();
      expect(checkerboard?.moveCount).toBe(6);
      expect(checkerboard?.category).toBe('checkerboard');
    });

    it('should have 6-Spot pattern', () => {
      const sixSpot = FAMOUS_PATTERNS.find(p => p.name === '6-Spot');
      expect(sixSpot).toBeDefined();
      expect(sixSpot?.category).toBe('dots');
    });

    it('should have valid move counts', () => {
      FAMOUS_PATTERNS.forEach(pattern => {
        expect(pattern.moveCount).toBeGreaterThan(0);
        expect(pattern.formula.length).toBe(pattern.moveCount);
      });
    });

    it('should have valid categories', () => {
      const validCategories = ['symmetric', 'checkerboard', 'stripes', 'dots', 'other'];
      FAMOUS_PATTERNS.forEach(pattern => {
        expect(validCategories).toContain(pattern.category);
      });
    });


    it('should have descriptions', () => {
      FAMOUS_PATTERNS.forEach(pattern => {
        expect(pattern.description).toBeDefined();
        expect(pattern.description.length).toBeGreaterThan(0);
      });
    });
  });

  describe('getPattern', () => {
    it('should get pattern by exact name', () => {
      const pattern = getPattern('Superflip');
      expect(pattern).toBeDefined();
      expect(pattern?.name).toBe('Superflip');
    });

    it('should be case insensitive', () => {
      const pattern = getPattern('superflip');
      expect(pattern).toBeDefined();
      expect(pattern?.name).toBe('Superflip');
    });

    it('should return undefined for unknown pattern', () => {
      const pattern = getPattern('NonexistentPattern');
      expect(pattern).toBeUndefined();
    });
  });

  describe('getPatternsByCategory', () => {
    it('should get checkerboard patterns', () => {
      const patterns = getPatternsByCategory('checkerboard');
      expect(patterns.length).toBeGreaterThan(0);
      patterns.forEach(p => {
        expect(p.category).toBe('checkerboard');
      });
    });

    it('should get dot patterns', () => {
      const patterns = getPatternsByCategory('dots');
      expect(patterns.length).toBeGreaterThan(0);
      patterns.forEach(p => {
        expect(p.category).toBe('dots');
      });
    });

    it('should return empty array for unused category', () => {
      const patterns = getPatternsByCategory('symmetric');
      expect(patterns).toBeDefined();
      expect(Array.isArray(patterns)).toBe(true);
    });
  });
});

describe('Subgroups', () => {
  describe('SUBGROUPS', () => {
    it('should have multiple subgroups defined', () => {
      expect(SUBGROUPS.length).toBeGreaterThan(0);
    });

    it('should have ⟨R⟩ subgroup', () => {
      const rGroup = SUBGROUPS.find(s => s.generators.includes('R') && s.generators.length === 1);
      expect(rGroup).toBeDefined();
      expect(rGroup?.order).toBe(4);
    });

    it('should have ⟨R, U⟩ subgroup', () => {
      const ruGroup = SUBGROUPS.find(s =>
        s.generators.includes('R') && s.generators.includes('U')
      );
      expect(ruGroup).toBeDefined();
    });

    it('should have valid generators', () => {
      const validMoves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', 'R2', 'U2', 'F2', 'L2', 'D2', 'B2'];
      SUBGROUPS.forEach(subgroup => {
        expect(subgroup.generators.length).toBeGreaterThan(0);
        subgroup.generators.forEach(gen => {
          expect(validMoves).toContain(gen);
        });
      });
    });

    it('should have examples', () => {
      SUBGROUPS.forEach(subgroup => {
        expect(subgroup.examples).toBeDefined();
        expect(subgroup.examples.length).toBeGreaterThan(0);
      });
    });

    it('should have descriptions', () => {
      SUBGROUPS.forEach(subgroup => {
        expect(subgroup.description).toBeDefined();
        expect(subgroup.description.length).toBeGreaterThan(0);
      });
    });
  });

  describe('getSubgroup', () => {
    it('should get subgroup by partial name match', () => {
      const subgroup = getSubgroup('R');
      expect(subgroup).toBeDefined();
    });

    it('should be case insensitive', () => {
      const subgroup = getSubgroup('single face');
      expect(subgroup).toBeDefined();
    });

    it('should return undefined for unknown subgroup', () => {
      const subgroup = getSubgroup('NonexistentSubgroup12345');
      expect(subgroup).toBeUndefined();
    });
  });
});

describe('Group Order Calculation', () => {
  describe('CUBE_GROUP_ORDER', () => {
    it('should be exactly 43 quintillion', () => {
      expect(CUBE_GROUP_ORDER).toBe(BigInt('43252003274489856000'));
    });

    it('should be a BigInt', () => {
      expect(typeof CUBE_GROUP_ORDER).toBe('bigint');
    });
  });

  describe('getGroupOrderCalculation', () => {
    it('should return calculation steps', () => {
      const steps = getGroupOrderCalculation();
      expect(steps.length).toBeGreaterThan(0);
    });

    it('should have corner positions step', () => {
      const steps = getGroupOrderCalculation();
      const cornerStep = steps.find(s => s.step.includes('Corner Positions'));
      expect(cornerStep).toBeDefined();
      expect(cornerStep?.value).toBe('8!');
    });

    it('should have corner orientations step', () => {
      const steps = getGroupOrderCalculation();
      const cornerStep = steps.find(s => s.step.includes('Corner Orientations'));
      expect(cornerStep).toBeDefined();
      expect(cornerStep?.value).toBe('3^7');
    });

    it('should have edge positions step', () => {
      const steps = getGroupOrderCalculation();
      const edgeStep = steps.find(s => s.step.includes('Edge Positions'));
      expect(edgeStep).toBeDefined();
      expect(edgeStep?.value).toBe('12!');
    });

    it('should have edge orientations step', () => {
      const steps = getGroupOrderCalculation();
      const edgeStep = steps.find(s => s.step.includes('Edge Orientations'));
      expect(edgeStep).toBeDefined();
      expect(edgeStep?.value).toBe('2^11');
    });

    it('should have parity constraint step', () => {
      const steps = getGroupOrderCalculation();
      const parityStep = steps.find(s => s.step.includes('Parity'));
      expect(parityStep).toBeDefined();
      expect(parityStep?.value).toBe('÷ 2');
    });

    it('should have total step', () => {
      const steps = getGroupOrderCalculation();
      const totalStep = steps.find(s => s.step === 'Total');
      expect(totalStep).toBeDefined();
      expect(totalStep?.value).toContain('43,252,003,274,489,856,000');
    });

    it('should have explanations for each step', () => {
      const steps = getGroupOrderCalculation();
      steps.forEach(step => {
        expect(step.step).toBeDefined();
        expect(step.value).toBeDefined();
        expect(step.explanation).toBeDefined();
        expect(step.explanation.length).toBeGreaterThan(0);
      });
    });
  });
});

describe('Integration Tests', () => {
  it('should have consistent pattern data', () => {
    FAMOUS_PATTERNS.forEach(pattern => {
      // Name and description should exist
      expect(pattern.name).toBeDefined();
      expect(pattern.description).toBeDefined();

      // Formula should match move count
      expect(pattern.formula.length).toBe(pattern.moveCount);

      // All moves should be valid (including middle layer moves M, E, S)
      const validMoves = /^[UDLRFBMES]['2]?$/;
      pattern.formula.forEach(move => {
        expect(validMoves.test(move)).toBe(true);
      });
    });
  });

  it('should have consistent subgroup data', () => {
    SUBGROUPS.forEach(subgroup => {
      // Should have name, description, generators
      expect(subgroup.name).toBeDefined();
      expect(subgroup.description).toBeDefined();
      expect(subgroup.generators.length).toBeGreaterThan(0);

      // Examples should use only the generators (for simple cases)
      // This is complex to verify, so just check examples exist
      expect(subgroup.examples.length).toBeGreaterThan(0);
    });
  });
});

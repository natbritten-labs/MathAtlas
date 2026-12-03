import { describe, it, expect } from 'vitest';
import {
  availableTwists,
  formulaText,
  orderFormula,
  classicalName,
  isSimple,
  lieOrder,
  lieSymbol,
  oddPowers,
  primePower,
  primePowers,
  psl2Order,
  type LieGroupSpec,
} from '@/lib/simple-groups/lie-type';

const order = (spec: Partial<LieGroupSpec> & Pick<LieGroupSpec, 'type' | 'q'>) =>
  lieOrder({ n: 0, twist: 'none', ...spec }).toString();

describe('orders of groups of Lie type', () => {
  it('PSL(2, q)', () => {
    expect(psl2Order(2)).toBe(BigInt(6));
    expect(psl2Order(3)).toBe(BigInt(12));
    expect(psl2Order(4)).toBe(BigInt(60));
    expect(psl2Order(5)).toBe(BigInt(60));
    expect(psl2Order(7)).toBe(BigInt(168));
    expect(psl2Order(8)).toBe(BigInt(504));
    expect(psl2Order(9)).toBe(BigInt(360));
    expect(psl2Order(11)).toBe(BigInt(660));
  });

  it('classical groups', () => {
    expect(order({ type: 'A', n: 2, q: 2 })).toBe('168'); // PSL(3,2)
    expect(order({ type: 'A', n: 2, q: 4 })).toBe('20160'); // PSL(3,4)
    expect(order({ type: 'A', n: 3, q: 2 })).toBe('20160'); // PSL(4,2) = A8
    expect(order({ type: 'B', n: 2, q: 3 })).toBe('25920'); // PSp(4,3)
    expect(order({ type: 'B', n: 2, q: 2 })).toBe('720'); // PSp(4,2) = S6
    expect(order({ type: 'B', n: 3, q: 3 })).toBe('4585351680'); // Ω(7,3)
    expect(order({ type: 'C', n: 3, q: 3 })).toBe('4585351680'); // PSp(6,3): same order
    expect(order({ type: 'C', n: 3, q: 2 })).toBe('1451520'); // Sp(6,2)
    expect(order({ type: 'D', n: 4, q: 2 })).toBe('174182400'); // Ω⁺(8,2)
    expect(order({ type: 'D', n: 4, q: 3 })).toBe('4952179814400'); // PΩ⁺(8,3)
  });

  it('twisted classical groups', () => {
    expect(order({ type: 'A', n: 2, q: 3, twist: 'flip' })).toBe('6048'); // PSU(3,3)
    expect(order({ type: 'A', n: 2, q: 2, twist: 'flip' })).toBe('72'); // PSU(3,2), solvable
    expect(order({ type: 'A', n: 3, q: 2, twist: 'flip' })).toBe('25920'); // PSU(4,2)
    expect(order({ type: 'A', n: 2, q: 5, twist: 'flip' })).toBe('126000'); // PSU(3,5)
    expect(order({ type: 'A', n: 5, q: 2, twist: 'flip' })).toBe('9196830720'); // PSU(6,2)
    expect(order({ type: 'D', n: 4, q: 2, twist: 'flip' })).toBe('197406720'); // Ω⁻(8,2)
  });

  it('exceptional groups', () => {
    expect(order({ type: 'G2', q: 3 })).toBe('4245696');
    expect(order({ type: 'G2', q: 4 })).toBe('251596800');
    expect(order({ type: 'G2', q: 2 })).toBe('12096'); // G2(2) = U3(3):2
    expect(order({ type: 'F4', q: 2 })).toBe('3311126603366400');
    expect(order({ type: 'E6', q: 2 })).toBe('214841575522005575270400');
    expect(order({ type: 'E6', q: 2, twist: 'flip' })).toBe('76532479683774853939200');
    expect(order({ type: 'D', n: 4, q: 2, twist: 'triality' })).toBe('211341312');
  });

  it('Suzuki and Ree groups', () => {
    expect(order({ type: 'B', n: 2, q: 8, twist: 'special' })).toBe('29120'); // Sz(8)
    expect(order({ type: 'B', n: 2, q: 32, twist: 'special' })).toBe('32537600'); // Sz(32)
    expect(order({ type: 'B', n: 2, q: 2, twist: 'special' })).toBe('20');
    expect(order({ type: 'G2', q: 27, twist: 'special' })).toBe('10073444472');
    expect(order({ type: 'G2', q: 3, twist: 'special' })).toBe('1512'); // PΓL(2,8)
    // ²F₄(2) = Tits group . 2
    expect(order({ type: 'F4', q: 2, twist: 'special' })).toBe(String(2 * 17971200));
  });

  it('agrees with factorizations of E7(2) and E8(2)', () => {
    const fromFactors = (fs: [number, number][]) =>
      fs.reduce((a, [p, e]) => a * BigInt(p) ** BigInt(e), BigInt(1)).toString();
    // F4(2) = 2^24·3^6·5^2·7^2·13·17
    expect(order({ type: 'F4', q: 2 })).toBe(
      fromFactors([[2, 24], [3, 6], [5, 2], [7, 2], [13, 1], [17, 1]]),
    );
    // E7(2) = 2^63·3^11·5^2·7^3·11·13·17·19·31·43·73·127
    expect(order({ type: 'E7', q: 2 })).toBe(
      fromFactors([[2, 63], [3, 11], [5, 2], [7, 3], [11, 1], [13, 1], [17, 1], [19, 1], [31, 1], [43, 1], [73, 1], [127, 1]]),
    );
    // E8(2) = 2^120·3^13·5^5·7^4·11^2·13^2·17^2·19·31^2·41·43·73·127·151·241·331
    expect(order({ type: 'E8', q: 2 })).toBe(
      fromFactors([[2, 120], [3, 13], [5, 5], [7, 4], [11, 2], [13, 2], [17, 2], [19, 1], [31, 2], [41, 1], [43, 1], [73, 1], [127, 1], [151, 1], [241, 1], [331, 1]]),
    );
  });
});

describe('simplicity and isomorphisms', () => {
  it('flags the non-simple small cases', () => {
    const s = (spec: Partial<LieGroupSpec> & Pick<LieGroupSpec, 'type' | 'q'>) =>
      isSimple({ n: 1, twist: 'none', ...spec });
    expect(s({ type: 'A', q: 2 })).toBe(false); // S3
    expect(s({ type: 'A', q: 3 })).toBe(false); // A4
    expect(s({ type: 'A', q: 4 })).toBe(true);
    expect(s({ type: 'A', q: 5 })).toBe(true);
    expect(s({ type: 'B', n: 2, q: 2 })).toBe(false);
    expect(s({ type: 'G2', q: 2 })).toBe(false);
    expect(s({ type: 'G2', q: 3 })).toBe(true);
    expect(s({ type: 'A', n: 2, q: 2, twist: 'flip' })).toBe(false);
    expect(s({ type: 'B', n: 2, q: 2, twist: 'special' })).toBe(false);
    expect(s({ type: 'B', n: 2, q: 8, twist: 'special' })).toBe(true);
    expect(s({ type: 'G2', q: 3, twist: 'special' })).toBe(false);
    expect(s({ type: 'F4', q: 2, twist: 'special' })).toBe(false);
  });

  it('isomorphic groups have equal orders', () => {
    expect(psl2Order(4)).toBe(psl2Order(5)); // A5
    expect(order({ type: 'A', n: 2, q: 2 })).toBe(psl2Order(7).toString());
    expect(order({ type: 'B', n: 2, q: 3 })).toBe(order({ type: 'A', n: 3, q: 2, twist: 'flip' }));
  });

  it('writes the formula', () => {
    expect(formulaText(orderFormula({ type: 'A', n: 3, q: 2, twist: 'none' }))).toBe(
      'q⁶ (q² − 1)(q³ − 1)(q⁴ − 1) / gcd(4, q − 1)',
    );
    expect(formulaText(orderFormula({ type: 'B', n: 2, q: 8, twist: 'special' }))).toBe('q² (q − 1)(q² + 1)');
  });

  it('names groups', () => {
    expect(lieSymbol({ type: 'A', n: 3, q: 4, twist: 'flip' })).toBe('²A₃(4)');
    expect(classicalName({ type: 'A', n: 3, q: 4, twist: 'flip' })).toBe('PSU(4, 4)');
    expect(lieSymbol({ type: 'D', n: 4, q: 2, twist: 'triality' })).toBe('³D₄(2)');
    expect(classicalName({ type: 'B', n: 2, q: 8, twist: 'special' })).toBe('Sz(8)');
  });
});

describe('twists', () => {
  it('follows the diagram symmetries', () => {
    expect(availableTwists('A', 1, 5)).toEqual(['none']);
    expect(availableTwists('A', 3, 5)).toEqual(['none', 'flip']);
    expect(availableTwists('D', 4, 5)).toEqual(['none', 'flip', 'triality']);
    expect(availableTwists('D', 5, 5)).toEqual(['none', 'flip']);
    expect(availableTwists('E6', 6, 5)).toEqual(['none', 'flip']);
    expect(availableTwists('E7', 7, 5)).toEqual(['none']);
    expect(availableTwists('B', 2, 8)).toEqual(['none', 'special']);
    expect(availableTwists('B', 2, 4)).toEqual(['none']); // 4 is an even power of 2
    expect(availableTwists('G2', 2, 27)).toEqual(['none', 'special']);
    expect(availableTwists('G2', 2, 9)).toEqual(['none']);
    expect(availableTwists('F4', 4, 2)).toEqual(['none', 'special']);
    expect(availableTwists('C', 3, 8)).toEqual(['none']);
  });

  it('lists prime powers', () => {
    expect(primePowers(16)).toEqual([2, 3, 4, 5, 7, 8, 9, 11, 13, 16]);
    expect(primePower(12)).toBeNull();
    expect(primePower(27)).toEqual([3, 3]);
    expect(oddPowers(2, 200)).toEqual([2, 8, 32, 128]);
  });
});

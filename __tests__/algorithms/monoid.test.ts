import { describe, it, expect } from 'vitest';
import {
  SumMonoid,
  ProductMonoid,
  MaxMonoid,
  MinMonoid,
  GcdMonoid,
  LcmMonoid,
  StringMonoid,
  AndMonoid,
  OrMonoid,
  XorMonoid,
  fold,
  foldRight,
  prefixScan,
  suffixScan,
  verifyMonoidLaws,
  isCommutative,
  isHomomorphism,
  parallelFoldTree,
} from '@/lib/algorithms/algebraic/monoid';

describe('SumMonoid', () => {
  it('has correct identity', () => {
    expect(SumMonoid.identity).toBe(0);
  });

  it('combines correctly', () => {
    expect(SumMonoid.combine(3, 5)).toBe(8);
    expect(SumMonoid.combine(-2, 7)).toBe(5);
    expect(SumMonoid.combine(0, 10)).toBe(10);
  });

  it('satisfies identity laws', () => {
    expect(SumMonoid.combine(SumMonoid.identity, 5)).toBe(5);
    expect(SumMonoid.combine(5, SumMonoid.identity)).toBe(5);
  });

  it('is associative', () => {
    const a = 3, b = 5, c = 7;
    expect(SumMonoid.combine(SumMonoid.combine(a, b), c))
      .toBe(SumMonoid.combine(a, SumMonoid.combine(b, c)));
  });
});

describe('ProductMonoid', () => {
  it('has correct identity', () => {
    expect(ProductMonoid.identity).toBe(1);
  });

  it('combines correctly', () => {
    expect(ProductMonoid.combine(3, 5)).toBe(15);
    expect(ProductMonoid.combine(-2, 7)).toBe(-14);
  });

  it('handles zero', () => {
    expect(ProductMonoid.combine(0, 5)).toBe(0);
  });
});

describe('MaxMonoid', () => {
  it('has correct identity', () => {
    expect(MaxMonoid.identity).toBe(-Infinity);
  });

  it('combines correctly', () => {
    expect(MaxMonoid.combine(3, 5)).toBe(5);
    expect(MaxMonoid.combine(10, 2)).toBe(10);
    expect(MaxMonoid.combine(-5, -2)).toBe(-2);
  });

  it('identity works', () => {
    expect(MaxMonoid.combine(MaxMonoid.identity, 5)).toBe(5);
  });
});

describe('MinMonoid', () => {
  it('has correct identity', () => {
    expect(MinMonoid.identity).toBe(Infinity);
  });

  it('combines correctly', () => {
    expect(MinMonoid.combine(3, 5)).toBe(3);
    expect(MinMonoid.combine(10, 2)).toBe(2);
  });
});

describe('GcdMonoid', () => {
  it('has correct identity', () => {
    expect(GcdMonoid.identity).toBe(0);
  });

  it('computes gcd correctly', () => {
    expect(GcdMonoid.combine(12, 8)).toBe(4);
    expect(GcdMonoid.combine(17, 13)).toBe(1);
    expect(GcdMonoid.combine(48, 18)).toBe(6);
  });

  it('identity works (gcd(n, 0) = n)', () => {
    expect(GcdMonoid.combine(12, GcdMonoid.identity)).toBe(12);
    expect(GcdMonoid.combine(GcdMonoid.identity, 12)).toBe(12);
  });
});

describe('LcmMonoid', () => {
  it('has correct identity', () => {
    expect(LcmMonoid.identity).toBe(1);
  });

  it('computes lcm correctly', () => {
    expect(LcmMonoid.combine(4, 6)).toBe(12);
    expect(LcmMonoid.combine(3, 5)).toBe(15);
  });
});

describe('StringMonoid', () => {
  it('has correct identity', () => {
    expect(StringMonoid.identity).toBe('');
  });

  it('concatenates correctly', () => {
    expect(StringMonoid.combine('Hello', ' World')).toBe('Hello World');
  });

  it('is NOT commutative', () => {
    expect(StringMonoid.combine('a', 'b')).not.toBe(StringMonoid.combine('b', 'a'));
  });
});

describe('BooleanMonoids', () => {
  it('AndMonoid works', () => {
    expect(AndMonoid.identity).toBe(true);
    expect(AndMonoid.combine(true, true)).toBe(true);
    expect(AndMonoid.combine(true, false)).toBe(false);
  });

  it('OrMonoid works', () => {
    expect(OrMonoid.identity).toBe(false);
    expect(OrMonoid.combine(false, false)).toBe(false);
    expect(OrMonoid.combine(true, false)).toBe(true);
  });

  it('XorMonoid works', () => {
    expect(XorMonoid.identity).toBe(false);
    expect(XorMonoid.combine(true, true)).toBe(false);
    expect(XorMonoid.combine(true, false)).toBe(true);
  });
});

describe('fold', () => {
  it('reduces with SumMonoid', () => {
    expect(fold(SumMonoid, [1, 2, 3, 4, 5])).toBe(15);
  });

  it('reduces with MaxMonoid', () => {
    expect(fold(MaxMonoid, [3, 1, 4, 1, 5, 9, 2, 6])).toBe(9);
  });

  it('reduces with GcdMonoid', () => {
    expect(fold(GcdMonoid, [48, 18, 30])).toBe(6);
  });

  it('returns identity for empty array', () => {
    expect(fold(SumMonoid, [])).toBe(0);
    expect(fold(ProductMonoid, [])).toBe(1);
    expect(fold(MaxMonoid, [])).toBe(-Infinity);
  });

  it('handles single element', () => {
    expect(fold(SumMonoid, [42])).toBe(42);
  });
});

describe('foldRight', () => {
  it('gives same result as fold for associative operations', () => {
    const values = [1, 2, 3, 4, 5];
    expect(foldRight(SumMonoid, values)).toBe(fold(SumMonoid, values));
    expect(foldRight(ProductMonoid, values)).toBe(fold(ProductMonoid, values));
  });

  it('gives same result for associative non-commutative operations', () => {
    const values = ['a', 'b', 'c'];
    // For string concatenation, both folds give same result
    // because it's associative (even though not commutative):
    // fold:      (('' + 'a') + 'b') + 'c' = 'abc'
    // foldRight: 'a' + ('b' + ('c' + '')) = 'abc'
    // The key insight: associativity means order of GROUPING doesn't matter,
    // even though order of ELEMENTS does (that's commutativity).
    expect(fold(StringMonoid, values)).toBe('abc');
    expect(foldRight(StringMonoid, values)).toBe('abc');
  });
});

describe('prefixScan', () => {
  it('computes prefix sums', () => {
    expect(prefixScan(SumMonoid, [1, 2, 3, 4, 5])).toEqual([1, 3, 6, 10, 15]);
  });

  it('computes prefix max', () => {
    expect(prefixScan(MaxMonoid, [3, 1, 4, 1, 5])).toEqual([3, 3, 4, 4, 5]);
  });

  it('returns empty for empty input', () => {
    expect(prefixScan(SumMonoid, [])).toEqual([]);
  });
});

describe('suffixScan', () => {
  it('computes suffix sums', () => {
    expect(suffixScan(SumMonoid, [1, 2, 3, 4, 5])).toEqual([15, 14, 12, 9, 5]);
  });

  it('computes suffix max', () => {
    expect(suffixScan(MaxMonoid, [3, 1, 4, 1, 5])).toEqual([5, 5, 5, 5, 5]);
  });
});

describe('verifyMonoidLaws', () => {
  it('validates SumMonoid', () => {
    const result = verifyMonoidLaws(SumMonoid, [1, 2, 3]);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('validates MaxMonoid', () => {
    const result = verifyMonoidLaws(MaxMonoid, [1, 5, 3]);
    expect(result.valid).toBe(true);
  });

  it('validates StringMonoid', () => {
    const result = verifyMonoidLaws(StringMonoid, ['a', 'b', 'c']);
    expect(result.valid).toBe(true);
  });
});

describe('isCommutative', () => {
  it('SumMonoid is commutative', () => {
    expect(isCommutative(SumMonoid, [1, 2, 3, 4, 5])).toBe(true);
  });

  it('MaxMonoid is commutative', () => {
    expect(isCommutative(MaxMonoid, [1, 2, 3])).toBe(true);
  });

  it('StringMonoid is not commutative', () => {
    expect(isCommutative(StringMonoid, ['a', 'b'])).toBe(false);
  });
});

describe('isHomomorphism', () => {
  it('length is a homomorphism from StringMonoid to SumMonoid', () => {
    const result = isHomomorphism(
      StringMonoid,
      SumMonoid,
      (s: string) => s.length,
      ['hello', 'world', '!']
    );
    expect(result.valid).toBe(true);
  });
});

describe('parallelFoldTree', () => {
  it('produces correct result', () => {
    const tree = parallelFoldTree(SumMonoid, [1, 2, 3, 4]);
    expect(tree.value).toBe(10);
  });

  it('creates balanced structure', () => {
    const tree = parallelFoldTree(SumMonoid, [1, 2, 3, 4]);
    expect(tree.left).toBeDefined();
    expect(tree.right).toBeDefined();
    expect((tree.left as { value: number }).value).toBe(3); // 1 + 2
    expect((tree.right as { value: number }).value).toBe(7); // 3 + 4
  });

  it('handles empty array', () => {
    const tree = parallelFoldTree(SumMonoid, []);
    expect(tree.value).toBe(0);
  });

  it('handles single element', () => {
    const tree = parallelFoldTree(SumMonoid, [42]);
    expect(tree.value).toBe(42);
  });
});

import { describe, expect, it } from 'vitest';
import { boundary, closure, describe as show, describeSet, interior, isClosed, isOpen, normalise, type Interval } from '@/lib/topology/realSets';

const I = (lo: number, hi: number, loClosed: boolean, hiClosed: boolean): Interval => ({ lo, hi, loClosed, hiClosed });
const pt = (x: number) => I(x, x, true, true);

describe('subsets of the line', () => {
  it('handles [0, 1)', () => {
    const s = { kind: 'intervals' as const, parts: [I(0, 1, true, false)] };
    expect(show(interior(s))).toBe('(0, 1)');
    expect(show(closure(s))).toBe('[0, 1]');
    expect(show(boundary(s))).toBe('{0} ∪ {1}');
    expect(isOpen(s)).toBe(false);
    expect(isClosed(s)).toBe(false);
  });

  it('keeps the missing point of (0, 1) ∪ (1, 2) in the boundary', () => {
    const s = { kind: 'intervals' as const, parts: [I(0, 1, false, false), I(1, 2, false, false)] };
    expect(isOpen(s)).toBe(true);
    expect(show(closure(s))).toBe('[0, 2]');
    expect(show(boundary(s))).toBe('{0} ∪ {1} ∪ {2}');
  });

  it('treats an isolated point as its own boundary', () => {
    const s = { kind: 'intervals' as const, parts: [I(0, 1, true, true), pt(2)] };
    expect(isClosed(s)).toBe(true);
    expect(show(interior(s))).toBe('(0, 1)');
    expect(show(boundary(s))).toBe('{0} ∪ {1} ∪ {2}');
  });

  it('merges intervals that touch at an included point', () => {
    expect(show(normalise([I(0, 1, true, true), I(1, 2, false, true)]))).toBe('[0, 2]');
    expect(show(normalise([I(0, 1, true, false), I(1, 2, false, true)]))).toBe('[0, 1) ∪ (1, 2]');
  });

  it('gives the rationals an empty interior and the whole interval as closure and boundary', () => {
    const q = { kind: 'rationals' as const, lo: 0, hi: 1 };
    expect(interior(q)).toEqual([]);
    expect(show(closure(q))).toBe('[0, 1]');
    expect(show(boundary(q))).toBe('[0, 1]');
    expect(describeSet(q)).toBe('ℚ ∩ [0, 1]');
  });
});

import { describe, expect, it } from 'vitest';
import { build, CompassDemo } from '@/components/NumberSystems/Algebraic/CompassDemo';
import { CrowdDemo, equationOf } from '@/components/NumberSystems/Algebraic/CrowdDemo';
import { FoldDemo } from '@/components/NumberSystems/Algebraic/FoldDemo';
import { ClockDemo } from '@/components/NumberSystems/Finite/ClockDemo';
import { FiniteGeometryDemo } from '@/components/NumberSystems/Finite/FiniteGeometryDemo';
import { FinitePlaneDemo } from '@/components/NumberSystems/Finite/FinitePlaneDemo';
import { textN, valueN } from '@/lib/number-systems/build';
import { pointsOf } from '@/lib/number-systems/finite';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('algebraic numbers', { CompassDemo, FoldDemo, CrowdDemo });
testDemos('finite worlds', { ClockDemo, FinitePlaneDemo, FiniteGeometryDemo });
describe('claims made by the demos', () => {
  it('builds the golden ratio exactly', () => {
    const s = build([{ op: '+', i: 0, j: 0 }, { op: '×', i: 1, j: 1 }, { op: '+', i: 2, j: 0 }, { op: '√', i: 3, j: 0 }, { op: '+', i: 4, j: 0 }, { op: '÷', i: 5, j: 1 }])!;
    expect(textN(s.t, s.items[6])).toBe('1/2 + (1/2)√5');
    const o = build([{ op: '+', i: 0, j: 0 }, { op: '√', i: 1, j: 0 }, { op: '−', i: 1, j: 2 }, { op: '√', i: 3, j: 0 }])!;
    expect(valueN(o.t, o.items[4])).toBeCloseTo(2 * Math.sin(Math.PI / 8), 12);
  });
  it('names the equations of well-known roots', () => {
    expect(equationOf(Math.SQRT2, 2, 4)).toBe('x^2 − 2');
    expect(equationOf(Math.cbrt(2), 3, 4)).toBe('x^3 − 2');
  });
  it('counts the points of circles', () => {
    for (const p of [3, 5, 7, 11, 13]) for (let r = 1; r < p; r++) expect(pointsOf(p, (x, y) => (x * x + y * y) % p === r)).toHaveLength(p % 4 === 1 ? p - 1 : p + 1);
  });
});

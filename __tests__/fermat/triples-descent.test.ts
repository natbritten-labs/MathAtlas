import { describe, expect, it } from 'vitest';
import { compareSides, euclid, exactDiff, primitiveTriples, rootToDigits, scanPowers } from '@/lib/fermat/triples';
import { buildTower, isTowerBase, stepDown, triangleFactors, twoSquaresDescent } from '@/lib/fermat/descent';
import { primesUpTo } from '@/lib/langlands/arith';

const B = (n: number | string) => BigInt(n);

describe('triples and near misses', () => {
  it('Euclid’s formula gives triples, and lists the 16 primitive ones up to 100', () => {
    for (let m = 2; m < 12; m++)
      for (let n = 1; n < m; n++) {
        const { a, b, c } = euclid(m, n);
        expect(a * a + b * b).toBe(c * c);
      }
    expect(primitiveTriples(100)).toHaveLength(16);
    expect(primitiveTriples(30).map((t) => t.c)).toEqual([5, 13, 17, 25, 29]);
  });

  it('squares: the scan finds exactly the triples a direct search finds', () => {
    const N = 60;
    const direct: string[] = [];
    for (let y = 1; y <= N; y++) for (let x = 1; x <= y; x++) for (let z = y + 1; z <= 2 * y; z++) if (x * x + y * y === z * z) direct.push(`${x},${y},${z}`);
    expect(scanPowers(2, N).hits.map((h) => `${h.x},${h.y},${h.z}`).sort()).toEqual(direct.sort());
  });

  it('cubes and higher: no hits, and the taxicab near miss 9³ + 10³ = 12³ + 1 shows up', () => {
    for (const n of [3, 4, 5, 7, 12]) expect(scanPowers(n, 120).hits).toEqual([]);
    const s = scanPowers(3, 20);
    expect(s.misses[0]).toMatchObject({ x: 9, y: 10, z: 12, diff: B(1) });
    expect(exactDiff(9, 10, 1, 3)).toBe(B(12 ** 3));
  });

  it('the two Simpsons equations fool a ten-digit display and fail in exact arithmetic', () => {
    const wizard = compareSides(B(3987), B(4365), B(4472), 12, 10);
    expect(wizard.display).toBe('4472');
    expect(wizard.fooled).toBe(true);
    expect(wizard.precise).toMatch(/^4472\.00000000705/);
    // Both numbers on the left are multiples of 3; 4472 is not.
    expect([3987 % 3, 4365 % 3, 4472 % 3]).toEqual([0, 0, 2]);
    const treehouse = compareSides(B(1782), B(1841), B(1922), 12, 9);
    expect(treehouse.fooled).toBe(true);
    expect(treehouse.precise).toMatch(/^1921\.99999995586/);
    expect(treehouse.modulus).toMatchObject({ m: 2, left: 1, right: 0 });
    expect(compareSides(B(1782), B(1841), B(1922), 12, 12).fooled).toBe(false);
    expect(compareSides(B(3), B(4), B(5), 2, 10)).toMatchObject({ fooled: false, modulus: null, display: '5' });
  });

  it('rounds roots correctly, including displays shorter than the number', () => {
    expect(rootToDigits(B(2), 2, 10)).toBe('1.414213562');
    expect(rootToDigits(B(10) ** B(12), 2, 3)).toBe('1000000');
    expect(rootToDigits(B(123456) ** B(2), 2, 3)).toBe('123000');
    expect(rootToDigits(B(0), 3, 5)).toBe('0');
  });
});

describe('infinite descent', () => {
  it('every rung above the bottom is an exact X² + Y² = Z², and stepping down retraces the tower', () => {
    for (const [e, f] of [[1, 2], [3, 2], [2, 5], [7, 4]]) {
      const tower = buildTower(e, f, 3);
      expect(tower[0].Z).toBeNull();
      for (let k = tower.length - 1; k > 0; k--) {
        const { X, Y, Z } = tower[k];
        expect(X * X + Y * Y).toBe(Z! * Z!);
        const step = stepDown(tower[k])!;
        expect(step.a ** B(2) + step.b ** B(2)).toBe(Z);
        expect(B(2) * step.a * step.b).toBe(Y);
        const sorted = [step.next.X, step.next.Y].map(String).sort();
        expect(sorted).toEqual([tower[k - 1].X, tower[k - 1].Y].map(String).sort());
        expect(step.next.S).toBe(step.a);
        expect(step.next.S < Z!).toBe(true);
      }
      expect(stepDown(tower[0])).toBeNull();
    }
  });

  it('no small e⁴ + f⁴ is a square, so every tower fails at the bottom', () => {
    for (let e = 1; e <= 60; e++) for (let f = 1; f <= 60; f++) if (isTowerBase(e, f)) expect(buildTower(e, f, 0)[0].Z).toBeNull();
    expect(isTowerBase(2, 4)).toBe(false);
    expect(() => buildTower(3, 5, 1)).toThrow();
  });

  it('a primitive right triangle never has four square factors, though three happen', () => {
    let best = 0;
    for (let m = 2; m <= 200; m++) for (let n = 1; n < m; n++) best = Math.max(best, triangleFactors(m, n)?.squares ?? 0);
    expect(best).toBe(3);
    const t = triangleFactors(16, 9)!;
    expect(t.squares).toBe(3);
    expect(t.area * 2).toBe(t.legs[0] * t.legs[1]);
    expect(triangleFactors(5, 3)).toBeNull();
  });

  it('descends to a sum of two squares for every prime 1 mod 4, with k at least halving', () => {
    for (const p of primesUpTo(2000)) {
      const steps = twoSquaresDescent(B(p));
      if (p % 4 !== 1) {
        expect(steps).toBeNull();
        continue;
      }
      for (let i = 0; i < steps!.length; i++) {
        const { x, y, k } = steps![i];
        expect(x * x + y * y).toBe(k * B(p));
        if (i) expect(k * B(2) <= steps![i - 1].k).toBe(true);
      }
      expect(steps![steps!.length - 1].k).toBe(B(1));
    }
    const big = twoSquaresDescent(B('1000000000061'));
    expect(big![big!.length - 1].k).toBe(B(1));
  });
});

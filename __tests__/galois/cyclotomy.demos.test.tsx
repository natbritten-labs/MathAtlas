import { describe as suite, expect, it } from 'vitest';
import { fits, MarkedRuler, ruler } from '@/components/GaloisTheory/Cyclotomy/MarkedRuler';
import { obstacle, PolygonVerdict } from '@/components/GaloisTheory/Cyclotomy/PolygonVerdict';
import { TurnTheStar } from '@/components/GaloisTheory/Cyclotomy/TurnTheStar';
import { FrobeniusLift } from '@/components/GaloisTheory/Finite/FrobeniusLift';
import { FrobeniusWheel } from '@/components/GaloisTheory/Finite/FrobeniusWheel';
import { SubfieldLadder } from '@/components/GaloisTheory/Finite/SubfieldLadder';
import { isFermatPolygon, totient } from '@/lib/galois/periods';
import { testDemos } from '../quantum-mechanics/demoHarness';

suite('ruler and compasses', () => {
  it('blames a prime exactly when the group is no power of two', () => {
    for (let n = 3; n <= 400; n++) { const phi = totient(n); const power = (phi & (phi - 1)) === 0; expect(isFermatPolygon(n)).toBe(power); expect(obstacle(n) === null, String(n)).toBe(power); }
  });
  it('trisects when the marks fit', () => {
    for (const deg of [3, 20, 60, 90, 101, 135]) {
      const t = (deg * Math.PI) / 180;
      const { D, C, gap } = ruler(t, fits(t));
      expect(gap).toBeCloseTo(1, 12);
      expect(Math.hypot(...C)).toBeCloseTo(1, 12);
      expect(Math.atan2(C[1] - D[1], C[0] - D[0])).toBeCloseTo(t / 3, 12);
    }
  });
});
testDemos('finite fields and cyclotomy', { FrobeniusWheel, SubfieldLadder, FrobeniusLift, PolygonVerdict, TurnTheStar, MarkedRuler });

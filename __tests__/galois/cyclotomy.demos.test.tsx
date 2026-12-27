import { describe as suite, expect, it } from 'vitest';
import { CutTheAngle, stepFor } from '@/components/GaloisTheory/Cyclotomy/CutTheAngle';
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
  it('knows which angles can be cut in three', () => {
    const can = (d: number) => { const { step } = stepFor(d, 3); return (step & (step - 1)) === 0; };
    // An angle 360°·a/N in lowest terms has a third within reach exactly when 3 does not divide N.
    for (let d = 1; d < 360; d++) expect(can(d), String(d)).toBe(stepFor(d, 3).N % 3 !== 0);
    expect(stepFor(315, 7).step).toBe(1);
    expect([90, 180, 45, 72, 60, 120, 30].map(can)).toEqual([true, true, true, true, false, false, false]);
  });
});
testDemos('finite fields and cyclotomy', { FrobeniusWheel, SubfieldLadder, FrobeniusLift, PolygonVerdict, TurnTheStar, CutTheAngle });

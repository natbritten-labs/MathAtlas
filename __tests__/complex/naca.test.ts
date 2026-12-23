import { describe, expect, it } from 'vitest';
import { arg, cx } from '@/lib/complex/arithmetic';
import { blasiusForce, kuttaCirculation } from '@/lib/complex/flow';
import { idealLift, LADSON, naca0012, nacaBody } from '@/lib/complex/naca';

const CHORD = 3;
const body = nacaBody(CHORD)!;
const rad = Math.PI / 180;

describe('NACA 0012', () => {
  it('is 12% as thick as it is long', () => {
    const ys = naca0012(1, 400).map((z) => z.im);
    expect(Math.max(...ys)).toBeCloseTo(0.06, 3);
    expect(Math.min(...ys)).toBeCloseTo(-0.06, 3);
  });

  it('has its trailing edge at angle 0 on the circle, by symmetry', () => {
    const edge = body.toCircle(cx(CHORD * 0.5005, 0));
    expect(Math.abs(arg(edge))).toBeLessThan(0.02);
  });

  it('has the lift slope of ideal flow, a little above the 2π of a flat plate', () => {
    const slope = (idealLift(body, CHORD, 1 * rad) - idealLift(body, CHORD, -1 * rad)) / (2 * rad);
    expect(slope).toBeGreaterThan(6.75);
    expect(slope).toBeLessThan(6.95);
  });

  it('agrees with the force added up round a loop', () => {
    const alpha = 6 * rad;
    const f = blasiusForce(body, alpha, kuttaCirculation(body, alpha)!);
    expect((2 * f.lift) / CHORD).toBeCloseTo(idealLift(body, CHORD, alpha), 3);
    expect(Math.abs(f.drag)).toBeLessThan(1e-6);
  });

  it('is within 17% of the measured lift up to 10 degrees and far off after the stall', () => {
    for (const [a, lift] of LADSON) {
      const ideal = idealLift(body, CHORD, a * rad);
      if (Math.abs(a) > 1 && a < 11) expect(Math.abs(ideal / lift - 1)).toBeLessThan(0.17);
      if (a > 18) expect(ideal / lift).toBeGreaterThan(1.8);
    }
  });
});

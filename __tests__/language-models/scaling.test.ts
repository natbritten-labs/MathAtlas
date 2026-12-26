import { describe, expect, it } from 'vitest';
import { LAWS, chinchillaLoss, fitPowerLaw, optimalParameters } from '@/lib/language-models/scaling';
import { SWEEP } from '@/lib/language-models/data/sweep';

describe('scaling laws', () => {
  it('recovers a power law from exact points', () => {
    const pts = [1e4, 3e4, 1e5, 3e5, 1e6, 3e6].map((n) => [n, 2 + 50 * n ** -0.3] as const);
    const f = fitPowerLaw(pts);
    expect(f.alpha).toBeCloseTo(0.3, 1);
    expect(f.predict(1e7)).toBeCloseTo(2 + 50 * 1e7 ** -0.3, 1);
  });

  it('finds the compute-optimal size in closed form', () => {
    for (const law of LAWS)
      for (const C of [1e20, 1e23, 1e25]) {
        const n = optimalParameters(law, C);
        const at = (m: number) => chinchillaLoss(law, m, C / (6 * m));
        expect(at(n)).toBeLessThan(at(n * 1.05));
        expect(at(n)).toBeLessThan(at(n / 1.05));
      }
  });

  it('the bundled sweep gets better with size, and the smaller runs predict the largest', () => {
    const finals = SWEEP.map((r) => [r.parameters, r.curve[r.curve.length - 1][1]] as const);
    for (let i = 1; i < finals.length; i++) expect(finals[i][1]).toBeLessThan(finals[i - 1][1]);
    const f = fitPowerLaw(finals.slice(0, -1));
    const [n, actual] = finals[finals.length - 1];
    expect(Math.abs(f.predict(n) - actual)).toBeLessThan(0.15);
  });
});

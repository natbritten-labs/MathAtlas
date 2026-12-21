import { describe, expect, it } from 'vitest';
import { deviationAlongFall, disruptionRadius, hillsMass, radiusForTide, tidalAtHorizon } from '@/lib/black-holes/tides';
import { etaAtProperTime, infallAt } from '@/lib/black-holes/schwarzschild';
import { M_SUN, schwarzschildRadius } from '@/lib/black-holes/units';

describe('tides', () => {
  it('at the horizon fall as 1/M²', () => {
    const a = tidalAtHorizon(10 * M_SUN, 2);
    expect(tidalAtHorizon(100 * M_SUN, 2) / a).toBeCloseTo(0.01, 12);
    // Across 2 m at a 10-solar-mass horizon: about 2 × 10⁸ m/s², twenty million g.
    expect(a).toBeGreaterThan(1e8);
    expect(a).toBeLessThan(1e9);
    // For Sagittarius A*, about a thousandth of a g.
    expect(tidalAtHorizon(4.297e6 * M_SUN, 2) / 9.81).toBeLessThan(2e-3);
    expect(radiusForTide(M_SUN, 2, tidalAtHorizon(M_SUN, 2))).toBeCloseTo(schwarzschildRadius(M_SUN), 3);
  });

  it('puts the Hills mass where the disruption radius meets the horizon, about 10⁸ M☉ for the Sun', () => {
    const MH = hillsMass(M_SUN, 6.957e8);
    expect(MH / M_SUN).toBeGreaterThan(5e7);
    expect(MH / M_SUN).toBeLessThan(2e8);
    expect(disruptionRadius(MH, M_SUN, 6.957e8) / schwarzschildRadius(MH)).toBeCloseTo(1, 10);
  });

  it('integrates geodesic deviation along the fall to match the exact cycloid family', () => {
    const R = 10;
    const track = deviationAlongFall(R, 0.5, 4000);
    const delta = 1e-5;
    for (const s of track.filter((_, i) => i % 500 === 0 && i > 0)) {
      // Side by side: both fall along radial lines, so the gap is proportional to r.
      expect(s.transverse).toBeCloseTo(s.r / R, 5);
      // One above the other: neighbouring cycloids from R(1 ± δ) at the same proper time.
      const rp = infallAt(R * (1 + delta), etaAtProperTime(R * (1 + delta), s.tau)).r;
      const rm = infallAt(R * (1 - delta), etaAtProperTime(R * (1 - delta), s.tau)).r;
      expect(s.radial).toBeCloseTo((rp - rm) / (2 * delta * R), 4);
    }
    const last = track[track.length - 1];
    expect(last.radial).toBeGreaterThan(3);
    expect(last.transverse).toBeCloseTo(0.05, 3);
  });
});

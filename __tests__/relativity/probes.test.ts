import { describe, expect, it } from 'vitest';
import { ECHOES, echoGeometry, GPB_RADIUS, GRAVITY_PROBE_B, gyroYear } from '@/lib/relativity/experiments';
import { arrivalGap, HANFORD_LIVINGSTON, photonNoise, quadrupole, quadrupoleWave, waveTowards, type Body, type Shake } from '@/lib/relativity/waves';
import { corrected, HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { shapiroDelay } from '@/lib/relativity/gravity';

describe('gyroscopes and echoes', () => {
  it('gives the turns predicted for Gravity Probe B', () => {
    const y = gyroYear(GPB_RADIUS);
    expect(Math.abs(y.geodetic / GRAVITY_PROBE_B.geodetic.predicted - 1)).toBeLessThan(0.002);
    expect(Math.abs(y.dragging / GRAVITY_PROBE_B.dragging.predicted - 1)).toBeLessThan(0.01);
    expect(gyroYear(GPB_RADIUS, 0).geodetic / y.geodetic).toBeCloseTo(1 / 3, 10);
    expect(gyroYear(GPB_RADIUS, 1, 0).dragging).toBe(0);
  });
  it('passes the Sun most closely on the day of alignment', () => {
    for (const t of ECHOES) {
      expect(echoGeometry(t, 0).pass).toBeCloseTo(t.nearest, 6);
      let last: number = t.nearest;
      for (let d = 2; d <= 60; d += 2) {
        const { pass } = echoGeometry(t, d);
        expect(pass).toBeGreaterThan(last);
        last = pass;
      }
      const peak = shapiroDelay(1, t.a, t.nearest) * 1e6;
      expect(peak).toBeGreaterThan(200);
      expect(peak).toBeLessThan(320);
    }
  });
});
describe('wave detectors', () => {
  it('counts photons and light travel time', () => {
    // A hundred times the light, a tenth of the noise.
    expect(photonNoise(100, 0.002) / photonNoise(1, 0.002)).toBeCloseTo(0.1, 10);
    expect(photonNoise(3.5e5, 0.002)).toBeLessThan(1e-21);
    expect(photonNoise(1, 0.002)).toBeGreaterThan(1e-19);
    expect(arrivalGap(HANFORD_LIVINGSTON, 0) * 1000).toBeCloseTo(10.01, 1);
  });
  it('sends the same wave whether the derivatives are taken before or after choosing the direction', () => {
    const at = (t: number): Body[] => [{ m: 1, x: Math.cos(t), y: 0.4 * Math.sin(2 * t) }, { m: 2, x: -Math.cos(t) / 2, y: -0.2 * Math.sin(2 * t) }];
    const h = 1e-3;
    const [a, b, c] = [at(0.7 - h), at(0.7), at(0.7 + h)].map(quadrupole);
    const shake = [0, 1, 2].map((i) => (c[i] - 2 * b[i] + a[i]) / (h * h)) as unknown as Shake;
    for (const phi of [0, 0.4, 2]) expect(waveTowards(shake, phi)).toBeCloseTo(quadrupoleWave(at(0.7 - h), at(0.7), at(0.7 + h), h, phi), 6);
  });
});
describe('the Hubble tension', () => {
  const value = (name: string) => HUBBLE_VALUES.find((v) => v.name === name)!;
  it('stands at the size the papers give', () => {
    const [a, b] = [value('SPT, ACT, Planck'), value('Distance Network')];
    const sigma = (b.value - a.value) / Math.hypot(a.error, b.error);
    expect(sigma).toBeGreaterThan(6.9);
    expect(sigma).toBeLessThan(7.3);
  });
  it('would vanish with supernovae brighter by about a fifth of a magnitude, or a ruler shorter by nine per cent', () => {
    const [a, b] = [value('SPT, ACT, Planck'), value('Distance Network')];
    expect(corrected(b, 5 * Math.log10(b.value / a.value), 0).value).toBeCloseTo(a.value, 8);
    expect(5 * Math.log10(b.value / a.value)).toBeCloseTo(0.195, 2);
    expect(corrected(a, 0, 1 - a.value / b.value).value).toBeCloseTo(b.value, 8);
    expect(1 - a.value / b.value).toBeCloseTo(0.086, 2);
    expect(corrected(value('Lensed quasars'), 0.2, 0.05).value).toBe(71.1);
  });
});

import { describe, it, expect } from 'vitest';
import { ARGUMENTS, argumentSpeed, astronomicalAngles, constituentAngle, constituentHeight, nodal, periodHours, predictTide, rms } from '@/lib/fourier/tides';
import { SAN_FRANCISCO_CONSTITUENTS, SAN_FRANCISCO_PREDICTIONS, SAN_FRANCISCO_PREDICTIONS_START } from '@/lib/fourier/tide-data';

const HOUR = 36e5;
const predictions = (list = SAN_FRANCISCO_CONSTITUENTS) => SAN_FRANCISCO_PREDICTIONS.map((_, i) => predictTide(list, SAN_FRANCISCO_PREDICTIONS_START + i * HOUR));

describe('harmonic tide prediction', () => {
  it('every bundled constituent has an argument whose speed matches NOAA’s', () => {
    for (const c of SAN_FRANCISCO_CONSTITUENTS) {
      expect(ARGUMENTS[c.name]).toBeDefined();
      expect(argumentSpeed(c.name)).toBeCloseTo(c.speed, 4);
    }
    expect(periodHours(SAN_FRANCISCO_CONSTITUENTS[0].speed)).toBeCloseTo(12.4206, 4); // M2, the lunar half-day
    expect(Number.isNaN(argumentSpeed('XX'))).toBe(true);
  });

  it('the data are a whole month of hourly values with the expected range', () => {
    expect(SAN_FRANCISCO_PREDICTIONS).toHaveLength(744);
    expect(Math.max(...SAN_FRANCISCO_PREDICTIONS) - Math.min(...SAN_FRANCISCO_PREDICTIONS)).toBeGreaterThan(2);
    expect(Math.abs(SAN_FRANCISCO_PREDICTIONS.reduce((s, v) => s + v, 0) / 744)).toBeLessThan(0.15);
  });

  it('reproduces NOAA’s official predictions for January 2026 to about two centimetres', () => {
    const ours = predictions();
    expect(rms(ours, SAN_FRANCISCO_PREDICTIONS)).toBeLessThan(0.025);
    expect(Math.max(...ours.map((v, i) => Math.abs(v - SAN_FRANCISCO_PREDICTIONS[i])))).toBeLessThan(0.07);
  });

  it('needs the nodal corrections, and more constituents do better', () => {
    const top = (k: number) => [...SAN_FRANCISCO_CONSTITUENTS].sort((a, b) => b.amplitude - a.amplitude).slice(0, k);
    const errors = [1, 4, 8, 32].map((k) => rms(predictions(top(k)), SAN_FRANCISCO_PREDICTIONS));
    for (let i = 1; i < errors.length; i++) expect(errors[i]).toBeLessThan(errors[i - 1]);
    expect(errors[0]).toBeGreaterThan(0.25); // M2 alone misses San Francisco’s mixed tide
    expect(errors[2]).toBeLessThan(0.08);
    // nodal factors near their 18.6-year extremes stay modest
    for (const N of [0, 90, 180]) {
      expect(nodal('M2', N).f).toBeGreaterThan(0.95);
      expect(nodal('K1', N).f).toBeLessThan(1.13);
    }
    expect(nodal('S2', 40)).toEqual({ f: 1, u: 0 });
  });

  it('angles and single constituents are consistent', () => {
    const ms = SAN_FRANCISCO_PREDICTIONS_START + 5 * HOUR;
    const a = astronomicalAngles(ms);
    expect(a[0]).toBeCloseTo(180 + 75, 10);
    const m2 = SAN_FRANCISCO_CONSTITUENTS[0];
    expect(constituentHeight(m2, ms)).toBeCloseTo(nodal('M2', a[4]).f * m2.amplitude * Math.cos((constituentAngle(m2, ms) * Math.PI) / 180), 12);
    expect(constituentHeight({ ...m2, name: 'XX' }, ms)).toBe(0);
    expect(rms([], [])).toBe(0);
  });
});

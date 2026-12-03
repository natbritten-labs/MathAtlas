import { describe, expect, it } from 'vitest';
import { heading, polar, toDegrees, toRadians, vec } from '@/lib/geometry/core';
import {
  SPECIAL_ANGLES,
  arcLength,
  cosDeg,
  exactTrig,
  formatDegrees,
  formatPiMultiple,
  fullTurns,
  leftoverAfterSixRadii,
  measuredArcLength,
  measuredSectorArea,
  quadrant,
  reduceDegrees,
  referenceAngle,
  sectorArea,
  sinDeg,
  smallAngleRow,
  tanDeg,
  tangentLinePoint,
  unwrapAngle,
} from '@/lib/geometry/trig';

/** A small deterministic generator, so failures can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * Evaluate a display string such as "−√3⁄2", "½", "1⁄√3" independently of the
 * numeric value stored beside it, so the text itself is checked.
 */
function parseExact(text: string): number {
  let s = text.trim();
  let sign = 1;
  if (s.startsWith('−')) {
    sign = -1;
    s = s.slice(1);
  }
  const term = (t: string): number => {
    if (t === '½') return 0.5;
    const root = /^(\d*)√(\d+)$/.exec(t);
    if (root) return (root[1] ? Number(root[1]) : 1) * Math.sqrt(Number(root[2]));
    if (/^\d+$/.test(t)) return Number(t);
    throw new Error(`cannot parse "${t}" in "${text}"`);
  };
  const parts = s.split('⁄');
  if (parts.length === 1) return sign * term(parts[0]);
  if (parts.length === 2) return (sign * term(parts[0])) / term(parts[1]);
  throw new Error(`cannot parse "${text}"`);
}

describe('degrees and radians', () => {
  it('round-trips conversions', () => {
    const r = rng(1);
    for (let i = 0; i < 1000; i++) {
      const d = (r() - 0.5) * 4000;
      expect(toDegrees(toRadians(d))).toBeCloseTo(d, 9);
    }
    expect(toRadians(180)).toBeCloseTo(Math.PI, 15);
    expect(toDegrees(1)).toBeCloseTo(57.29577951, 7);
  });

  it('reduces angles to [0, 360)', () => {
    for (let d = -1080; d <= 1080; d += 0.5) {
      const r = reduceDegrees(d);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(360);
      const k = (d - r) / 360;
      expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-9);
    }
    expect(reduceDegrees(-1e-12)).toBe(0);
    expect(reduceDegrees(720 + 1e-11)).toBe(0);
    expect(reduceDegrees(NaN)).toBe(0);
  });
});

describe('quadrants and reference angles', () => {
  it('agrees with the signs of cos and sin from −1080° to 1080°', () => {
    for (let d = -1080; d <= 1080; d += 1) {
      const c = Math.cos(toRadians(d));
      const s = Math.sin(toRadians(d));
      const q = quadrant(d);
      if (d % 90 === 0) {
        expect(q).toBeNull();
        continue;
      }
      const expected = c > 0 && s > 0 ? 1 : c < 0 && s > 0 ? 2 : c < 0 && s < 0 ? 3 : 4;
      expect(q).toBe(expected);
    }
  });

  it('gives the acute angle to the x-axis, with sin and cos equal to ± those of it', () => {
    for (let d = -1080; d <= 1080; d += 1) {
      const ref = referenceAngle(d);
      expect(ref).toBeGreaterThanOrEqual(0);
      expect(ref).toBeLessThanOrEqual(90);
      expect(Math.abs(Math.sin(toRadians(d)))).toBeCloseTo(Math.sin(toRadians(ref)), 12);
      expect(Math.abs(Math.cos(toRadians(d)))).toBeCloseTo(Math.cos(toRadians(ref)), 12);
    }
    expect(referenceAngle(150)).toBe(30);
    expect(referenceAngle(225)).toBe(45);
    expect(referenceAngle(300)).toBe(60);
    expect(referenceAngle(-30)).toBe(30);
    expect(quadrant(NaN)).toBeNull();
  });

  it('counts whole turns towards zero', () => {
    expect(fullTurns(0)).toBe(0);
    expect(fullTurns(359.9)).toBe(0);
    expect(fullTurns(360)).toBe(1);
    expect(fullTurns(360 - 1e-11)).toBe(1);
    expect(fullTurns(400)).toBe(1);
    expect(fullTurns(1080)).toBe(3);
    expect(fullTurns(-30)).toBe(0);
    expect(fullTurns(-400)).toBe(-1);
    expect(fullTurns(Infinity)).toBe(0);
  });

  it('unwraps a point going round, in either direction, through many turns', () => {
    // Anticlockwise: three turns in steps of 7°.
    let theta = 0;
    for (let d = 7; d <= 1080; d += 7) {
      theta = unwrapAngle(theta, heading(vec(0, 0), polar(1, toRadians(d))));
      expect(toDegrees(theta)).toBeCloseTo(d, 9);
    }
    // Clockwise past 0 gives negative angles.
    theta = 0;
    for (let d = -5; d >= -1080; d -= 5) {
      theta = unwrapAngle(theta, heading(vec(0, 0), polar(1, toRadians(d))));
      expect(toDegrees(theta)).toBeCloseTo(d, 9);
    }
    expect(unwrapAngle(10 * Math.PI, 0)).toBeCloseTo(10 * Math.PI, 12);
  });
});

describe('exact values', () => {
  it('has sixteen special angles, the multiples of 30° and 45°', () => {
    expect(SPECIAL_ANGLES).toHaveLength(16);
    for (const d of SPECIAL_ANGLES) expect(d % 30 === 0 || d % 45 === 0).toBe(true);
  });

  it('every exact string parses to its numeric twin, which matches Math.sin and Math.cos to 1e-12', () => {
    for (let turn = -3; turn <= 2; turn++) {
      for (const base of SPECIAL_ANGLES) {
        const d = base + 360 * turn;
        const e = exactTrig(d);
        expect(e).not.toBeNull();
        if (!e) continue;
        const s = Math.sin(toRadians(d));
        const c = Math.cos(toRadians(d));
        expect(Math.abs(parseExact(e.sin.text) - s)).toBeLessThan(1e-12);
        expect(Math.abs(parseExact(e.cos.text) - c)).toBeLessThan(1e-12);
        expect(Math.abs(e.sin.value - s)).toBeLessThan(1e-12);
        expect(Math.abs(e.cos.value - c)).toBeLessThan(1e-12);
        expect(e.sin.value * e.sin.value + e.cos.value * e.cos.value).toBeCloseTo(1, 14);
        if (e.tan) {
          expect(Math.abs(parseExact(e.tan.text) - s / c)).toBeLessThan(1e-12);
          expect(Math.abs(e.tan.value - s / c)).toBeLessThan(1e-12);
        }
      }
    }
  });

  it('writes the familiar forms, with signs from the quadrant', () => {
    expect(exactTrig(30)?.sin.text).toBe('½');
    expect(exactTrig(150)?.cos.text).toBe('−√3⁄2');
    expect(exactTrig(225)?.sin.text).toBe('−√2⁄2');
    expect(exactTrig(225)?.tan?.text).toBe('1');
    expect(exactTrig(300)?.tan?.text).toBe('−√3');
    expect(exactTrig(180)?.sin.text).toBe('0');
    expect(exactTrig(90)?.cos.text).toBe('0');
    expect(exactTrig(-30)?.sin.text).toBe('−½');
    expect(exactTrig(20)).toBeNull();
    expect(exactTrig(30.5)).toBeNull();
    expect(exactTrig(NaN)).toBeNull();
  });

  it('tan is undefined exactly at odd multiples of 90°, and defined everywhere else', () => {
    for (let k = -12; k <= 12; k++) {
      const d = 90 * k;
      if (k % 2 !== 0) {
        expect(tanDeg(d)).toBeNull();
        expect(exactTrig(d)?.tan).toBeNull();
        expect(tangentLinePoint(d)).toBeNull();
      } else {
        expect(tanDeg(d)).toBe(0);
      }
    }
    expect(tanDeg(89.999)).toBeGreaterThan(50000);
    expect(tanDeg(90.001)).toBeLessThan(-50000);
    const r = rng(2);
    for (let i = 0; i < 500; i++) {
      const d = (r() - 0.5) * 2000;
      const t = tanDeg(d);
      expect(t).not.toBeNull();
      expect(Math.abs((t as number) - Math.tan(toRadians(d)))).toBeLessThan(1e-9 * Math.max(1, Math.abs(t as number) ** 2));
    }
  });

  it('sinDeg and cosDeg are exact at the special angles and match Math elsewhere', () => {
    expect(sinDeg(180)).toBe(0);
    expect(cosDeg(90)).toBe(0);
    expect(sinDeg(30)).toBe(0.5);
    expect(cosDeg(-720)).toBe(1);
    for (let k = 0; k <= 3086; k++) {
      const d = -1080 + (7 * k) / 10;
      expect(sinDeg(d)).toBeCloseTo(Math.sin(toRadians(d)), 12);
      expect(cosDeg(d)).toBeCloseTo(Math.cos(toRadians(d)), 12);
    }
  });

  it('the line from O through P meets the tangent line x = 1 at height tan θ', () => {
    for (const d of [10, 30, 45, 60, 80, 100, 135, 200, 300, -45]) {
      const T = tangentLinePoint(d);
      expect(T).not.toBeNull();
      if (!T) continue;
      const P = polar(1, toRadians(d));
      // O, P and T are collinear.
      expect(P.x * T.y - P.y * T.x).toBeCloseTo(0, 12);
      expect(T.x).toBe(1);
    }
  });
});

describe('radians, arcs and the wrapped radius', () => {
  it('arc length is rθ, measured or by formula, for any radius', () => {
    const r = rng(3);
    for (let i = 0; i < 200; i++) {
      const radius = 0.01 + r() * 50;
      const theta = r() * 2 * Math.PI;
      expect(arcLength(radius, theta)).toBeCloseTo(radius * theta, 12);
      expect(Math.abs(measuredArcLength(radius, theta) - radius * theta) / (radius * 2 * Math.PI)).toBeLessThan(1e-6);
      expect(Math.abs(measuredSectorArea(radius, theta) - sectorArea(radius, theta)) / (radius * radius * Math.PI)).toBeLessThan(1e-6);
    }
    expect(measuredArcLength(0, 1)).toBe(0);
    expect(measuredArcLength(-1, 1)).toBe(0);
    expect(measuredSectorArea(0, 1)).toBe(0);
  });

  it('after six radii, 2π − 6 of a radius is left, whatever the radius', () => {
    for (const radius of [0.001, 0.5, 1, 2.7, 10, 1000]) {
      expect(leftoverAfterSixRadii(radius) / radius).toBeCloseTo(2 * Math.PI - 6, 5);
    }
    expect(2 * Math.PI - 6).toBeCloseTo(0.2832, 4);
    expect(leftoverAfterSixRadii(0)).toBe(0);
  });

  it('one radian is about 57.3°, π radii reach halfway round', () => {
    expect(toDegrees(1)).toBeCloseTo(57.3, 1);
    expect(measuredArcLength(1, Math.PI)).toBeCloseTo(Math.PI, 6);
  });
});

describe('small angles', () => {
  it('percentage error at 1°, 5°, 10°, 20° matches direct computation', () => {
    const known: [number, number][] = [
      [1, 0.00508],
      [5, 0.127],
      [10, 0.510],
      [20, 2.06],
    ];
    for (const [d, approx] of known) {
      const row = smallAngleRow(d);
      const theta = (d * Math.PI) / 180;
      const direct = ((theta - Math.sin(theta)) / Math.sin(theta)) * 100;
      expect(row.radians).toBeCloseTo(theta, 15);
      expect(row.percentError).toBeCloseTo(direct, 10);
      expect(Math.abs(row.percentError - approx) / approx).toBeLessThan(0.01);
      expect(row.degreesRatio).toBeCloseTo(d / Math.sin(theta), 9);
    }
  });

  it('the error grows like θ²/6, and in degrees the guess is about 57 times too big', () => {
    for (let d = 0.1; d < 5; d += 0.1) {
      const theta = (d * Math.PI) / 180;
      expect(smallAngleRow(d).percentError / ((theta * theta) / 6) / 100).toBeCloseTo(1, 2);
      expect(smallAngleRow(d).degreesRatio).toBeCloseTo(180 / Math.PI, 0);
    }
  });

  it('returns the limits at 0° rather than NaN', () => {
    const row = smallAngleRow(0);
    expect(row.percentError).toBe(0);
    expect(row.degreesRatio).toBeCloseTo(180 / Math.PI, 12);
    for (let d = 0; d <= 180; d += 0.5) {
      const r = smallAngleRow(d);
      expect(Number.isFinite(r.percentError) && Number.isFinite(r.degreesRatio)).toBe(true);
    }
  });
});

describe('formatting', () => {
  it('writes multiples of π when they are nice', () => {
    expect(formatPiMultiple(0)).toBe('0');
    expect(formatPiMultiple(Math.PI)).toBe('π');
    expect(formatPiMultiple(-Math.PI)).toBe('−π');
    expect(formatPiMultiple(2 * Math.PI)).toBe('2π');
    expect(formatPiMultiple(Math.PI / 6)).toBe('π/6');
    expect(formatPiMultiple((3 * Math.PI) / 4)).toBe('3π/4');
    expect(formatPiMultiple(-Math.PI / 2)).toBe('−π/2');
    expect(formatPiMultiple((13 * Math.PI) / 6)).toBe('13π/6');
    expect(formatPiMultiple(Math.PI / 12)).toBe('π/12');
    expect(formatPiMultiple(toRadians(150))).toBe('5π/6');
    expect(formatPiMultiple(1)).toBeNull();
    expect(formatPiMultiple(toRadians(31))).toBeNull();
    expect(formatPiMultiple(NaN)).toBeNull();
    for (const d of SPECIAL_ANGLES) expect(formatPiMultiple(toRadians(d))).not.toBeNull();
  });

  it('writes degrees with a typographic minus and never NaN', () => {
    expect(formatDegrees(45)).toBe('45.0°');
    expect(formatDegrees(-45, 0)).toBe('−45°');
    expect(formatDegrees(-0.01, 1)).toBe('0.0°');
    expect(formatDegrees(NaN)).toBe('—');
  });
});

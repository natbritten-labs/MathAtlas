import { describe, expect, it } from 'vitest';
import { DEG, dist, vec, type Vec } from '@/lib/geometry/core';
import {
  ERATOSTHENES,
  EYE_HEIGHT,
  LIGHT_KM_PER_MICROSECOND,
  MERIDIAN_KM,
  STADION_OPTIONS,
  beaconSpread,
  bestStandingDistance,
  chainAngles,
  chainSpread,
  circumferenceFromShadow,
  elevationAngle,
  flatEarthShadow,
  flatEarthSunHeight,
  gaussian,
  heightFromOneAngle,
  heightFromTwoAngles,
  linearHeightError,
  oneAngleError,
  percentError,
  roundEarthShadow,
  seededRandom,
  shadowFigure,
  solveChain,
  stadiaToKm,
  trilaterate,
  twoAngleError,
} from '@/lib/geometry/survey';

describe('heights from one angle', () => {
  it('recovers the true height for random towers and distances', () => {
    const rand = seededRandom(7);
    for (let i = 0; i < 500; i++) {
      const H = 3 + 200 * rand();
      const d = 1 + 500 * rand();
      const a = elevationAngle(d, H)!;
      expect(heightFromOneAngle(d, a)).toBeCloseTo(H, 9);
    }
  });

  it('refuses angles of 0° and 90° and tops below the eye', () => {
    expect(heightFromOneAngle(10, 0)).toBeNull();
    expect(heightFromOneAngle(10, Math.PI / 2)).toBeNull();
    expect(heightFromOneAngle(0, 0.3)).toBeNull();
    expect(elevationAngle(10, EYE_HEIGHT)).toBeNull();
    expect(elevationAngle(0, 30)).toBeNull();
  });

  it('dh/dθ = d sec²θ matches a finite difference', () => {
    const rand = seededRandom(11);
    for (let i = 0; i < 200; i++) {
      const d = 2 + 100 * rand();
      const a = (5 + 75 * rand()) * DEG;
      const e = oneAngleError(d, a, 0.5 * DEG)!;
      const k = 1e-6;
      const fd = (heightFromOneAngle(d, a + k)! - heightFromOneAngle(d, a - k)!) / (2 * k);
      expect(e.derivative / fd).toBeCloseTo(1, 6);
      // The band contains the true height and its half-width is close to the linear estimate for small errors.
      const H = heightFromOneAngle(d, a)!;
      expect(e.low).toBeLessThan(H);
      if (e.high !== null) expect(e.high).toBeGreaterThan(H);
    }
    const small = oneAngleError(40, 30 * DEG, 0.01 * DEG)!;
    expect(((small.high! - small.low) / 2) / small.linear).toBeCloseTo(1, 3);
  });

  it('linear error is (d² + h′²)δ/d, the same as d sec²θ δ', () => {
    const d = 30;
    const hp = 40;
    const delta = 1 * DEG;
    const a = Math.atan2(hp, d);
    expect(linearHeightError(d, hp, delta)).toBeCloseTo(oneAngleError(d, a, delta, 0)!.linear, 10);
    expect(linearHeightError(0, hp, delta)).toBeNull();
  });

  it('the best standing distance d = h′ minimises the linear error', () => {
    for (const hp of [5, 28.4, 58.4]) {
      const delta = 1 * DEG;
      const best = bestStandingDistance(hp, delta)!;
      expect(best.distance).toBe(hp);
      expect(linearHeightError(best.distance, hp, delta)).toBeCloseTo(best.error, 10);
      for (let d = 0.5; d < 10 * hp; d += 0.37) expect(linearHeightError(d, hp, delta)!).toBeGreaterThanOrEqual(best.error - 1e-12);
    }
  });

  it('reports an unbounded band when the reading error reaches 90°', () => {
    const e = oneAngleError(1, 89 * DEG, 2 * DEG)!;
    expect(e.high).toBeNull();
    expect(Number.isFinite(e.low)).toBe(true);
  });
});

describe('heights from two angles', () => {
  it('recovers the height and distance for random geometry', () => {
    const rand = seededRandom(3);
    for (let i = 0; i < 500; i++) {
      const H = 100 + 3000 * rand();
      const near = 200 + 5000 * rand();
      const d = 20 + 2000 * rand();
      const beta = Math.atan2(H - EYE_HEIGHT, near);
      const alpha = Math.atan2(H - EYE_HEIGHT, near + d);
      const sol = heightFromTwoAngles(d, alpha, beta)!;
      expect(sol.height / H).toBeCloseTo(1, 9);
      expect(sol.nearDistance / near).toBeCloseTo(1, 9);
      expect(sol.farDistance / (near + d)).toBeCloseTo(1, 9);
    }
  });

  it('refuses equal or reversed angles', () => {
    expect(heightFromTwoAngles(100, 0.3, 0.3)).toBeNull();
    expect(heightFromTwoAngles(100, 0.4, 0.3)).toBeNull();
    expect(heightFromTwoAngles(0, 0.2, 0.3)).toBeNull();
    expect(twoAngleError(100, 0.3, 0.3, 0.01)).toBeNull();
  });

  it('partial derivatives match finite differences, and the error blows up as the angles close', () => {
    const d = 500;
    const alpha = 20 * DEG;
    const beta = 30 * DEG;
    const e = twoAngleError(d, alpha, beta, 0.1 * DEG)!;
    const k = 1e-7;
    const h = (a: number, b: number) => heightFromTwoAngles(d, a, b, 0)!.height;
    expect(e.dAlpha / ((h(alpha + k, beta) - h(alpha - k, beta)) / (2 * k))).toBeCloseTo(1, 5);
    expect(e.dBeta / ((h(alpha, beta + k) - h(alpha, beta - k)) / (2 * k))).toBeCloseTo(1, 5);
    const rel = (b: number) => twoAngleError(d, alpha, b, 0.1 * DEG)!.linear / heightFromTwoAngles(d, alpha, b, 0)!.aboveEye;
    expect(rel(21 * DEG)).toBeGreaterThan(rel(25 * DEG));
    expect(rel(25 * DEG)).toBeGreaterThan(rel(35 * DEG));
  });
});

describe('Eratosthenes', () => {
  it('7.2° and 5000 stadia give 250,000 stadia', () => {
    expect(circumferenceFromShadow(ERATOSTHENES.angle, ERATOSTHENES.stadia)).toBeCloseTo(250_000, 6);
  });

  it('gives these kilometres and errors for each stadion', () => {
    const km = STADION_OPTIONS.map((s) => stadiaToKm(250_000, s));
    expect(km[0]).toBeCloseTo(39_375, 6);
    expect(km[1]).toBeCloseTo(44_000, 6);
    expect(km[2]).toBeCloseTo(46_250, 6);
    const errs = km.map((k) => percentError(k, MERIDIAN_KM));
    expect(errs[0]).toBeCloseTo(-1.58, 2);
    expect(errs[1]).toBeCloseTo(9.98, 2);
    expect(errs[2]).toBeCloseTo(15.6, 1);
  });

  it('refuses a zero angle', () => {
    expect(circumferenceFromShadow(0, 5000)).toBeNull();
    expect(circumferenceFromShadow(2 * Math.PI, 5000)).toBeNull();
  });

  it('the shadow angle equals the angle at the centre, measured separately', () => {
    const rand = seededRandom(5);
    for (let i = 0; i < 300; i++) {
      const R = 500 + 10000 * rand();
      const theta = (0.5 + 80 * rand()) * DEG;
      const f = shadowFigure(R, theta, 0.1 * R)!;
      expect(f.shadowAngle).toBeCloseTo(theta, 9);
      expect(f.centralAngle).toBeCloseTo(theta, 9);
      // Shadow length is stick × tan θ, and the method recovers the circumference.
      expect(f.shadowLength! / (0.1 * R * Math.tan(theta))).toBeCloseTo(1, 9);
      expect(circumferenceFromShadow(f.shadowAngle, f.arc)! / (2 * Math.PI * R)).toBeCloseTo(1, 8);
    }
    const flat = shadowFigure(6371, 0, 100)!;
    expect(flat.shadowAngle).toBe(0);
    expect(circumferenceFromShadow(flat.shadowAngle, flat.arc)).toBeNull();
  });

  it('a flat Earth needs a Sun about 6,300 km up for a 7.2° shadow 800 km away', () => {
    const h = flatEarthSunHeight(7.2 * DEG, 800)!;
    expect(h).toBeCloseTo(800 / Math.tan(7.2 * DEG), 9);
    expect(h).toBeGreaterThan(6300);
    expect(h).toBeLessThan(6340);
    expect(flatEarthShadow(h, 800)).toBeCloseTo(7.2 * DEG, 12);
    expect(flatEarthSunHeight(0, 800)).toBeNull();
    expect(flatEarthSunHeight(90 * DEG, 800)).toBeNull();
    // The two pictures part company for distant cities.
    const R = 800 / (7.2 * DEG);
    expect(roundEarthShadow(R, 800)).toBeCloseTo(7.2 * DEG, 12);
    expect(roundEarthShadow(R, 4000)! - flatEarthShadow(h, 4000)!).toBeGreaterThan(3 * DEG);
  });
});

/** A zig-zag chain of stations heading east. */
function zigzag(n: number, base = 5): Vec[] {
  const pts: Vec[] = [vec(0, 0), vec(base * 0.3, base)];
  for (let k = 2; k < n; k++) pts.push(vec(k * 8 + (k % 2 ? 1 : -1), k % 2 ? 7 : -1));
  return pts;
}

describe('triangulation', () => {
  it('exact angles recover every station', () => {
    const stations = zigzag(8);
    const angles = chainAngles(stations)!;
    expect(angles).toHaveLength(6);
    const sol = solveChain(stations[0], stations[1], angles)!;
    sol.stations.forEach((p, k) => expect(dist(p, stations[k])).toBeLessThan(1e-9));
    expect(sol.steps[0].text.length).toBeGreaterThan(0);
    // Each step uses the law of sines: base ÷ sin γ = side ÷ sin β.
    for (const s of sol.steps) expect(s.base / Math.sin(s.gamma)).toBeCloseTo(s.fromFirst / Math.sin(s.beta), 9);
  });

  it('refuses a flat triangle', () => {
    expect(chainAngles([vec(0, 0), vec(1, 0), vec(2, 0)])).toBeNull();
    expect(chainAngles([vec(0, 0), vec(1, 0)])).toBeNull();
    expect(solveChain(vec(0, 0), vec(0, 0), [])).toBeNull();
  });

  it('with angle errors the spread grows along the chain, and with none it is zero', () => {
    const stations = zigzag(8);
    const spread = chainSpread(stations, 0.1 * DEG, 400, 9)!;
    const sd = spread.perStation.map((s) => s.sd);
    expect(sd[0]).toBe(0);
    expect(sd[1]).toBeLessThan(1e-9);
    expect(sd[7]).toBeGreaterThan(sd[2]);
    expect(sd[7]).toBeGreaterThan(sd[4]);
    const exact = chainSpread(stations, 0, 10)!;
    exact.perStation.forEach((s, k) => {
      expect(s.sd).toBeLessThan(1e-9);
      expect(s.mean).toBeCloseTo(dist(stations[0], stations[k]), 9);
    });
    // Bigger errors give a bigger spread, roughly in proportion.
    const big = chainSpread(stations, 1 * DEG, 400, 9)!;
    expect(big.perStation[7].sd / sd[7]).toBeGreaterThan(5);
  });
});

describe('trilateration', () => {
  const beacons = [vec(0, 0), vec(20, 2), vec(6, 18), vec(19, 17)];

  it('exact ranges give the exact position', () => {
    const rand = seededRandom(2);
    for (let i = 0; i < 200; i++) {
      const p = vec(-5 + 30 * rand(), -5 + 30 * rand());
      const fix = trilaterate(beacons.slice(0, 3), beacons.slice(0, 3).map((b) => dist(b, p)));
      expect(fix.kind).toBe('fix');
      if (fix.kind === 'fix') {
        expect(dist(fix.position, p)).toBeLessThan(1e-7);
        expect(fix.rms).toBeLessThan(1e-7);
      }
    }
  });

  it('with a common clock bias, four beacons recover position and bias exactly; three do not', () => {
    const rand = seededRandom(4);
    for (let i = 0; i < 200; i++) {
      const p = vec(2 + 16 * rand(), 2 + 14 * rand());
      const bias = (rand() * 6 - 3) * LIGHT_KM_PER_MICROSECOND;
      const ranges = beacons.map((b) => dist(b, p) + bias);
      const fix = trilaterate(beacons, ranges, { solveBias: true });
      expect(fix.kind).toBe('fix');
      if (fix.kind === 'fix') {
        expect(dist(fix.position, p)).toBeLessThan(1e-6);
        expect(fix.bias).toBeCloseTo(bias, 6);
      }
    }
    const p = vec(10, 8);
    const bias = 2 * LIGHT_KM_PER_MICROSECOND;
    const three = trilaterate(beacons.slice(0, 3), beacons.slice(0, 3).map((b) => dist(b, p) + bias));
    expect(three.kind).toBe('fix');
    if (three.kind === 'fix') expect(dist(three.position, p)).toBeGreaterThan(0.05);
  });

  it('noisy ranges give a least-squares fit with residuals at the noise level', () => {
    const rand = seededRandom(8);
    const sigma = 0.1;
    let rmsSum = 0;
    let errSum = 0;
    const runs = 200;
    for (let i = 0; i < runs; i++) {
      const p = vec(4 + 12 * rand(), 4 + 10 * rand());
      const ranges = beacons.map((b) => dist(b, p) + sigma * gaussian(rand));
      const fix = trilaterate(beacons, ranges);
      expect(fix.kind).toBe('fix');
      if (fix.kind !== 'fix') continue;
      rmsSum += fix.rms;
      errSum += dist(fix.position, p);
      // The fit is a least-squares minimum: nudging the position does not lower the sum of squares.
      const ss = (q: Vec) => beacons.reduce((s, b, k) => s + (dist(b, q) - ranges[k]) ** 2, 0);
      const best = ss(fix.position);
      for (const [dx, dy] of [[1e-4, 0], [-1e-4, 0], [0, 1e-4], [0, -1e-4]]) expect(ss(vec(fix.position.x + dx, fix.position.y + dy))).toBeGreaterThanOrEqual(best - 1e-12);
    }
    // With 4 ranges and 2 unknowns the expected rms residual is σ√(2/4) ≈ 0.07.
    expect(rmsSum / runs).toBeGreaterThan(0.3 * sigma);
    expect(rmsSum / runs).toBeLessThan(1.2 * sigma);
    expect(errSum / runs).toBeLessThan(3 * sigma);
  });

  it('beacons in a line, or too few, are reported rather than returned as NaN', () => {
    const line = [vec(0, 0), vec(5, 5), vec(10, 10), vec(15, 15)];
    const p = vec(3, 9);
    const fix = trilaterate(line, line.map((b) => dist(b, p)));
    expect(fix.kind).toBe('degenerate');
    if (fix.kind === 'degenerate') expect(fix.reason).toBe('collinear');
    const same = [vec(1, 1), vec(1, 1), vec(1, 1)];
    expect(trilaterate(same, [1, 1, 1]).kind).toBe('degenerate');
    expect(trilaterate(beacons.slice(0, 3), [1, 2, 3], { solveBias: true }).kind).toBe('degenerate');
    expect(trilaterate(beacons.slice(0, 3), [1, NaN, 3]).kind).toBe('degenerate');
    expect(beaconSpread(line)).toBeLessThan(1e-9);
    expect(beaconSpread(beacons)).toBeGreaterThan(0.5);
  });

  it('a microsecond of clock error is about 300 m', () => {
    expect(LIGHT_KM_PER_MICROSECOND * 1000).toBeCloseTo(299.79, 2);
  });
});

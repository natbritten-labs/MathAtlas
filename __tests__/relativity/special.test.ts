import { describe, expect, it } from 'vitest';
import { addVelocities, boost, dopplerAlong, gamma, interval2, judgeFrame, lightMeets, makeTimelike, positionAt, properTime, relaxWorldline, separation, ticksAlong, type Event2 } from '@/lib/relativity/minkowski';
import { ageAt, cruise, eventAtAge, flightAt, halfAndHalf, launchChain, ONE_G, roundTheWorld, tripLine, yearlySignals } from '@/lib/relativity/trips';
import { ARM, etherRoundTrip, etherShift, EVENING, foldedMean, halfTurnAmplitude, NOON, ORBITAL_BETA } from '@/lib/relativity/michelson';
import { aberrate, brightStars, dopplerFactor, emissionTime, magnitudeShift, restDirection, terrellAngle, travellerDoppler, unit, type Vec3 } from '@/lib/relativity/seeing';
import { bell, hyperbolic, reaches, rindler, sagnac, sagnacSeconds, toRindler } from '@/lib/relativity/acceleration';

const close = (a: number, b: number, d = 10) => expect(a).toBeCloseTo(b, d);

describe('flat spacetime', () => {
  it('boosts keep the interval, undo each other and add as velocities do', () => {
    for (const b of [-0.99, -0.3, 0, 0.6, 0.9999]) {
      const e = boost({ x: 3, t: 1.2 }, b);
      close(interval2({ x: 0, t: 0 }, e), 1.44 - 9, 6);
      const back = boost(e, -b);
      close(back.x, 3, 6);
      close(back.t, 1.2, 6);
    }
    const twice = boost(boost({ x: 1, t: 2 }, 0.5), 0.6);
    const once = boost({ x: 1, t: 2 }, addVelocities(0.5, 0.6));
    close(twice.x, once.x);
    close(twice.t, once.t);
    close(gamma(0.6), 1.25);
  });
  it('sorts separations', () => {
    const o = { x: 0, t: 0 };
    expect(separation(o, { x: 1, t: 2 })).toBe('timelike');
    expect(separation(o, { x: -2, t: 2 })).toBe('lightlike');
    expect(separation(o, { x: 2, t: 1 })).toBe('spacelike');
    expect(separation(o, o)).toBe('same');
  });
  it('reads clocks along bent world lines, the same in every frame', () => {
    const line = tripLine([{ beta: 0.6, duration: 5 }, { beta: -0.6, duration: 5 }]);
    close(properTime(line), 8);
    close(properTime(line.map((e) => boost(e, 0.7))), 8, 8);
    const ticks = ticksAlong(line, 1);
    expect(ticks.length).toBe(8);
    close(ticks[0].t, 1.25);
    close(ticks[7].t, 10, 8);
    close(ageAt(line, 5), 4);
    close(eventAtAge(line, 6).t, 7.5);
    expect(ticksAlong(line, 0)).toEqual([]);
  });
  it('never lets a drawn world line outrun light, whatever the stroke', () => {
    const wild: Event2[] = Array.from({ length: 80 }, (_, i) => ({ x: 5 * Math.sin(i * 1.7), t: i * 0.1 - (i % 7) * 0.13 }));
    for (const s of [wild, [...wild].reverse(), [{ x: 0, t: 0 }, { x: 9, t: 1 }]]) {
      const { line, bent } = makeTimelike(s, 0.96);
      expect(bent).toBeGreaterThan(0);
      for (let i = 1; i < line.length; i++) {
        expect(line[i].t).toBeGreaterThan(line[i - 1].t);
        expect(Math.abs(line[i].x - line[i - 1].x)).toBeLessThanOrEqual(0.9600001 * (line[i].t - line[i - 1].t));
      }
    }
    expect(makeTimelike([]).line).toEqual([]);
    expect(makeTimelike([{ x: 0, t: 0 }, { x: 0.1, t: 1 }]).bent).toBe(0);
  });
  it('finds where light meets a world line', () => {
    const line = tripLine([{ beta: 0.6, duration: 5 }, { beta: -0.6, duration: 5 }]);
    const e = lightMeets(line, { x: 0, t: 1 }, 1)!;
    close(e.t - e.x, 1);
    close(e.t, 2.5);
    expect(lightMeets(line, { x: 0, t: 11 }, 1)).toBeNull();
    close(positionAt(line, 2)!, 1.2);
    expect(positionAt(line, 12)).toBeNull();
  });
  it('makes the straight line the longest', () => {
    let line: Event2[] = [0, 1, 2, 3, 4, 5].map((t) => ({ t, x: [0, 0.7, -0.1, 0.6, -0.2, 0][t] }));
    let last = properTime(line);
    for (let i = 0; i < 60; i++) {
      line = relaxWorldline(line);
      const now = properTime(line);
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
    close(last, 5, 6);
  });
  it('only the Lorentz transformation passes both tests of a frame', () => {
    const g = gamma(0.5);
    const right = judgeFrame({ tick: { x: 0.5 * g, t: g }, mark: { x: g, t: 0.5 * g } });
    close(right.lightError, 0);
    close(right.symmetryError, 0);
    const galileo = judgeFrame({ tick: { x: 0.5, t: 1 }, mark: { x: 1, t: 0 } });
    close(galileo.symmetryError, 0);
    expect(galileo.lightError).toBeGreaterThan(0.4);
    const unscaled = judgeFrame({ tick: { x: 0.5, t: 1 }, mark: { x: 1, t: 0.5 } });
    close(unscaled.lightError, 0);
    close(unscaled.symmetryError, 0.25);
  });
});

describe('journeys', () => {
  it('counts the birthday signals each twin sees', () => {
    const away = tripLine([{ beta: 0.6, duration: 5 }, { beta: -0.6, duration: 5 }]);
    const home = tripLine([{ beta: 0, duration: 10 }]);
    const seenByTraveller = yearlySignals(home, away);
    const seenAtHome = yearlySignals(away, home);
    expect(seenByTraveller.length).toBe(9);
    expect(seenAtHome.length).toBe(7);
    // Out at 0.6 the Doppler factor is a half, back it is two.
    close(seenAtHome[1].got.t - seenAtHome[0].got.t, 2);
    close(1 / dopplerAlong(0.6), 2);
    expect(seenByTraveller.filter((s) => s.receiverAge <= 4 + 1e-9).length).toBe(2);
  });
  it('flies to the stars at one gravity', () => {
    expect(ONE_G).toBeGreaterThan(1.03);
    expect(ONE_G).toBeLessThan(1.04);
    const p = halfAndHalf(4.2465, ONE_G);
    expect(p.shipYears).toBeCloseTo(3.54, 1);
    expect(p.homeYears).toBeCloseTo(5.87, 1);
    const mid = flightAt(4.2465, ONE_G, p.shipYears / 2);
    close(mid.x, 4.2465 / 2, 8);
    close(mid.gamma, p.topGamma, 8);
    const end = flightAt(4.2465, ONE_G, p.shipYears);
    close(end.x, 4.2465, 8);
    close(end.t, p.homeYears, 8);
    expect(halfAndHalf(2.5e6, ONE_G).shipYears).toBeLessThan(30);
    close(cruise(1, 1e-4).x, 0.5e-8, 12);
    close(p.massRatio, Math.exp(ONE_G * p.shipYears), 6);
  });
  it('stacks launchers without reaching light', () => {
    const { einstein, galileo } = launchChain(0.5, 12);
    close(einstein[1], 0.8);
    expect(einstein[11]).toBeLessThan(1);
    close(Math.atanh(einstein[3]), 4 * Math.atanh(0.5));
    expect(galileo[2]).toBe(1.5);
    expect(roundTheWorld(4, 0.8)).toEqual({ home: 5, traveller: expect.closeTo(3, 10) });
  });
});

describe('Michelson and Morley', () => {
  it('gives the round-trip times of 1887', () => {
    close(etherRoundTrip(1, 0.5, 0), 2 / 0.75);
    close(etherRoundTrip(1, 0.5, Math.PI / 2), 2 / Math.sqrt(0.75));
    // Turning by a quarter turn should have moved the pattern by about 0.4 fringe.
    expect(etherShift(ORBITAL_BETA, 0) - etherShift(ORBITAL_BETA, Math.PI / 2)).toBeCloseTo(0.37, 1);
    expect(ARM).toBe(11);
  });
  it('reproduces the paper’s own means and finds almost nothing', () => {
    for (const r of [...NOON, ...EVENING]) expect(r.length).toBe(17);
    close((NOON[0][0] + NOON[1][0] + NOON[2][0]) / 3, 43.1, 0);
    for (const runs of [NOON, EVENING]) expect(halfTurnAmplitude(foldedMean(runs))).toBeLessThan(0.02);
  });
});

describe('seeing', () => {
  it('finds when the light left', () => {
    const p: Vec3 = [3, 0, 4];
    close(emissionTime(p, [0, 0, 0], 0), -5);
    const v: Vec3 = [0.8, 0, 0];
    const t = emissionTime(p, v, 2);
    close(Math.hypot(p[0] + v[0] * t, p[2]), 2 - t);
    expect(t).toBeLessThan(2);
  });
  it('agrees with itself: aberration two ways, Doppler two ways', () => {
    for (const b of [0, 0.5, 0.99]) {
      for (const th of [0.1, 1, 2, 3]) {
        const seen = aberrate(th, b);
        close(Math.cos(seen), (Math.cos(th) + b) / (1 + b * Math.cos(th)));
        const d = restDirection([Math.sin(seen), 0, Math.cos(seen)], b);
        close(Math.atan2(d[0], d[2]), th, 8);
        close(Math.hypot(...d), 1, 10);
        // In the traveller's frame the source comes at −β along z.
        close(travellerDoppler(seen, b), dopplerFactor(unit([Math.sin(seen), 0, Math.cos(seen)]), [0, 0, -b]), 9);
      }
    }
  });
  it('turns a passing box by arcsin β', () => {
    // Far away and crossing at right angles: light from the back edge left earlier by its depth.
    const b = 0.6;
    const depth = 1;
    const back = emissionTime([600, 0, 1000 + depth], [b, 0, 0], 0);
    const front = emissionTime([600, 0, 1000], [b, 0, 0], 0);
    expect((front - back) * b).toBeCloseTo(depth * Math.sin(terrellAngle(b)), 2);
  });
  it('has the bright stars where they are', () => {
    const s = brightStars();
    expect(s.length).toBeGreaterThan(900);
    expect(s[0].hr).toBe(2491);
    expect(s[0].mag).toBe(-1.46);
    for (const q of s) close(Math.hypot(...q.dir), 1, 9);
    const polaris = s.find((q) => q.hr === 424)!;
    expect(polaris.dir[2]).toBeGreaterThan(0.999);
    close(magnitudeShift(6000, 1), 0);
    expect(magnitudeShift(3500, 2)).toBeLessThan(-2);
    expect(magnitudeShift(6000, 0.3)).toBeGreaterThan(3);
  });
});

describe('acceleration', () => {
  it('hovers on hyperbolas and loses sight of what falls behind', () => {
    const e = rindler(2, 0.7);
    const r = toRindler(e)!;
    close(r.rho, 2);
    close(r.eta, 0.7);
    expect(toRindler({ x: 1, t: 2 })).toBeNull();
    const eta = reaches({ x: 1, t: 0.5 }, 1)!;
    const got = rindler(1, eta);
    close(got.t - got.x, -0.5);
    expect(reaches({ x: 0.5, t: 0.6 }, 1)).toBeNull();
  });
  it('stretches Bell’s string unless the front ship eases off', () => {
    for (const t of [0, 0.5, 2, 10]) {
      close(bell(1, 0.5, t, 'same').gap, 1);
      close(bell(1, 0.5, t, 'rigid').proper, 1, 7);
    }
    expect(bell(1, 0.5, 4, 'same').proper).toBeGreaterThan(2);
    // For a short string the stretch is γ.
    expect(bell(0.01, 0.5, 4, 'same').proper / 0.01).toBeCloseTo(hyperbolic(0, 0.5, 4).gamma, 1);
  });
  it('sends light round a spinning ring unevenly', () => {
    const s = sagnac(1, 0.5);
    close(s.difference, (4 * Math.PI * 0.5) / (1 - 0.25));
    close(s.rimDifference, 2 * s.gap, 9);
    // Michelson, Gale and Pearson 1925: 612 m × 339 m at latitude 41°46′, light of 570 nm, 0.23 of a fringe.
    const area = 612 * 339 * Math.sin((41.77 * Math.PI) / 180);
    expect((sagnacSeconds(area, 7.2921e-5) * 299792458) / 570e-9).toBeCloseTo(0.236, 2);
  });
});

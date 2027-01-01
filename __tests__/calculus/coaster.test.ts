import { describe, expect, it } from 'vitest';
import { Route } from '@/components/Calculus/Differential/Room/build';
import { STANDS, STEEPEST, makeTrack, reshape, speedAt, twoPointSlope, type Stand } from '@/lib/calculus/coaster';
import { errorOrder, linearization } from '@/lib/calculus/approximation';
import { classifyCriticalPoints, inflectionPoints, shapeStory } from '@/lib/calculus/graphShape';
import { derivative, findRoots, integrate, seededRandom } from '@/lib/calculus/numeric';

const track = makeTrack(STANDS);
const places = Array.from({ length: 251 }, (_, i) => 0.7 + i * 0.505);

/** Tracks a visitor could make by pulling stands about */
const pulled = (seed: number) => {
  const random = seededRandom(seed);
  let stands: readonly Stand[] = STANDS;
  for (let k = 0; k < 25; k++) stands = reshape(stands, 1 + Math.floor(random() * 6), 10 + random() * 32);
  return stands;
};
const tracks = [track, ...Array.from({ length: 30 }, (_, s) => makeTrack(pulled(s + 1)))];

/** Places with a clear bend, where the next term is not what counts */
const bent = places.filter((x) => Math.abs(track.ddf(x)) > 0.08 && STANDS.every((s) => Math.abs(s.x - x) > 0.2));

describe('the coaster track', () => {
  it('passes through its stands', () => {
    for (const s of STANDS) expect(track.f(s.x)).toBeCloseTo(s.h, 9);
  });

  it('has the slope and bend that difference quotients give', () => {
    for (const t of tracks) for (const x of places) {
      expect(t.df(x)).toBeCloseTo(derivative(t.f, x), 6);
      expect(t.ddf(x)).toBeCloseTo(derivative(t.df, x), 6);
    }
  });

  it('gets its height back when the slope is added up', () => {
    for (const b of [17, 52, 86, 128]) expect(integrate(track.df, 0, b)).toBeCloseTo(track.f(b) - track.f(0), 7);
  });

  it('has no corner or jump in slope, bend or the rate of change of the bend at a stand', () => {
    const e = 1e-5;
    for (const { x } of STANDS.slice(1, -1)) {
      expect(track.df(x - e)).toBeCloseTo(track.df(x + e), 4);
      expect(track.ddf(x - e)).toBeCloseTo(track.ddf(x + e), 4);
      expect((track.ddf(x) - track.ddf(x - e)) / e).toBeCloseTo((track.ddf(x + e) - track.ddf(x)) / e, 3);
    }
  });

  it('agrees with the tangent line to second order', () => {
    expect(bent.length).toBeGreaterThan(40);
    for (const x of bent) expect(errorOrder(track.f, track.f(x), track.df(x), x)).toBeCloseTo(2, 1);
  });

  it('is never steeper than promised', () => {
    for (const t of tracks) for (const x of places) expect(Math.abs(t.df(x))).toBeLessThan(STEEPEST);
  });
});

describe('level places', () => {
  it('are tops, bottoms and shelves exactly where the module’s own tests say', () => {
    const words = { max: 'top', min: 'bottom', neither: 'shelf' } as const;
    for (const t of tracks) {
      const found = classifyCriticalPoints(t.f, t.df, t.ddf, 1, 127);
      expect(found.map((c) => words[c.kind])).toEqual(t.levels.map((l) => l.kind));
      found.forEach((c, i) => expect(Math.abs(c.x - t.levels[i].x)).toBeLessThan(1e-3));
    }
  });

  it('match the highest and lowest places of a fine search by height alone', () => {
    const n = 128_000;
    const y = Array.from({ length: n + 1 }, (_, i) => track.f((i * 128) / n));
    const found = y.flatMap((v, i) => (i > 0 && i < n && (v - y[i - 1]) * (v - y[i + 1]) > 0 ? [[(i * 128) / n, v > y[i - 1] ? 'top' : 'bottom']] : []));
    expect(found).toEqual(track.levels.filter((l) => l.kind !== 'shelf').map((l) => [l.x, l.kind]));
  });

  it('has one shelf, which is neither: the track falls on both sides of it', () => {
    const [shelf, ...rest] = track.levels.filter((l) => l.kind === 'shelf');
    expect(rest).toEqual([]);
    expect(track.df(shelf.x)).toBeCloseTo(0, 12);
    expect(track.ddf(shelf.x)).toBeCloseTo(0, 12);
    for (const d of [0.01, 0.1, 1, 4]) {
      expect(track.f(shelf.x - d)).toBeGreaterThan(track.f(shelf.x));
      expect(track.f(shelf.x + d)).toBeLessThan(track.f(shelf.x));
      expect(track.df(shelf.x - d)).toBeLessThan(0);
      expect(track.df(shelf.x + d)).toBeLessThan(0);
    }
  });

  it('turn into a shelf when a hill is pulled below its neighbour', () => {
    const t = makeTrack(reshape(STANDS, 3, 18.5));
    expect(t.levels[2].kind).toBe('shelf');
  });
});

describe('pulling a stand', () => {
  it('moves every hill and valley both ways, and leaves the others alone', () => {
    for (let i = 1; i < STANDS.length - 1; i++) for (const by of [0.4, -0.4]) {
      const next = reshape(STANDS, i, STANDS[i].h + by);
      expect(next[i].h).toBeCloseTo(STANDS[i].h + by, 9);
      expect(next.filter((_, k) => k !== i)).toEqual(STANDS.filter((_, k) => k !== i));
    }
  });

  it('stops where the track would get too steep', () => {
    const next = reshape(STANDS, 6, 60);
    expect(next[6].h).toBeGreaterThan(STANDS[6].h);
    expect(next[6].h).toBeLessThan(36);
  });
});

describe('the second curve', () => {
  it('has the sign that the module’s reading of the graph gives', () => {
    for (const x of places) {
      const story = shapeStory(track.df(x), track.ddf(x));
      const middle = (track.f(x - 0.05) + track.f(x + 0.05)) / 2;
      if (story.includes('bending upward')) expect(middle).toBeGreaterThan(track.f(x));
      if (story.includes('bending downward')) expect(middle).toBeLessThan(track.f(x));
    }
  });

  it('is zero where the slope is steepest', () => {
    for (const x of inflectionPoints(track.f, track.ddf, 1, 127)) expect(derivative(track.df, x)).toBeCloseTo(0, 6);
    expect(findRoots(track.ddf, 1, 127).length).toBeGreaterThanOrEqual(7);
  });
});

describe('two points sliding together', () => {
  it('give a slope whose error halves when the gap halves, towards half the bend times the gap', () => {
    for (const x of bent) {
      const miss = (gap: number) => twoPointSlope(track, x, gap) - track.df(x);
      expect(miss(1e-3) / miss(5e-4)).toBeCloseTo(2, 2);
      expect(miss(1e-4) / 1e-4).toBeCloseTo(track.ddf(x) / 2, 4);
      const line = linearization(track.f(x), twoPointSlope(track, x, 5), x);
      expect(line(x + 5)).toBeCloseTo(track.f(x + 5), 9);
    }
  });
});

describe('speed', () => {
  it('keeps the sum of height and motion the same after the first top', () => {
    const energy = (x: number) => 9.81 * track.f(x) + speedAt(track, x) ** 2 / 2;
    for (const x of places.filter((p) => p > 30)) expect(energy(x)).toBeCloseTo(energy(30.5), 9);
  });

  it('is not the slope: equal slopes at different heights have different speeds', () => {
    expect(track.df(70)).toBeCloseTo(track.df(100), 9);
    expect(speedAt(track, 100)).toBeGreaterThan(speedAt(track, 70) + 2);
  });

  it('never falls to nothing, even on a hill higher than the first', () => {
    for (const t of tracks) for (const x of places) expect(speedAt(t, x)).toBeGreaterThanOrEqual(3.5);
  });
});

describe('the headlamp in the scene', () => {
  const route = new Route(track);

  it('stands on the graph and shines along the tangent line, one metre being as long up as along', () => {
    for (const x of places) {
      const { at, way } = route.spot(x);
      expect(at.x).toBeCloseTo(x, 9);
      expect(at.y).toBeCloseTo(track.f(x), 9);
      expect(way.length()).toBeCloseTo(1, 12);
      expect(way.z).toBe(0);
      expect(way.y / way.x).toBeCloseTo(derivative(track.f, x), 6);
    }
    // Followed along the beam, the track leaves it only to second order
    for (const x of bent) {
      const { at, way } = route.spot(x);
      const off = (s: number) => track.f(at.x + way.x * s) - (at.y + way.y * s);
      expect(off(2e-3) / off(1e-3)).toBeCloseTo(4, 1);
    }
  });

  it('goes round behind the graph without a break', () => {
    for (const u of [track.to, route.round]) {
      expect(route.spot(u - 1e-4).at.distanceTo(route.spot(u + 1e-4).at)).toBeLessThan(1e-3);
      expect(route.spot(u - 1e-3).way.dot(route.spot(u + 1e-3).way)).toBeGreaterThan(0.999);
    }
    for (let s = 1; s < route.back; s += 1) expect(route.spot(track.to + s).at.z).toBeLessThan(route.spot(64).at.z);
  });
});

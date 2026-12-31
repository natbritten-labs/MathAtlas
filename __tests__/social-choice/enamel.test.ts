import { describe, expect, it } from 'vitest';
import { GEMS, SPREAD, countCrowd, crowdShares, nearestGem, type DishRule } from '@/lib/social-choice/enamel';
import { makeProfile, seededRandom, type Profile } from '@/lib/social-choice/profiles';
import type { Point } from '@/lib/social-choice/spatial';

const RULES: DishRule[] = ['plurality', 'irv', 'borda', 'condorcet'];
const [RUBY, , EMERALD, , AMETHYST] = [0, 1, 2, 3, 4];

/** Pairs of standard normal numbers */
function normals(n: number, seed: number): Point[] {
  const rand = seededRandom(seed);
  return Array.from({ length: n }, () => {
    const r = Math.sqrt(-2 * Math.log(1 - rand()));
    const t = 2 * Math.PI * rand();
    return [r * Math.cos(t), r * Math.sin(t)] as Point;
  });
}

/**
 * The same elections held the plain way, sharing no code with the library:
 * each voter is a point, and each ballot is looked at voter by voter.
 */
function poll(gems: readonly Point[], [cx, cy]: Point, voters: readonly Point[], spread = SPREAD) {
  const m = gems.length;
  const far = voters.map(([x, y]) => gems.map(([a, b]) => Math.hypot(a - cx - spread * x, b - cy - spread * y)));
  const first = (alive: number[]) => {
    const votes = new Array<number>(m).fill(0);
    for (const d of far) votes[alive.reduce((best, i) => (d[i] < d[best] ? i : best))]++;
    return votes.map((v) => v / voters.length);
  };
  const beats = gems.map((_, i) => gems.map((__, j) => far.reduce((s, d) => s + (d[i] < d[j] ? 1 : 0), 0) / voters.length));
  const top = (v: number[]) => v.indexOf(Math.max(...v));
  let alive = gems.map((_, i) => i);
  while (alive.length > 1) {
    const votes = first(alive);
    const last = alive.reduce((worst, i) => (votes[i] < votes[worst] ? i : worst));
    alive = alive.filter((i) => i !== last);
  }
  const points = beats.map((row) => row.reduce((s, v) => s + v, 0));
  const pairs = beats.findIndex((row, i) => row.every((v, j) => i === j || v > 0.5));
  return { first: first(gems.map((_, i) => i)), points, beats, winners: { plurality: top(first(gems.map((_, i) => i))), irv: alive[0], borda: top(points), condorcet: pairs } };
}

describe('the enamelled dish', () => {
  it('counts small electorates by hand, where all four rules can disagree with the most votes', () => {
    // First choices A 8, B 7, C 6. C drops out and its voters go to B, who wins 13 to 8.
    // Points: A 16, B 7·2 + 8·0 + 6·1 = 20, C 8 + 7 + 12 = 27. Pairs: C beats A 13–8 and B 14–7.
    const p = makeProfile(3, [[[0, 2, 1], 8], [[1, 2, 0], 7], [[2, 1, 0], 6]]);
    expect(RULES.map((r) => countCrowd(r, p).winner)).toEqual([0, 1, 2, 2]);
    expect(countCrowd('plurality', p)).toMatchObject({ rows: [[8, 7, 6]], margin: 1 });
    expect(countCrowd('irv', p)).toMatchObject({ rows: [[8, 7, 6], [8, 13, -1]], margin: 1 });
    expect(countCrowd('borda', p)).toMatchObject({ rows: [[16, 20, 27]], margin: 7 });
    expect(countCrowd('condorcet', p)).toMatchObject({ rows: [[0, 1, 2]], margin: 5 });

    // Points and pairs disagree: A beats both one to one, yet B has more points
    const q = makeProfile(3, [[[0, 1, 2], 3], [[1, 2, 0], 2]]);
    expect(countCrowd('condorcet', q).winner).toBe(0);
    expect(countCrowd('borda', q)).toMatchObject({ winner: 1, rows: [[6, 7, 2]] });
  });

  it('breaks ties for the lower number, and says that they are ties', () => {
    const p = makeProfile(2, [[[0, 1], 5], [[1, 0], 5]]);
    for (const rule of RULES) expect(countCrowd(rule, p)).toMatchObject({ winner: 0, margin: 0 });
    const cycle = makeProfile(3, [[[0, 1, 2], 1], [[1, 2, 0], 1], [[2, 0, 1], 1]]);
    for (const rule of RULES) expect(countCrowd(rule, cycle).winner).toBe(0);
    // A crowd exactly between two gems
    const crowd = crowdShares([[-0.4, 0], [0.4, 0]], [0, 0.2]);
    for (const rule of RULES) expect(countCrowd(rule, crowd).margin).toBeLessThan(1e-9);
  });

  it('splits a crowd between two gems just as the normal law says', () => {
    const share = (p: Profile) => countCrowd('plurality', p).rows[0][0];
    // The line between lies 0, 1 and 2 spreads away: Φ(0), Φ(1), Φ(2)
    for (const [x, phi] of [[0, 0.5], [-0.3, 0.8413447], [-0.6, 0.9772499]]) {
      expect(share(crowdShares([[-0.5, 0.1], [0.5, 0.1]], [x, 0.37], 0.3))).toBeCloseTo(phi, 4);
    }
    const all = crowdShares(GEMS, [0.1, 0.2]);
    expect(Array.from(all.counts).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
  });

  it('has the same shares as 60,000 separate voters', () => {
    const voters = normals(60_000, 5);
    for (const at of [[0, 0], [0.5, -0.3], [-0.2, 0.7]] as Point[]) {
      const crowd = crowdShares(GEMS, at);
      const seen = poll(GEMS, at, voters);
      countCrowd('plurality', crowd).rows[0].forEach((v, i) => expect(Math.abs(v - seen.first[i])).toBeLessThan(0.008));
      countCrowd('borda', crowd).rows[0].forEach((v, i) => expect(Math.abs(v - seen.points[i])).toBeLessThan(0.02));
    }
  });

  it('elects whom separate voters elect, at random points and for random gems', () => {
    const voters = normals(8_000, 11);
    const rand = seededRandom(3);
    let clear = 0;
    for (let k = 0; k < 90; k++) {
      const gems = k % 2 ? GEMS : Array.from({ length: 5 }, () => [1.4 * rand() - 0.7, 1.4 * rand() - 0.7] as Point);
      const at: Point = [1.6 * rand() - 0.8, 1.6 * rand() - 0.8];
      const crowd = crowdShares(gems, at);
      const seen = poll(gems, at, voters);
      for (const rule of RULES) {
        const { winner, margin } = countCrowd(rule, crowd);
        // Four standard errors of a difference of shares, and more for points
        if (margin < (rule === 'borda' ? 0.1 : 0.045)) continue;
        clear++;
        expect(seen.winners[rule]).toBe(winner);
      }
    }
    expect(clear).toBeGreaterThan(150);
  }, 30_000);

  it('makes the ruby lose at home in the run-off, however finely it is counted', () => {
    const results = [720, 1440, 2880, 5760].map((n) => countCrowd('irv', crowdShares(GEMS, GEMS[RUBY], SPREAD, n)));
    for (const r of results) {
      expect(r.winner).toBe(EMERALD);
      expect(r.margin).toBeCloseTo(results[3].margin, 3);
      expect(r.margin).toBeGreaterThan(0.012);
    }
    // And with 60,000 separate voters
    expect(poll(GEMS, GEMS[RUBY], normals(60_000, 17)).winners.irv).toBe(EMERALD);
    // With the most votes it loses there too, and in pairs it wins
    const home = crowdShares(GEMS, GEMS[RUBY]);
    expect(countCrowd('plurality', home).winner).toBe(AMETHYST);
    expect(countCrowd('condorcet', home).winner).toBe(RUBY);
  });

  it('gives every pairwise contest to the gem nearest the middle, for any crowd that is even about it', () => {
    const rand = seededRandom(21);
    // Lopsided shapes, but each voter has an opposite one: a stretched cloud, and a ring
    const half = normals(700, 8);
    const crowds = [half.map(([x, y]) => [1.6 * x + 0.7 * y, 0.3 * y] as Point), half.map(([x, y]) => { const r = Math.hypot(x, y); return [x / r, y / r] as Point; })]
      .map((h) => [...h, ...h.map(([x, y]) => [-x, -y] as Point)]);
    for (let k = 0; k < 60; k++) {
      const gems = Array.from({ length: 5 }, () => [1.4 * rand() - 0.7, 1.4 * rand() - 0.7] as Point);
      const at: Point = [1.4 * rand() - 0.7, 1.4 * rand() - 0.7];
      const near = nearestGem(gems, at);
      expect(countCrowd('condorcet', crowdShares(gems, at)).winner).toBe(near);
      // Never more than half against it. A finite crowd may split evenly.
      for (const crowd of crowds) for (const share of poll(gems, at, crowd).beats.map((row) => row[near])) expect(share).toBeLessThanOrEqual(0.5);
    }
  });
});

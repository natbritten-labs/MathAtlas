import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/codes/random';
import { STRATEGIES, USUAL, exactMatch, generosity, longRun, patienceNeeded, playMatch, tournament, winsBySubset, zeroDeterminant, type Memory, type Strategy } from '@/lib/game-theory/repeated';

const by = (id: string): Strategy => STRATEGIES.find((s) => s.id === id)!;
const moves = (a: string, b: string, n: number) => playMatch(by(a), by(b), n, 0, makeRng(1));

describe('strategies', () => {
  it('play as described', () => {
    expect(moves('tft', 'alld', 5).score).toEqual([4, 9]);
    expect(moves('tft', 'stft', 4).mine).toEqual([1, 0, 1, 0]);
    expect(moves('tf2t', 'stft', 6).mine).toEqual([1, 1, 1, 1, 1, 1]);
    expect(moves('grim', 'joss', 200).mine.lastIndexOf(1)).toBeLessThan(100);
    expect(moves('prober', 'allc', 6).mine).toEqual([0, 1, 1, 0, 0, 0]);
    expect(moves('prober', 'tft', 6).mine).toEqual([0, 1, 1, 1, 1, 1]);
    expect(moves('wsls', 'alld', 4).mine).toEqual([1, 0, 1, 0]);
    // One defection each time after peace is offered: answered once, then twice.
    const slow: Pick<Strategy, 'play'> = { play: (_, __) => 1 };
    const jabs = [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1] as const;
    const g = playMatch(by('gradual'), { play: (m) => jabs[m.length] ?? 1 }, 11, 0, makeRng(1));
    expect(g.mine).toEqual([1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1]);
    expect(playMatch(by('gradual'), slow, 5, 0, makeRng(1)).score).toEqual([15, 15]);
  });
  it('Tit for Tat never outscores its opponent', () => {
    for (const s of STRATEGIES) for (let k = 0; k < 10; k++) {
      const { score } = playMatch(by('tft'), s, 50, 0, makeRng(k));
      expect(score[0]).toBeLessThanOrEqual(score[1]);
    }
  });
  it('generosity is one third at the usual stakes', () => expect(generosity(USUAL)).toBeCloseTo(1 / 3, 12));
});

describe('exact payoffs', () => {
  const m = (id: string) => by(id).memory!;
  it('match simulation within the error bars', () => {
    const rng = makeRng(2);
    for (const [a, b, noise] of [['gtft', 'joss', 0], ['wsls', 'random', 0.05], ['tft', 'tft', 0.03], ['grim', 'gtft', 0.02]] as const) {
      const exact = exactMatch(m(a), m(b), 60, noise);
      const scores = Array.from({ length: 4000 }, () => playMatch(by(a), by(b), 60, noise, rng).score[0] / 60);
      const mean = scores.reduce((s, v) => s + v, 0) / scores.length;
      const sd = Math.sqrt(scores.reduce((s, v) => s + (v - mean) ** 2, 0) / scores.length / scores.length);
      expect(Math.abs(mean - exact[0])).toBeLessThan(4.5 * sd + 1e-9);
    }
  });
  it('the long run is the limit of long matches, cycles and dead ends included', () => {
    for (const a of STRATEGIES) for (const b of STRATEGIES) if (a.memory && b.memory) for (const noise of [0, 0.01]) {
      const long = longRun(a.memory, b.memory, noise);
      expect(long.share.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
      expect(long.pays[0]).toBeCloseTo(exactMatch(a.memory, b.memory, 100_000, noise)[0], 2);
    }
    expect(longRun(m('tft'), m('stft')).pays[0]).toBeCloseTo(2.5, 9);
  });
  it('noise ruins two copies of Tit for Tat and hardly touches Win–Stay, Lose–Shift', () => {
    expect(longRun(m('tft'), m('tft'), 0.001).pays[0]).toBeCloseTo(2.25, 2);
    expect(longRun(m('wsls'), m('wsls'), 0.01).pays[0]).toBeGreaterThan(2.9);
  });
});

describe('zero-determinant strategies', () => {
  it('tie the two payoffs together whatever the other does', () => {
    const rng = makeRng(9);
    for (const [base, slope] of [[1, 3], [1, 2], [3, 2], [3, 1.5], [1, 1]] as const) {
      const z = zeroDeterminant(base, slope, 0.7)!;
      expect(z.after.every((p) => p >= 0 && p <= 1)).toBe(true);
      for (let k = 0; k < 40; k++) {
        const other: Memory = { first: rng(), after: [0.02 + 0.96 * rng(), 0.02 + 0.96 * rng(), 0.02 + 0.96 * rng(), 0.02 + 0.96 * rng()] };
        const { pays } = longRun(z, other);
        expect(pays[0] - base).toBeCloseTo(slope * (pays[1] - base), 5);
      }
    }
  });
  it('gives Press and Dyson’s own example', () => {
    // Their extortion factor 3 at φ = 1/26: (11/13, 1/2, 7/26, 0).
    const limit = zeroDeterminant(1, 3, 1)!;
    const s = (1 - 11 / 13) / (1 - limit.after[0]);
    zeroDeterminant(1, 3, s)!.after.forEach((p, k) => expect(p).toBeCloseTo([11 / 13, 1 / 2, 7 / 26, 0][k], 9));
  });
});

describe('the folk theorem region', () => {
  it('needs patience one half for steady cooperation', () => expect(patienceNeeded(3, 3, USUAL)).toBeCloseTo(0.5, 9));
  it('needs more for a lopsided deal, none for mutual defection, and cannot promise less than the punishment', () => {
    expect(patienceNeeded(2, 3.5, USUAL)!).toBeGreaterThan(0.5);
    expect(patienceNeeded(1, 1, USUAL)).toBeCloseTo(0, 9);
    expect(patienceNeeded(0.8, 4, USUAL)).toBeNull();
    expect(patienceNeeded(4, 4, USUAL)).toBeNull();
  });
  it('is never beaten by a lottery drawn at random, and moves without jumps inside a region', () => {
    const rng = makeRng(8);
    const { T, R, P, S } = USUAL;
    for (let k = 0; k < 400; k++) {
      const raw = [0, 1, 2, 3].map(() => (rng() < 0.3 ? 0 : rng()));
      const sum = raw.reduce((a, b) => a + b, 0) || 1;
      const [cc, cd, dd, dc] = raw.map((v) => v / sum);
      if (cc + cd + dd + dc < 0.5) continue;
      const x = cc * R + cd * S + dd * P + dc * T;
      const y = cc * R + cd * T + dd * P + dc * S;
      if (x <= P + 1e-6 || y <= P + 1e-6) continue;
      const need = Math.max(...[[x, cd], [y, dc]].map(([mean, suckered]) => {
        const gain = Math.max(cc > 0 ? T - R : 0, suckered > 0 ? P - S : 0);
        return gain / (gain + mean - P);
      }));
      expect(patienceNeeded(x, y, USUAL)!).toBeLessThanOrEqual(need + 1e-9);
    }
    // Below the line of taking turns, no mutual cooperation is needed, so only the smaller gain matters.
    for (const x of [1.71, 1.8, 1.93, 2.05]) expect(patienceNeeded(x, 2.1, USUAL)!).toBeCloseTo(1 / Math.min(x, 2.1), 9);
  });
});

describe('tournaments', () => {
  it('counts wins over every group once', () => {
    const { table, standings } = tournament(STRATEGIES.slice(0, 6), { rounds: 100, noise: 0, repeats: 1, rng: makeRng(1) });
    expect(standings).toHaveLength(6);
    const { wins, groups } = winsBySubset(table, 3);
    expect(groups).toBe(20);
    expect(wins.reduce((a, b) => a + b, 0)).toBeCloseTo(20, 9);
    expect(winsBySubset(table, 0).groups).toBe(0);
    // The full field has one group, won by the leader of the table.
    const full = winsBySubset(table, 6);
    expect(full.wins[STRATEGIES.findIndex((s) => s.id === standings[0].id)]).toBeGreaterThan(0);
  });
});

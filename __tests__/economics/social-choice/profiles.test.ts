import { describe, expect, it } from 'vitest';
import {
  agendaVote,
  condorcetWinner,
  majorityCycle,
  makeProfile,
  pairwiseMatrix,
  paretoDominated,
  permutations,
  randomProfile,
  rankingLabel,
  restrictProfile,
  seededRandom,
} from '@/lib/economics/social-choice/profiles';
import { allProfiles } from '@/lib/economics/social-choice/arrow';

const CYCLE = makeProfile(3, [
  [[0, 1, 2], 1],
  [[1, 2, 0], 1],
  [[2, 0, 1], 1],
]);

describe('preference profiles', () => {
  it('lists the 3! rankings in order', () => {
    expect(permutations(3)).toEqual([
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]);
    expect(permutations(5)).toHaveLength(120);
    expect(rankingLabel([2, 0, 1])).toBe('C > A > B');
  });

  it('counts pairwise majorities in the classic three-voter cycle', () => {
    // A beats B (voters 1, 3), B beats C (voters 1, 2), C beats A (voters 2, 3)
    expect(pairwiseMatrix(CYCLE)).toEqual([
      [0, 2, 1],
      [1, 0, 2],
      [2, 1, 0],
    ]);
    expect(condorcetWinner(CYCLE)).toBeNull();
    expect(majorityCycle(pairwiseMatrix(CYCLE))).toEqual([0, 1, 2]);
  });

  it('finds a Condorcet winner when one exists', () => {
    const p = makeProfile(3, [
      [[0, 1, 2], 2],
      [[1, 2, 0], 2],
      [[2, 1, 0], 1],
    ]);
    // B beats A 3–2 and C 4–1
    expect(condorcetWinner(p)).toBe(1);
    expect(majorityCycle(pairwiseMatrix(p))).toBeNull();
  });

  it('drops candidates from every ballot', () => {
    const r = restrictProfile(CYCLE, [0, 2]);
    expect(r.ballots).toEqual([
      [0, 1],
      [1, 0],
      [1, 0],
    ]);
    expect(condorcetWinner(r)).toBe(1); // C, renumbered
  });

  it('has a cycle in exactly 12 of the 216 three-voter profiles (1/18)', () => {
    const cyclic = allProfiles(3).filter((ballots) => condorcetWinner(makeProfile(3, ballots.map((b) => [b, 1] as const))) === null);
    expect(cyclic).toHaveLength(12);
  });

  it('simulates the impartial culture near the 8.8% limit for many voters', () => {
    const rand = seededRandom(42);
    let none = 0;
    const trials = 4000;
    for (let t = 0; t < trials; t++) if (condorcetWinner(randomProfile(3, 201, rand)) === null) none++;
    expect(none / trials).toBeGreaterThan(0.07);
    expect(none / trials).toBeLessThan(0.105);
  });

  it('rarely cycles when preferences come from a spatial model', () => {
    const rand = seededRandom(7);
    let none = 0;
    for (let t = 0; t < 1000; t++) if (condorcetWinner(randomProfile(3, 201, rand, 'spatial')) === null) none++;
    expect(none / 1000).toBeLessThan(0.02);
  });

  it('lets the agenda setter pick any winner in a cycle, even a Pareto-dominated one', () => {
    // everyone prefers C to D, yet D wins with the agenda B, C, A, D
    const p = makeProfile(4, [
      [[0, 1, 2, 3], 1],
      [[1, 2, 3, 0], 1],
      [[2, 3, 0, 1], 1],
    ]);
    const M = pairwiseMatrix(p);
    expect(paretoDominated(p)).toEqual([[2, 3]]);
    // B beats C, A beats B, then D beats A
    expect(agendaVote(M, [1, 2, 0, 3])).toEqual({ survivors: [1, 0, 3], winner: 3 });
    const winners = new Set(permutations(4).map((o) => agendaVote(M, o).winner));
    expect([...winners].sort()).toEqual([0, 1, 2, 3]);
  });
});

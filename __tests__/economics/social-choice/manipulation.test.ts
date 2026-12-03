import { describe, expect, it } from 'vitest';
import { makeProfile, seededRandom } from '@/lib/economics/social-choice/profiles';
import { RANKED_RULES } from '@/lib/economics/social-choice/rules';
import { allProfiles } from '@/lib/economics/social-choice/arrow';
import { groupDeviations, sincereVotes, singleVoterManipulation, strategicRound, tallyVotes } from '@/lib/economics/social-choice/manipulation';
import { gaussianOffsets, type Point } from '@/lib/economics/social-choice/spatial';

describe('manipulation', () => {
  it('finds the classic plurality compromise vote', () => {
    // C>B>A, A>B>C, B>A>C: a three-way tie goes to A; the C voter can vote B and elect B
    const voters = [[2, 1, 0], [0, 1, 2], [1, 0, 2]];
    expect(singleVoterManipulation(RANKED_RULES.plurality, voters)).toEqual({ voter: 0, ballot: [1, 0, 2], winner: 1 });
  });

  it('lets a group bury a rival under Borda', () => {
    // 3 A>B>C, 2 B>A>C: Borda A 8, B 7. B voters bury A: B>C>A gives A 6, B 7
    const p = makeProfile(3, [
      [[0, 1, 2], 3],
      [[1, 0, 2], 2],
    ]);
    const { sincere, outcomes } = groupDeviations(RANKED_RULES.borda, p, 1);
    expect(sincere).toBe(0);
    const bury = outcomes.find((o) => o.ballot.join('') === '120');
    expect(bury).toEqual({ ballot: [1, 2, 0], winner: 1, better: true });
  });

  it('never rewards lying under a dictatorship, but does under every reasonable rule (Gibbard–Satterthwaite)', () => {
    const dictator = (p: { ballots: readonly (readonly number[])[] }) => p.ballots[0][0];
    const profiles = allProfiles(3);
    expect(profiles.some((v) => singleVoterManipulation(dictator, v))).toBe(false);
    for (const rule of Object.values(RANKED_RULES)) expect(profiles.some((v) => singleVoterManipulation(rule, v))).toBe(true);
  });

  it('cannot be manipulated when only two outcomes are possible under majority', () => {
    // a rule that only ever picks A or B by majority between them
    const twoWay = (p: { ballots: readonly (readonly number[])[] }) =>
      p.ballots.filter((r) => r.indexOf(0) < r.indexOf(1)).length * 2 > p.ballots.length ? 0 : 1;
    expect(allProfiles(3).some((v) => singleVoterManipulation(twoWay, v))).toBe(false);
  });

  it('drains a third party under poll-driven strategic voting (Duverger)', () => {
    const voters: Point[] = gaussianOffsets(300);
    const cands: Point[] = [[-0.8, 0], [0.8, 0.1], [0.1, 1.1]];
    let votes = sincereVotes(voters, cands);
    expect(tallyVotes(votes, 3).every((t) => t > 30)).toBe(true);
    const rand = seededRandom(1);
    for (let k = 0; k < 30; k++) votes = strategicRound(voters, cands, votes, 0.3, rand);
    expect(tallyVotes(votes, 3).filter((t) => t > 0)).toHaveLength(2);
  });
});

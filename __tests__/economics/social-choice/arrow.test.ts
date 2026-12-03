import { describe, expect, it } from 'vitest';
import {
  checkArrow,
  copelandWelfare,
  dictatorWelfare,
  pairwiseWelfare,
  pivotalProfile,
  pivotalSequence,
  placesAbove,
  scoringWelfare,
  transitivityFailure,
} from '@/lib/economics/social-choice/arrow';

describe('Arrow’s conditions on every profile of three voters and three candidates', () => {
  it('passes a dictatorship on everything except non-dictatorship', () => {
    const r = checkArrow(dictatorWelfare(1));
    expect(r.profiles).toBe(216);
    expect(r.transitive.ok && r.pareto.ok && r.iia.ok).toBe(true);
    expect(r.nonDictatorship).toEqual({ ok: false, dictator: 1 });
  });

  it('finds the Condorcet cycle when every pair is decided by majority', () => {
    const r = checkArrow(pairwiseWelfare(['majority', 'majority', 'majority']));
    expect(r.iia.ok && r.pareto.ok && r.nonDictatorship.ok).toBe(true);
    expect(r.transitive.ok).toBe(false);
    expect(r.transitive.witness).toBeDefined();
  });

  it('catches the Borda count breaking IIA', () => {
    const r = checkArrow(scoringWelfare(0.5));
    expect(r.transitive.ok && r.pareto.ok && r.nonDictatorship.ok).toBe(true);
    expect(r.iia.ok).toBe(false);
    const [p, q] = r.iia.profiles!;
    const [a, b] = r.iia.pair!;
    // same opinions on the pair in both profiles…
    p.forEach((ballot, i) => expect(ballot.indexOf(a) < ballot.indexOf(b)).toBe(q[i].indexOf(a) < q[i].indexOf(b)));
    // …but a different social verdict
    expect(scoringWelfare(0.5)(p)[a][b]).not.toBe(scoringWelfare(0.5)(q)[a][b]);
  });

  it('shows plurality scoring failing weak Pareto through ties', () => {
    expect(checkArrow(scoringWelfare(0)).pareto.ok).toBe(false);
  });

  it('shows an imposed ranking failing Pareto', () => {
    expect(checkArrow(pairwiseWelfare(['first', 'first', 'first'])).pareto.ok).toBe(false);
  });

  it('shows the Pareto extension (strict only when unanimous) leaving intransitive indifference', () => {
    const r = checkArrow(pairwiseWelfare(['unanimity', 'unanimity', 'unanimity']));
    expect(r.pareto.ok && r.iia.ok && r.nonDictatorship.ok).toBe(true);
    expect(r.transitive.ok).toBe(false);
  });

  it('finds mixed dictators intransitive', () => {
    const r = checkArrow(pairwiseWelfare(['voter1', 'voter1', 'voter2']));
    expect(r.transitive.ok).toBe(false);
    expect(r.nonDictatorship.ok).toBe(true);
  });

  it('treats ties as weak preference when testing transitivity', () => {
    // A ~ B, B ~ C, A ≻ C is intransitive indifference
    expect(transitivityFailure([[0, 0, 1], [0, 0, 0], [-1, 0, 0]])).not.toBeNull();
    expect(transitivityFailure([[0, 1, 1], [-1, 0, 1], [-1, -1, 0]])).toBeNull();
  });
});

describe('the pivotal voter', () => {
  const base = [[0, 1, 2], [2, 0, 1], [0, 2, 1], [2, 1, 0], [0, 1, 2]];

  it('moves B to the top one voter at a time', () => {
    expect(pivotalProfile(base, 1, 2)).toEqual([[1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [0, 2, 1]]);
  });

  it('jumps from bottom to top at the dictator under a dictatorship', () => {
    const places = pivotalSequence(dictatorWelfare(2), base, 1).map((R) => placesAbove(R, 1));
    expect(places).toEqual([2, 2, 2, 0, 0, 0]);
  });

  it('passes through the middle under Borda, which IIA would forbid', () => {
    // every voter ranks C above A; B climbs past A two voters before it passes C
    const cFirst = [[2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1], [2, 0, 1]];
    const places = pivotalSequence(scoringWelfare(0.5), cFirst, 1).map((R) => placesAbove(R, 1));
    expect(places).toEqual([2, 2, 1, 1, 0, 0]);
    expect(pivotalSequence(copelandWelfare(), base, 1)).toHaveLength(6);
  });
});

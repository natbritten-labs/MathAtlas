import { describe, expect, it } from 'vitest';
import { bruteForceSolve, countSolutions, isSatisfied, mulberry32, type Formula } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';
import { answersAt, blindSearch, checkRules, makePuzzle, smartSearch, waysToAnswer, type StormSearch } from '@/lib/complexity/storm';
import { slope, stormShape } from '@/lib/complexity/storm-shape';
import { LARGE, OPENING, SMALL, ruleWords } from '@/components/Complexity/Room/words';

const puzzles = (count: number, seed: number): Formula[] => {
  const random = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => makePuzzle(3 + (i % 8), 1 + 6 * random(), Math.floor(random() * 1e9)));
};

/** A rule checker that shares nothing with the library: a rule is broken when all three of its answers are given and wrong */
const broken = (rule: number[], answers: (boolean | undefined)[]) => rule.every((lit) => answers[Math.abs(lit)] === (lit < 0));

function followsItsRules(search: StormSearch) {
  const { puzzle, steps, path, answer } = search;
  let ended = 0;
  steps.forEach((step, i) => {
    const answers = answersAt(search, i);
    expect(answers.filter((a) => a !== undefined).length).toBe(step.level);
    const faults = puzzle.clauses.filter((rule) => broken(rule, answers));
    if (step.broken >= 0) {
      expect(broken(puzzle.clauses[step.broken], answers)).toBe(true);
      expect(step.kids).toEqual([]);
    }
    if (step.kids.length === 0) ended++;
    // The smart search never goes on below a broken rule
    else if (!search.blind) expect(faults).toEqual([]);
    if (step.kids.length === 2) {
      const [a, b] = step.kids.map((k) => steps[k]);
      expect([a.yes, b.yes, a.question === b.question]).toEqual([true, false, true]);
    }
    if (step.why === 'forced') {
      // Two of the three answers were already wrong, and this one keeps the rule
      const before = answersAt(search, step.parent);
      const rule = puzzle.clauses[step.rule];
      const open = rule.filter((lit) => before[Math.abs(lit)] === undefined);
      expect(open).toEqual([step.yes ? step.question : -step.question]);
      expect(rule.filter((lit) => before[Math.abs(lit)] === lit < 0).length).toBe(2);
    }
    if (step.why === 'free') expect(puzzle.clauses.every((rule) => rule.some((lit) => answersAt(search, step.parent)[Math.abs(lit)] === lit > 0))).toBe(true);
  });
  if (search.outcome !== 'stopped') expect(search.channels).toBe(ended);
  if (path) {
    expect(path.length).toBe(puzzle.n + 1);
    for (const i of path.slice(1)) expect(steps[i].yes).toBe(answer![steps[i].question]);
    expect(puzzle.clauses.some((rule) => broken(rule, answer!))).toBe(false);
  }
}

describe('the two searches', () => {
  it('agree with brute force on 400 small puzzles, with and without answers', () => {
    let without = 0;
    puzzles(400, 11).forEach((puzzle, i) => {
      const answers = countSolutions(puzzle);
      const smart = smartSearch(puzzle, i);
      const blind = blindSearch(puzzle);
      if (!answers) without++;
      for (const search of [smart, blind]) {
        expect(search.outcome).toBe(answers ? 'found' : 'none');
        if (answers) expect(isSatisfied(puzzle, search.answer!)).toBe(true);
      }
      expect(blind.steps.filter((s) => !s.kids.length && s.broken < 0).length).toBe(answers);
    });
    expect(without).toBeGreaterThan(40);
    expect(without).toBeLessThan(360);
  });

  it('answer every question, and give up only at a rule that is really broken', () => {
    puzzles(60, 5).forEach((puzzle, i) => { followsItsRules(smartSearch(puzzle, i)); });
    puzzles(16, 6).forEach((puzzle) => { followsItsRules(blindSearch(puzzle)); });
  });

  it('agree with the other solver on puzzles too large to count', () => {
    for (let seed = 1; seed <= 24; seed++) {
      const puzzle = makePuzzle(30, 4.27, seed);
      expect(smartSearch(puzzle, seed).outcome).toBe(dpll(puzzle).satisfiable ? 'found' : 'none');
    }
  });

  it('the blind search has 2ⁿ channels in a full tree', () => {
    for (const n of [3, 5, 10]) {
      const search = blindSearch(makePuzzle(n, 4, 2));
      expect(search.channels).toBe(2 ** n);
      expect(search.steps.length).toBe(2 ** (n + 1) - 1);
      for (let level = 0; level <= n; level++) expect(search.steps.filter((s) => s.level === level).length).toBe(2 ** level);
      expect(waysToAnswer(n)).toBe(BigInt(2 ** n));
    }
    expect(waysToAnswer(60).toString()).toBe('1152921504606846976');
    expect(() => blindSearch(makePuzzle(11, 4, 2))).toThrow();
  });

  it('the check finds, for every rule, an answer on the path that keeps it', () => {
    for (const puzzle of puzzles(60, 9)) {
      const search = smartSearch(puzzle, 3);
      if (!search.answer) { expect(() => checkRules(search)).toThrow(); continue; }
      const kept = checkRules(search);
      expect(kept.length).toBe(puzzle.clauses.length);
      kept.forEach((question, k) => expect(puzzle.clauses[k]).toContain(search.answer![question] ? question : -question));
    }
  });
});

describe('the shape of the lightning', () => {
  const [HIGH, WIDE] = [2, 5];
  const all = [...puzzles(60, 21).flatMap((p, i) => [smartSearch(p, i), blindSearch(p)]), ...[3, 4, 5, 6].map((s) => smartSearch(makePuzzle(40, 4.27, s), s)),
    smartSearch(makePuzzle(LARGE.questions, LARGE.rules, LARGE.seed), LARGE.first)];

  it('sends yes off to the left of no at every fork, and the path turns as the answer says', () => {
    for (const search of all) {
      const { steps, path, answer } = search;
      const { x } = stormShape(search, HIGH, WIDE, 7);
      const wrong = steps.filter(({ kids }) => kids.length === 2 && !(x[kids[0]] < x[kids[1]])).length;
      expect(wrong).toBe(0);
      path?.slice(1).forEach((i, k) => expect(x[i] < x[path[k]]).toBe(answer![steps[i].question]));
    }
  });

  it('lets only an answer reach the sea, or every channel if the search is blind, and keeps all in the picture', () => {
    for (const search of all) {
      const { steps, path, blind, puzzle: { n } } = search;
      const { x, y, z } = stormShape(search, HIGH, WIDE, 7);
      const answer = path?.[n];
      let [astray, wet] = [0, 0];
      steps.forEach((step, i) => {
        if (!(Math.abs(x[i]) < 0.62 * WIDE && y[i] >= -1e-6 && y[i] <= HIGH && Math.abs(z[i]) < HIGH)) astray++;
        if (y[i] < 0.005 * HIGH !== (blind ? step.level === n : i === answer)) wet++;
      });
      expect([astray, wet]).toEqual([0, 0]);
      if (!blind) path?.forEach((i) => expect(y[i]).toBeCloseTo(HIGH * (1 - (steps[i].level / n) ** slope(n)), 5));
    }
  });
});

describe('what the opening says', () => {
  const said = OPENING.map(([, words]) => words).join(' ');
  it('is true of its two puzzles', () => {
    const small = makePuzzle(SMALL.questions, SMALL.rules, SMALL.seed);
    expect(small.clauses.length).toBe(32);
    expect(countSolutions(small)).toBe(1);
    expect(smartSearch(small, SMALL.first).channels).toBe(12);
    expect(smartSearch(small, SMALL.first).answer).toEqual(bruteForceSolve(small).solution);
    const large = smartSearch(makePuzzle(LARGE.questions, LARGE.rules, LARGE.seed), LARGE.first);
    expect([large.outcome, large.channels, large.puzzle.clauses.length]).toEqual(['found', 1974, 256]);
    for (const words of ['8 yes-or-no questions', 'up to 256', '32 rules', '12 channels', '60 questions and 256 rules', '1,974']) expect(said).toContain(words);
  });
  it('puts a rule into words', () => {
    expect(ruleWords([-1, 5, -7])).toBe('no to 1, or yes to 5, or no to 7');
  });
});

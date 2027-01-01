import { clauseSatisfied, isSatisfied, literalValue, mulberry32, randomKCnf, type Assignment, type Clause, type Formula } from './cnf';
import { traceDpll } from './dpll-trace';

/**
 * A search for an answer to a 3-SAT puzzle, told step by step so that it can be drawn as lightning.
 *
 * Every step answers one question, yes or no, and hangs under the step before it. Where the search
 * guesses, the channel may fork: one side says yes and the other says no. Two searches are drawn.
 * The blind one answers every question in every possible way and looks at the rules only at the end.
 * The smart one is DPLL (`traceDpll`): it gives up as soon as a rule is broken, and when a rule
 * leaves only one choice it takes that without guessing.
 */

interface Step {
  /** The step before, or −1 for the start in the cloud */
  parent: number;
  /** How many questions have been answered here. 0 at the start. */
  level: number;
  /** The question answered by this step, from 1. 0 at the start. */
  question: number;
  yes: boolean;
  /** Guessed, forced by the rule `rule`, or free because every rule is already kept */
  why: 'start' | 'guess' | 'forced' | 'free';
  rule: number;
  /** The rule whose breaking ended the channel here, or −1 */
  broken: number;
  /** At most two steps: yes first, if there are two */
  kids: number[];
}

export interface StormSearch {
  puzzle: Formula;
  /** A step always comes after its parent. For the smart search this is the order in which it went. */
  steps: Step[];
  outcome: 'found' | 'none' | 'stopped';
  answer: Assignment | null;
  /** The steps from the cloud to the sea that give the answer */
  path: number[] | null;
  /** How many channels came to an end: every dead one, and the one that struck */
  channels: number;
  blind: boolean;
}

/** The largest puzzle whose blind search is drawn: 1,024 channels */
export const MOST_BLIND = 10;
/** A smart search is stopped after this many steps of its tree */
const MOST_NODES = 8000;

export function makePuzzle(questions: number, rulesPerQuestion: number, seed: number): Formula {
  return randomKCnf(questions, Math.round(questions * rulesPerQuestion), 3, mulberry32(seed));
}

/** Every way to answer `n` yes-or-no questions */
export const waysToAnswer = (n: number): bigint => BigInt(2) ** BigInt(n);

const start = (): Step => ({ parent: -1, level: 0, question: 0, yes: false, why: 'start', rule: -1, broken: -1, kids: [] });

function wayTo(steps: readonly Step[], last: number): number[] {
  const way: number[] = [];
  for (let i = last; i >= 0; i = steps[i].parent) way.push(i);
  return way.reverse();
}

/** What has been answered on the way to a step: undefined where a question is still open */
export function answersAt(search: Pick<StormSearch, 'steps'>, step: number): (boolean | undefined)[] {
  const answers: (boolean | undefined)[] = [];
  for (const i of wayTo(search.steps, step)) if (i > 0) answers[search.steps[i].question] = search.steps[i].yes;
  return answers;
}

export function blindSearch(puzzle: Formula): StormSearch {
  const { n, clauses } = puzzle;
  if (n > MOST_BLIND) throw new Error(`a blind search of ${n} questions is too large to draw`);
  const steps = [start()];
  const answers: Assignment = new Array(n + 1).fill(false);
  let strike = -1;
  let answer: Assignment | null = null;
  for (let level = 1, first = 0, many = 1; level <= n; level++, first += many, many *= 2) {
    for (let parent = first; parent < first + many; parent++) {
      for (const yes of [true, false]) {
        steps[parent].kids.push(steps.length);
        steps.push({ parent, level, question: level, yes, why: 'guess', rule: -1, broken: -1, kids: [] });
      }
    }
  }
  for (let leaf = steps.length - 2 ** n; leaf < steps.length; leaf++) {
    for (let i = leaf; i > 0; i = steps[i].parent) answers[steps[i].question] = steps[i].yes;
    steps[leaf].broken = clauses.findIndex((c) => !clauseSatisfied(c, answers));
    if (steps[leaf].broken < 0 && strike < 0) { strike = leaf; answer = answers.slice(); }
  }
  return { puzzle, steps, outcome: answer ? 'found' : 'none', answer, path: answer && wayTo(steps, strike), channels: 2 ** n, blind: true };
}

/**
 * The smart search. `seed` decides, for each question, whether yes or no is tried first, so that the
 * search does not always begin on the left. `traceDpll` tries "true" first; asking some questions the
 * other way round makes it try "no" first there, and the answers are turned back afterwards.
 */
export function smartSearch(puzzle: Formula, seed = 1): StormSearch {
  const { n } = puzzle;
  const random = mulberry32(seed);
  const turned = Array.from({ length: n + 1 }, () => random() < 0.5);
  const back = (lit: number) => (turned[Math.abs(lit)] ? -lit : lit);
  const trace = traceDpll({ n, clauses: puzzle.clauses.map((c) => c.map(back)) }, { maxNodes: MOST_NODES });
  const steps = [start()];
  const ends: number[] = [];
  let channels = 0;
  const add = (parent: number, lit: number, why: Step['why'], rule = -1) => {
    steps[parent].kids.push(steps.length);
    steps.push({ parent, level: steps[parent].level + 1, question: Math.abs(lit), yes: lit > 0, why, rule, broken: -1, kids: [] });
    return steps.length - 1;
  };
  for (const node of trace.nodes) {
    let at = node.parent === null ? 0 : ends[node.parent];
    if (node.decision !== null) at = add(at, back(node.decision), 'guess');
    // A chain of forced answers can run on for a little after a rule has broken. The channel ends at the break.
    const answers = node.status === 'conflict' ? answersAt({ steps }, at) : null;
    let fault = -1;
    for (const { lit, reason } of node.propagated) {
      if (answers) fault = puzzle.clauses.findIndex((rule) => rule.every((l) => answers[Math.abs(l)] === l < 0));
      if (fault >= 0) break;
      at = add(at, back(lit), 'forced', reason);
      if (answers) answers[Math.abs(lit)] = back(lit) > 0;
    }
    ends[node.id] = at;
    if (node.status === 'conflict') { steps[at].broken = fault >= 0 ? fault : node.conflict!; channels++; }
    if (node.status === 'sat') channels++;
  }
  for (const step of steps) if (step.kids.length === 2 && !steps[step.kids[0]].yes) step.kids.reverse();
  let answer: Assignment | null = null;
  let path: number[] | null = null;
  if (trace.solution) {
    answer = trace.solution.map((value, q) => (q > 0 && turned[q] ? !value : value));
    let at = ends[trace.solutionNode!];
    const known = answersAt({ steps }, at);
    for (let q = 1; q <= n; q++) if (known[q] === undefined) at = add(at, answer[q] ? q : -q, 'free');
    path = wayTo(steps, at);
  }
  return { puzzle, steps, outcome: answer ? 'found' : trace.aborted ? 'stopped' : 'none', answer, path, channels, blind: false };
}

/** For every rule, the first question on the way down whose answer keeps it. Throws if a rule is broken. */
export function checkRules(search: StormSearch): number[] {
  const { puzzle, answer, path, steps } = search;
  if (!answer || !path || !isSatisfied(puzzle, answer)) throw new Error('there is no answer to check');
  const turn = new Map(path.map((i) => [steps[i].question, steps[i].level]));
  const level = (lit: number) => turn.get(Math.abs(lit))!;
  return puzzle.clauses.map((rule: Clause) => Math.abs(rule.filter((lit) => literalValue(lit, answer)).sort((a, b) => level(a) - level(b))[0]));
}

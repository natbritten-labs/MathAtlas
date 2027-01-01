import type { Clause } from '@/lib/complexity/cnf';
import { answersAt, waysToAnswer, type StormSearch } from '@/lib/complexity/storm';

/** When each part of the opening begins, in seconds */
export const TIMES = { puzzle: 5.5, blind: 12.3, smart: 18.6, large: 23.8, strike: 32.5, open: 37.5, claim: 42, over: 48 };

/** The two puzzles of the opening */
export const SMALL = { questions: 8, rules: 4, seed: 1720, first: 1 };
export const LARGE = { questions: 60, rules: 4.27, seed: 2235, first: 2235 };

export const INVITE = 'Tap a channel to hear why it died. Search again for a new puzzle, or change its size below.';

/** For a picture that does not move, which opens on a finished search */
export const STILL = 'This lightning is a computer’s search for the answer to a puzzle. Each fork is a guess, and only the bright path keeps every rule. Tap a channel to hear why it died.';

const many = (n: number | bigint) => n.toLocaleString('en');

export const OPENING: [number, string][] = [
  [0.6, 'Some puzzles grow far harder as they grow larger. This module asks how much work they really need.'],
  [TIMES.puzzle, 'Here is one with 8 yes-or-no questions. Each fork of this lightning is a guess at one of them: left for yes, right for no.'],
  [TIMES.blind, 'A blind search tries every guess to the end. Each new question doubles the number of channels: 2, 4, 8, and so on up to 256.'],
  [TIMES.smart, 'The puzzle has 32 rules. A smarter search ends a channel as soon as one is broken. Now 12 channels are enough.'],
  [TIMES.large, 'Now 60 questions and 256 rules. The search feels its way down, breaks a rule, goes back and tries again.'],
  [TIMES.strike, 'Channel number 1,974 reached the sea with every rule kept. It is an answer, and checking it takes only a moment.'],
  [TIMES.open, 'Is there a quick way to find an answer to every puzzle like this? Nobody knows. That is the question of P versus NP.'],
  [TIMES.claim, 'The exponential time hypothesis guesses that the work must grow exponentially. Computer-checked proofs of October 2026, not yet refereed, say that it is false.'],
  [TIMES.over, INVITE],
];

const yesNo = (yes: boolean) => (yes ? 'yes' : 'no');
export const ruleWords = (rule: Clause) => rule.map((lit) => `${yesNo(lit > 0)} to ${Math.abs(lit)}`).join(', or ');

export const size = (n: number) => `${many(waysToAnswer(n))} possible answers`;

const goodEnds = (steps: StormSearch['steps']) => steps.filter((s) => !s.kids.length && s.broken < 0).length;

export function outcome({ outcome: how, channels, blind, steps }: StormSearch): string {
  if (blind) {
    const good = goodEnds(steps);
    return `All ${many(channels)} channels drawn. ${good === 0 ? 'None keeps' : good === 1 ? 'One keeps' : `${many(good)} keep`} every rule.`;
  }
  if (how === 'found') return `Answer found on channel ${many(channels)}`;
  if (how === 'none') return `No answer. All ${many(channels)} channels died.`;
  return `Stopped after ${many(channels)} channels, still without an answer`;
}

export const SEARCHING = 'Searching…';

/** What the room says when a search is over */
export function verdict(search: StormSearch): string {
  const { outcome: how, channels, blind, steps, puzzle: { n, clauses } } = search;
  if (how === 'stopped') return `This search was stopped after ${many(channels)} channels. Whether the puzzle has an answer is still unknown.`;
  if (how === 'none') {
    return blind
      ? `No channel keeps all ${many(clauses.length)} rules, so nothing strikes. This puzzle has no answer.`
      : `Nothing strikes. This puzzle has no answer, and it took the whole search, ${many(channels)} channels, to be sure of it.`;
  }
  if (blind) return `Every one of the ${many(channels)} channels went down to the sea before any rule was looked at. ${goodEnds(steps) === 1 ? 'Only the bright one keeps them all' : 'The bright one is the first from the left that keeps them all'}.`;
  return channels === 1
    ? `The very first channel kept all ${many(clauses.length)} rules. Some puzzles are easy.`
    : `${many(channels)} channels were enough, out of ${many(waysToAnswer(n))} possible answers. The bright path keeps all ${many(clauses.length)} rules.`;
}

export const TOO_LARGE = (from: number, to: number) => `A blind search of ${from} questions would need ${many(waysToAnswer(from))} channels. The picture shows one of ${to} questions, with ${many(waysToAnswer(to))}.`;
export const ABOUT_SMART = 'The smarter search ends a channel when a rule breaks. When a rule leaves only one choice, it takes that without guessing.';

export function aboutRules(perQuestion: number): string {
  if (perQuestion < 3.5) return 'With few rules, almost any puzzle has many answers, and the search soon finds one.';
  if (perQuestion > 5.2) return 'With many rules, there is almost never an answer, and the channels die early.';
  return 'Near 4.27 rules for each question, large random puzzles turn from almost always solvable to almost never. The hardest ones are found near here.';
}

/** About the step that was touched: which question it is, and why the channel went on or died */
export function aboutStep(search: StormSearch, step: number): string {
  const { steps, puzzle: { clauses } } = search;
  const s = steps[step];
  if (s.broken >= 0) {
    const rule = clauses[s.broken];
    const answers = answersAt(search, step);
    const given = rule.map((lit) => `${yesNo(!!answers[Math.abs(lit)])} to ${Math.abs(lit)}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
    return `This channel died here. One rule asks for ${ruleWords(rule)}. The channel had said ${given}.`;
  }
  const on = search.path?.includes(step);
  if (!s.kids.length && !on) return 'The search was stopped here.';
  const said = `Question ${s.question}: this channel says ${yesNo(s.yes)}.`;
  if (s.why === 'forced') return `${said} It had no choice. One rule asks for ${ruleWords(clauses[s.rule])}, and the other two were already lost.`;
  if (s.why === 'free') return `${said} Either answer would do, for every rule was already kept.`;
  const other = steps[s.parent].kids.length === 2;
  return `${said} It is a guess. ${other ? 'The other guess was tried as well, and the channel forks here.' : 'The other guess was never needed.'}`;
}

export const CHECKING = 'The light runs down the path. At each answer it ticks off the rules that this answer keeps.';
export const ticking = (k: number, all: number) => `Rule ${many(k)} of ${many(all)} kept`;
export const keptBy = (rule: Clause, question: number) => `${ruleWords(rule)}. Question ${question} keeps it.`;
export const checked = (rules: number) => `All ${many(rules)} rules are kept. Checking looked at each rule once. Finding the answer took the whole search.`;
export const NOTHING = 'There is nothing to check, because no channel reached the sea with every rule kept.';

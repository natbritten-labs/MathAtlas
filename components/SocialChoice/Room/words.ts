import type { Count, DishRule } from '@/lib/social-choice/enamel';

/** When each part of the opening begins, in seconds */
export const TIMES = { gather: 5.5, vote: 11, every: 16.5, irv: 23, home: 29, pairs: 35.5, arrow: 41.5, over: 49 };

export const INVITE = 'Drag a gem, and all is counted again. Tap the dish to gather a crowd there.';

export const NAMES = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'];
export const CSS = ['#e0405e', '#5b8cf0', '#3fbf8a', '#f0b04a', '#b07be6'];

export const OPENING: [number, string][] = [
  [0.8, 'Five gems stand for five candidates. Where they sit shows their opinions on two questions.'],
  [TIMES.gather, 'The gold grains are voters, a crowd gathered round one point of view. Each prefers the nearest gem.'],
  [TIMES.vote, 'They vote, and the spot takes the colour of the gem with the most votes. Every other spot is a crowd of its own.'],
  [TIMES.irv, 'The same crowds, now with a run-off. The gem in last place drops out, its voters move to their next choice, and so on until one wins.'],
  [TIMES.home, 'The ruby’s field has grown from a sliver, yet the ruby sits outside it. It loses even a crowd gathered exactly round it.'],
  [TIMES.pairs, 'Another way: compare the gems two at a time. With crowds as even as these, the gem nearest the middle of the crowd always wins.'],
  [TIMES.arrow, 'Kenneth Arrow, 1951: with three or more candidates, no way of merging voters’ rankings into one meets a few reasonable demands all at once.'],
  [TIMES.over, INVITE],
];

export const RULES: [DishRule, string][] = [['plurality', 'Most votes'], ['irv', 'Run-off'], ['borda', 'Points'], ['condorcet', 'Pairs']];

/** What each way of counting does */
export const ABOUT: Record<DishRule, string> = {
  plurality: 'Most votes: each voter names one gem, the nearest, and the gem named most often wins.',
  irv: 'Run-off: the gem in last place drops out and its voters move to their next choice, until one gem is left.',
  borda: 'Points: a voter gives 4 points to the nearest gem, 3 to the next, and so on down to 0. Jean-Charles de Borda proposed it in 1770.',
  condorcet: 'Pairs: the winner is the gem that beats every other one to one. The Marquis de Condorcet wrote about this in 1785.',
};

const The = (i: number) => `The ${NAMES[i]}`;
const percent = (x: number) => `${Math.round(100 * x)}%`;

/** One sentence about the count of a crowd. `home` is the gem it stands round, or −1. */
export function tell(rule: DishRule, { winner, rows, margin }: Count, home: number): string {
  if (margin < 0.002) return 'This crowd is split so evenly that a few voters would decide it. The spot lies on a gold wire, or very near one.';
  if (home >= 0 && home !== winner) return `This crowd stands exactly round the ${NAMES[home]}, and still the ${NAMES[winner]} wins.`;
  if (rule === 'plurality') {
    const share = rows[0][winner];
    return `${The(winner)} wins with ${percent(share)} of the first choices.${share < 0.495 ? ' Most of these voters like another gem better.' : ''}`;
  }
  if (rule === 'irv') {
    const out = [...rows.keys()].slice(1).map((r) => rows[r].findIndex((v, i) => v < 0 && rows[r - 1][i] >= 0));
    if (!out.length) return `${The(winner)} is the first choice of more than half, so it wins at once.`;
    return `Out in turn: ${out.map((i) => NAMES[i]).join(', ')}. ${The(winner)} wins.`;
  }
  if (rule === 'borda') return `${The(winner)} wins with ${rows[0][winner].toFixed(2)} points a voter, out of 4.`;
  return `${The(winner)} beats each of the others, one to one. It is the gem nearest the middle of the crowd.`;
}

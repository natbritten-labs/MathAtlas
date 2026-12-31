import type { Clock, Verdict } from '@/lib/auctions-and-market-design/flower-hall';

/** Seconds into the opening at which things happen */
export const CUE = { start: 2.6, sold: 7.4, lamps: 11.6, plan: 17.8, beds: 24.4, rails: 30.6, same: 36, over: 42 } as const;

export const HINT = 'Tap to bid on the next flower. Drag to change how many bidders there are.';

export const OPENING: [number, string][] = [
  [0.5, 'A Dutch flower auction, before dawn. The price starts high and falls, and the first bidder to stop the clock buys the flower.'],
  [CUE.sold, 'Somebody has stopped it at 65. The tulip is theirs, and 65 is what they pay.'],
  [CUE.lamps + 0.6, 'Four people were bidding. The lights on the dial show what the flower was worth to each. They could not see each other’s.'],
  [CUE.plan + 0.6, 'Stop at your full value and you gain nothing. Here, if the others do the same, the best place to stop is three quarters of your value.'],
  [CUE.beds, 'Now sell a thousand tulips this way, on the left. On the right, a thousand by a rising price, until one bidder is left.'],
  [CUE.rails, 'Each flower stands as high as its price, so no two sales look alike. The two threads of light mark the average of each bed.'],
  [CUE.same, 'The averages come out almost level. In theory they are equal, if values are private, independent and drawn alike, and nobody minds risk.'],
  [CUE.over, HINT],
];

const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const PARTS = ['', '', 'half', 'two thirds', 'three quarters', 'four fifths', 'five sixths', 'six sevenths', 'seven eighths', 'eight ninths', 'nine tenths', 'ten elevenths', 'eleven twelfths'];
/** Prices and values as the dial shows them */
export const figure = (x: number) => Math.round(x * 100);
const list = (all: number[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);

export function invitation(clock: Clock, mine: number, n: number): string {
  const rivals = n === 2 ? 'One other bidder wants it' : `${NUMBERS[n - 1][0].toUpperCase()}${NUMBERS[n - 1].slice(1)} others want it`;
  return clock === 'falling'
    ? `This tulip is worth ${figure(mine)} to you. ${rivals} too. Tap to stop the clock.`
    : `This tulip is worth ${figure(mine)} to you. ${rivals} too. The price rises until one bidder is left. Tap to drop out.`;
}

/** What the visitor's sale came to, and whether they should have waited */
export function outcome(clock: Clock, mine: number, v: Verdict, n: number): string {
  // Reckoned from the rounded figures, so that they add up as they are read
  const [value, paid, limit, rival] = [mine, v.price, v.limit, v.rival].map(figure);
  const gain = value - paid;
  const came = gain > 0 ? `a gain of ${gain}` : gain < 0 ? `a loss of ${-gain}, because it was worth only ${value} to you` : 'just what it was worth to you, so you gain nothing';
  if (clock === 'rising') {
    if (v.won) return `Yours for ${paid}, where the last of the others dropped out: ${came}. The safe plan is to stay in until the price reaches your value.`;
    return rival < value
      ? `You dropped out too soon. The last of the others would have left at ${limit}, and the flower was worth ${value} to you.`
      : `Sold for ${paid} to somebody who valued it at ${rival}. It was worth ${value} to you, so you were right to let it go.`;
  }
  const rule = `With ${NUMBERS[n]} bidders, a good place to stop was ${figure(v.sensible)}, ${PARTS[n]} of your value.`;
  if (v.won) return `Yours for ${paid}, ${came}. ${gain > 0 && paid > limit ? `The next bidder would have stopped at ${limit}. ` : ''}${rule}`;
  return limit < value
    ? `Sold at ${paid}. A moment sooner it would have been yours, with a gain of ${value - limit}. ${rule}`
    : `Sold at ${paid} to somebody who valued it at ${rival}. That was too much for a flower worth ${value} to you.`;
}

export function company(n: number, average: number): string {
  return `${NUMBERS[n][0].toUpperCase()}${NUMBERS[n].slice(1)} bidders now. On the falling clock, if the others stop at ${PARTS[n]} of their value, that is best for you too. Both averages settle near ${figure(average)}.`;
}

export function history(clock: Clock, values: number[], price: number): string {
  const all = [...values].sort((a, b) => b - a).map(figure);
  const worth = all.length > 5 ? `The highest of its ${NUMBERS[all.length]} values were ${list(all.slice(0, 3))}` : `It was worth ${list(all)} to its bidders`;
  return clock === 'falling'
    ? `Sold for ${figure(price)} on the falling clock. ${worth}. The highest stopped first.`
    : `Sold for ${figure(price)} on the rising clock. ${worth}. The clock stopped where the second highest dropped out.`;
}

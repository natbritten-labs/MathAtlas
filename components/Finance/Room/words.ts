import type { Story, Tally } from '@/lib/finance/loom';

/** When each part of the opening begins, in seconds */
export const TIMES = { fan: 5.5, heap: 12.5, root: 18.5, option: 24.5, count: 31, model: 38.2, over: 44.5 };

export const INVITE = 'Drag the silver rod to change the fixed price. Tap a thread to read its story.';

export const OPENING: [number, string][] = [
  [0.8, 'One silk thread is the price of a share, up to today. This share is made up.'],
  [TIMES.fan, 'Tomorrow the price may go up or down, and so may every day after. Each thread is one possible year, wandering at random.'],
  [TIMES.heap, 'Where many threads pass, the silk is dense. Their ends pile up in a lopsided bell, which has a longer tail on the high side.'],
  [TIMES.root, 'The brass markers hold about two threads in three. Four times as far ahead, they stand only about twice as wide apart.'],
  [TIMES.option, 'An option can give the right to buy at a fixed price: the silver rod. It pays only on threads that end beyond the rod, and the further beyond, the more.'],
  [TIMES.count, 'Average those payments and take off a year’s interest: that is the option’s fair price in this model. Its threads grow on average at the interest rate.'],
  [TIMES.model, 'This is a model and no forecast. Real prices sometimes jump, and extreme days come far more often than they do here.'],
  [TIMES.over, INVITE],
];

/** Said in turn when the rod has been moved */
export const FACTS = [
  'The higher the fixed price, the fewer threads get past the rod, and the less the option is worth.',
  'Fischer Black and Myron Scholes published the formula for this price in 1973. Robert Merton gave a more general treatment the same year.',
  'In 1900 Louis Bachelier’s thesis treated prices as a random walk, of the kind now called Brownian motion.',
  'The bell curve behind these threads makes huge moves almost impossible. Real markets have them, so the model’s price is only a guide.',
  'New threads keep replacing old ones, and each is added to the count. The average closes in on the formula.',
];

export const RESTLESS = 'This restlessness is called volatility. More of it opens the fan, and the option gains: it shares in the big rises, and after a big fall it still pays nothing, never less.';

const amount = (x: number) => x.toFixed(x < 100 ? 1 : 0);

export function describeStory({ highest, week, lowest, end }: Story, strike: number): string {
  const top = week === 0 ? 'It never rose above today’s 100' : `It was highest in week ${week}, at ${highest.toFixed(0)}`;
  const pays = end > strike ? `The option would pay ${amount(end - strike)}.` : 'The option would pay nothing.';
  return `${top}. Its lowest was ${lowest.toFixed(0)}, and it ended at ${end.toFixed(0)}. ${pays}`;
}

export const describeTally = (t: Tally, strike: number): [string, string] => [
  `Fixed price ${strike.toFixed(0)}. ${t.above.toLocaleString('en')} of ${t.threads.toLocaleString('en')} threads pay`,
  `Fair price: ${t.price.toFixed(2)} by counting, ${t.formula.toFixed(2)} by formula`,
];

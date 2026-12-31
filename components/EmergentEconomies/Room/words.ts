export const HINT = 'Tap a pile to see whose it is. Drag to turn the table.';
/** Seconds into the opening at which things happen */
export const CUE = { first: 3, second: 5.7, back: 7.3, tower: 20.9, share: 25.6, hand: 38.5 } as const;
export const OPENING_WORDS: [number, string][] = [
  [0.4, 'Two people have ten gold coins each, and they trade. A tossed coin picks the winner, who gets a fifth of what the poorer one has.'],
  [CUE.back + 0.3, 'Three hundred people now trade in random pairs. They all start with ten coins, and every toss is fair.'],
  [14, 'Nobody cheats and nobody is cleverer. Even so, a few piles grow, and before long most people have less than one coin.'],
  [CUE.tower, 'After two million trades, one person has 2,807 of the 3,000 coins.'],
  [CUE.share, 'Now, after every 300 trades, 2% of everybody’s wealth is collected and shared out equally. The great pile melts away.'],
  [32, 'People still rise and fall, but the spread stays about the same. It is only a model: nobody here earns or makes anything.'],
  [CUE.hand, HINT],
];

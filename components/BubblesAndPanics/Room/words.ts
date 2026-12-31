export const HINT = 'Tap a globe to break it. Drag sideways to change how many loans each bank makes.';
/** Seconds into the opening at which things happen */
export const CUE = { others: 6, back: 7, first: 16.5, away: 18, mend: 23, links: 24.5, second: 30, hand: 43 } as const;
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'This globe is a bank. The oil inside is its capital, the cushion that takes its losses. If the oil runs out, the glass breaks.'],
  [8, 'Banks lend to one another. Each thread is a loan. Here are 120 banks, with about one loan each.'],
  [15.5, 'One bank fails and repays nothing, so the banks that lent to it lose oil. Five more break, and there it stops.'],
  [24, 'The same banks again, with equally thick cushions, but now with about three loans each.'],
  [29.5, 'The same bank fails. This time the losses keep finding new lenders, and 114 of the other 119 banks break.'],
  [CUE.hand, HINT],
];

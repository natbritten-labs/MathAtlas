export const HINT = 'Tap a piece in the case to choose it. Tap a set word to see where the model looked. Drag right for a wilder story, left for a more careful one.';
/** Seconds into the opening */
export const ACTS = { rise: 6.2, look: 13, choose: 20.6, write: 23.5, print: 30, hand: 37 };
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'Here is the start of a story, set in metal type. A small language model is about to choose the piece that goes in the gap.'],
  [ACTS.rise, 'It gives each of its 1,024 pieces a chance of coming next. These are the likeliest, and a taller piece has a better chance.'],
  [ACTS.look, 'To work that out, it looks back at the words before the gap. Each thread is one glance, and more attention makes it brighter.'],
  [ACTS.choose, 'One piece is drawn by chance and joins the line. Then the model weighs all its pieces again.'],
  [28, 'It is small, 1.4 million numbers trained on about ninety old children’s books. The page is its own, and it does not always make sense.'],
  [ACTS.hand, HINT],
];

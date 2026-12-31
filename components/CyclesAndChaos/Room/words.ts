export const HINT = 'Tap a valve to open or shut it, or drag it to set it. Drag anywhere else to look around.';
/** Seconds into the opening at which firms halve their investment */
export const CUT = 27;
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'This is an economy made of water. The streams falling into the tank are what people earn: their income.'],
  [7, 'It drains away as they use it. Some goes in tax, some is saved, and some is spent on goods from abroad.'],
  [13.5, 'The rest is spent at home and pumped back up, along with investment, government spending and exports.'],
  [20, 'In 1949 Bill Phillips built a real machine of this kind, out of plastic tanks and coloured water.'],
  [CUT, 'Now firms halve their investment, and cut it further while income is falling. Income drops too far, comes back, and settles lower.'],
  [40, HINT],
];

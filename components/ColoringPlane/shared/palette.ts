/** Colors of the module's drawings. The seven paints follow Okabe and Ito's color-blind-safe set, adjusted for a dark background, and each also has a number and a shape. */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  faint: 'rgba(148, 163, 184, 0.28)',
  slate: '#94a3b8',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.65)',
  good: '#34d399',
  bad: '#fb7185',
  picked: '#f8fafc',
  claim: '#c4b5fd',
};
export const PAINTS = ['#56b4e9', '#e69f00', '#f0e442', '#00b383', '#e8590c', '#e08bb9', '#5b7cf0'] as const;
const PAINT_NAMES = ['sky', 'amber', 'yellow', 'green', 'red', 'pink', 'blue'] as const;
/** "1 (sky)" */
export const paintName = (c: number): string => `${c + 1} (${PAINT_NAMES[c]})`;

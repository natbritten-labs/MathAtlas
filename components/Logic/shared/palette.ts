/**
 * The module's color code, the same in every lesson. True and false are a pair that stays apart for color-blind readers,
 * and each also carries a letter or a shape. "Good" and "bad" are for proofs that check and clashes that end a branch.
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(148, 163, 184, 0.12)',
  faint: 'rgba(148, 163, 184, 0.28)',
  slate: '#94a3b8',
  text: 'rgba(226, 232, 240, 0.94)',
  dim: 'rgba(226, 232, 240, 0.68)',
  yes: '#4cc9f0',
  no: '#f4a261',
  good: '#34d399',
  bad: '#fb7185',
  picked: '#fde047',
  blue: '#60a5fa',
  violet: '#c4b5fd',
  pink: '#f0abfc',
};
export const truthInk = (x: boolean | null | undefined): string => (x === true ? INK.yes : x === false ? INK.no : INK.slate);
/** One color per letter or person, for marks that also carry a name. */
export const HUES = ['#60a5fa', '#f4a261', '#34d399', '#f0abfc', '#fde047', '#4cc9f0', '#c4b5fd', '#fb7185', '#a3e635', '#94a3b8'] as const;

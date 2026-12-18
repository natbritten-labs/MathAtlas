import { INK as ALGORITHMS_INK } from '@/components/Algorithms/shared/palette';

/**
 * The Data Structures colour code, the same in every lesson:
 *  - stored items, nodes and slots at rest:          cyan (the module accent)
 *  - being compared or examined now:                 yellow
 *  - being moved, written, rotated or rewired:       orange
 *  - found, finished, in its final place:            emerald
 *  - special (a root, a pivot, the minimum):         violet
 *  - a pointer or the path walked:                   pink
 *  - wrong, a collision, a false positive:           rose
 *  - the theory's prediction:                        slate, dashed
 *  - real data:                                      amber
 * Charts and diagrams draw on the site's dark demo background, as in Algorithms.
 */
export const INK = {
  ...ALGORITHMS_INK,
  item: '#22d3ee',
  itemDim: 'rgba(34, 211, 238, 0.35)',
  pointer: '#f472b6',
  empty: '#1c1c3a',
  red: '#f43f5e',
};

export { seriesColour } from '@/components/Algorithms/shared/palette';

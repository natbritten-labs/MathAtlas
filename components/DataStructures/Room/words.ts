/** When each part of the opening begins, in seconds */
export const TIMES = { order: 9.6, turn: 20, grow: 30.4, find: 40, over: 48 };

/** Numbers in the full tree. A phone gets fewer. */
export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 560;
export const MOST = { large: 4000, small: 2000 };
/** How many arrive in order before the bough is long enough to make the point */
export const LONG = 48;

export const INVITE = 'Tap a blossom to search for its number. Drag to look round the tree.';

export const said = (n: number) => n.toLocaleString('en');

const opening = (most: number, steps: number): [number, string][] => [
  [0.8, 'This tree keeps numbers in order. A new number starts at the trunk. At each fork it goes left if it is smaller than the number there, and right if it is larger.'],
  [TIMES.order, `Now the numbers arrive in rising order. Each one is the largest so far, so it always goes right. The tree becomes one long bough, and a search for ${LONG} must walk along all of it.`],
  [TIMES.turn, 'The same numbers again. This time, when one side of a fork is two levels deeper than the other, the tree turns a branch over. One fork moves in, its neighbour moves out, and the order from left to right stays the same.'],
  [TIMES.grow, `This is an AVL tree, published in 1962 by Georgy Adelson-Velsky and Evgenii Landis. It goes on turning branches as it grows to ${said(most)} numbers, with a blossom for each.`],
  [TIMES.find, `One blossom among ${said(most)}, found in ${steps} steps. With a million numbers, a tree balanced like this never needs more than 28.`],
  [TIMES.over, INVITE],
];
/** 4,000 numbers make 12 levels and 2,000 make 11, and the opening looks for a number on the last level */
export const OPENINGS = { large: opening(MOST.large, 12), small: opening(MOST.small, 11) };

/** When each part of the opening begins, in seconds */
export const TIMES = { flock: 6.5, matrix: 13, lines: 21.5, again: 29.5, turn: 37.5, over: 45 };

export const INVITE = 'Pull the flock to make a matrix of your own. Tap to apply it again.';
/** An upward swipe scrolls the page, so a finger has to set off sideways */
export const INVITE_FINGER = 'Pull the flock with a finger, setting off sideways. Tap to apply the matrix again.';

export const OPENING: [number, string][] = [
  [0.8, 'One starling. The arrow from a fixed point in the air to the bird is a vector.'],
  [TIMES.flock, 'Every bird in the flock has its own arrow, from the same point in the middle.'],
  [TIMES.matrix, 'A matrix is one rule that moves them all at once. The ball becomes a stretched ball, and birds in a straight line stay in line.'],
  [TIMES.lines, 'Most birds end up in a new direction from the middle. The golden ones stay on their own line. Their arrows are called eigenvectors.'],
  [TIMES.again, 'Each golden line is stretched by its own number, its eigenvalue. Repeat the matrix, and the flock streams out along the line with the largest.'],
  [TIMES.turn, 'A rotation stretches nothing, but it too keeps one line in place: the axis it turns about.'],
  [TIMES.over, INVITE],
];

export type Named = 'stretch' | 'shear' | 'rotate' | 'flatten';

/** Said while a named matrix acts for the first time, and while it acts once more */
export const CHOSEN: Record<Named, [string, string]> = {
  stretch: [
    'Three lines keep their direction, each with its own number. They need not be at right angles to each other.',
    'The same matrix once more. The line with the largest number pulls further ahead.',
  ],
  shear: [
    'A shear slides the flock in level layers. The golden layer stays where it is, and no line outside it keeps its direction.',
    'Each layer slides by the same amount again. The volume has not changed at all.',
  ],
  rotate: [
    'Every bird turns about the golden axis. Distances stay the same, and so does the volume.',
    'The same turn once more, about the same axis.',
  ],
  flatten: [
    'One golden line is shrinking to a point, and it takes the flock down into a flat sheet.',
    'It was flat already, and it stays flat. The volume is still zero.',
  ],
};

/** Said once a flattening is complete */
export const FLATTENED = 'The flock is now a flat sheet. Its volume is zero, so the determinant is zero, and no other matrix can undo it.';
export const HOLDING = 'You hold one bird. The whole flock follows it by one rule.';

/** Said when the flock has settled after a pull */
export const PULLED = {
  first: 'You moved one bird, and one rule moved all the others. Straight lines of birds are still straight.',
  three: 'Three golden lines go into themselves. Their numbers say how much each one is stretched.',
  one: 'Only one line goes into itself now. In three dimensions every matrix has at least one.',
  flat: 'The flock is flat. Its volume is zero, so the determinant is zero, and no other matrix can undo it.',
  mirrored: 'You pulled a bird through the middle and out on the far side. The flock is now mirrored, and the determinant is negative.',
  flipped: 'A minus sign means that a golden line has been turned end to end. It is still the same line.',
  slant: 'The longest way across the flock need not be a golden line. A bird out there may have come from another direction.',
  true: 'Every bird stands where the matrix puts it, give or take a small flutter. The birds are drawn larger than life.',
};
export const AGAIN = 'Your matrix once more. A golden line stays golden, and is stretched by its own number again.';
export const HOME = 'There is no room to go further, so the flock goes back to the ball first.';
export const ROUNDING = 'First the flock goes back to the ball.';
export const AFRESH = 'Now the matrix acts on the ball.';
export const KEYS = 'Arrow keys pull the bright bird, and the whole flock follows. Enter applies the matrix again.';

import type { Hidden } from '@/lib/billiards/light-table';

/** When each part of the opening begins, in seconds */
export const TIMES = { fast: 6.5, hole: 13, gap: 20.5, foci: 27.5, stadium: 34.5, even: 41, over: 47.5 };

export const INVITE = 'Drag back from the ball and let go to shoot. Or tap the cloth to send the ball there.';

export const OPENING: [number, string][] = [
  [0.8, 'A billiard table in the shape of an ellipse. The ball leaves a thread of light wherever it rolls.'],
  [TIMES.fast, 'It leaves the cushion at the angle it came in at. An ideal ball never slows down, so let hundreds of strokes go by.'],
  [TIMES.hole, 'An empty ellipse appears in the middle. Nothing is drawn there: every stroke of this path just touches it.'],
  [TIMES.gap, 'Now a shot between the two brass pins, called the foci. The hidden curve is a hyperbola, and its two branches hold the path in.'],
  [TIMES.foci, 'From one focus, every shot goes to the other, and all of them arrive together. Later strokes draw ever closer to the long axis.'],
  [TIMES.stadium, 'Two half circles joined by straight sides make a stadium. Two balls leave almost alike, and soon have nothing in common.'],
  [TIMES.even, 'Almost every shot on this table spreads evenly over all of it. Leonid Bunimovich’s proof came out in 1979.'],
  [TIMES.over, INVITE],
];

/** What a shot's hidden curve is, in a few words, for the foot of the picture */
export const NAMES: Record<Hidden, string> = {
  ellipse: 'Hidden curve: a smaller ellipse',
  hyperbola: 'Hidden curve: a hyperbola',
  focal: 'Through a focus: no curve, only the two foci',
  'long axis': 'Along the long axis, for ever',
  'short axis': 'Along the short axis, for ever',
  circle: 'Hidden curve: a smaller circle',
  diameter: 'Through the middle, for ever',
  none: 'No hidden curve',
};

/** What is said after each shot, in turn, for each kind of hidden curve */
export const ABOUT: Record<Hidden, string[]> = {
  ellipse: [
    'This shot passes outside the foci, so every stroke touches one smaller ellipse. It has the same two foci as the table.',
    'Ellipses, circles among them, are the only smooth oval tables known to be this orderly all over. That there are no others is Birkhoff’s conjecture. Parts are proved, and the whole is open.',
    'The ball here is an ideal one: a point, with no friction and no spin. A real ball would soon slow down and stop.',
    'The light is brightest where strokes crowd together. That is why the edge of the hidden curve shines.',
  ],
  hyperbola: [
    'This shot passes between the foci, and so will every later stroke. Each one, made longer if need be, touches the same hyperbola.',
    'Measure how far the line of a stroke passes from each focus, and multiply. The answer is the same for every stroke, and it fixes the hidden curve.',
  ],
  focal: ['Aimed through one focus, the ball bounces to the other, every time. With each bounce the path draws closer to the long axis.'],
  'long axis': ['Straight along the long axis, the ball meets each end squarely and comes straight back.'],
  'short axis': ['Straight along the short axis, the ball meets the side squarely and comes straight back.'],
  circle: ['In a circle, every bounce carries the ball round by the same angle. All its strokes touch one smaller circle.'],
  diameter: ['Through the middle of a circle, the ball meets the cushion squarely and comes straight back.'],
  none: [
    'No hidden curve this time. Almost every shot in the stadium spreads evenly over the whole table.',
    'A few shots never spread. One that runs straight up and down between the straight sides does so for ever.',
    'A tiny change of aim grows from bounce to bounce, until the two paths have nothing in common. Try nearly the same shot twice.',
  ],
};

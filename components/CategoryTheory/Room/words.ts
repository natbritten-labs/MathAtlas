/** When each part of the opening begins, in seconds */
export const TIMES = { first: 7.6, second: 12.2, empty: 17, beams: 23.6, change: 31.6, name: 39.2, rest: 46.5 };

export const INVITE = 'Drag to walk round the ribbon. Tap it to see where two beams meet, or choose other drawings.';
/** For a picture that does not move */
export const STILL = 'One metal ribbon, lit from two sides. One of its shadows is a swan and the other is a hare.';
export const OPENING: [number, string][] = [
  [0.5, 'Category theory studies things through the maps between them. A shadow is such a map: it takes each point of a thing to a point on a wall.'],
  [TIMES.first, 'Light this ribbon from one side, and its shadow is a swan.'],
  [TIMES.second, 'Light the same ribbon from the other side, and its shadow is a hare.'],
  [TIMES.empty, 'Such a ribbon can be made for any two drawings in one line. Two points of light trace them, and always stay level with each other.'],
  [TIMES.beams, 'A beam goes straight out from each. At every moment the two beams meet in exactly one point, so only one path in space fits both tracings.'],
  [TIMES.change, 'Change the drawings, and the ribbon changes with them: a horse and a fish, then a key and a maple leaf.'],
  [TIMES.name, 'Any two maps to the walls that agree in height come from one map into space, and only one. This is called a universal property.'],
  [TIMES.rest, INVITE],
];
export const REPLIES = [INVITE];
export const LABEL = 'A dim hall where two tall plaster walls meet in a corner. A ribbon of polished red metal hangs in front of them, tangled when you look at it from here. '
  + 'A warm lamp throws its shadow on the left wall, and the shadow is a line drawing of a swan. A cool lamp throws its shadow on the right wall, and there it is a hare. '
  + 'Left and right arrow keys walk round the ribbon, and up and down raise the eye. Enter moves along the ribbon and shows the two beams that meet there. '
  + 'Buttons choose the drawing for each wall, switch the lamps, and let you draw a line of your own with a pointer. A slider moves the two points of light along the drawings.';

export const aName = (name: string) => `a ${name.toLowerCase()}`;
export const pairWords = (left: string, right: string) => `One ribbon, two shadows: ${left} on the left wall and ${right} on the right.`;
export const MEET = 'These two points are at the same height. Their beams go straight out from the walls and meet in one point, and the ribbon passes through it.';
export const FROM_LAMP = (name: string) => `You are looking the way the lamp shines. From here the ribbon itself looks like ${name}.`;
export const LAMP_OFF = 'With this lamp off there is no shadow on that wall. The ribbon has not changed.';
export const LAMP_ON = 'The lamp is on again, and so is its shadow.';
export const DRAW = 'Draw a shape on either wall with one line. It closes by itself when you let go.';
export const SMALL = 'Make the drawing a little larger, and keep it on one wall.';
export const YOURS = 'Your line has been fitted to the same top and bottom as the other one. This is the ribbon that casts both.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'The two shadows are worked out from the ribbon itself. Each lamp is treated as so far away that its light comes straight on to its wall, so a shadow keeps its true size.'],
  ['A point is a pair', 'Say how far along the left wall, how far along the right wall and how high. That is one point of space, and every point of space is named in this way. So a point on the left wall and a point on the right wall at the same height fix exactly one point between them.'],
  ['The words for it', 'Pairs made freely, one thing from each of two collections, form a product. Here the pairs have to agree about a third thing, their height. Pairs that must agree like this form a pullback. Both are described by the maps into them: whenever two maps fit, exactly one map into the product or pullback gives them both. That is a universal property.'],
  ['Keeping level', 'Both drawings are scaled to the same top and bottom, and each is cut there into two sides. To stay level while the other climbs or falls, a pen sometimes has to go back over its own line. For lines with finitely many ups and downs there is always a way to do it. It is known as the mountain climbers’ problem.'],
  ['What is not fixed', 'The ribbon is the only one for these two tracings. The two finished shadows alone would not settle it, because the same drawings can be traced together in other ways.'],
  ['The metal', 'The path has no thickness. The ribbon does, so its shadows are drawn with a thick line. It is twisted along its way so that this line stays as even as possible in both shadows at once.'],
  ['Small changes', 'Ups and downs of less than about a hundredth of the height are levelled before the pens set out. When the drawings change, the old ribbon drains away and the new one pours in from the top. The shadows are true shadows all the time.'],
];

import { GERVER_AREA, HAMMERSLEY_AREA } from '@/lib/frontier-geometry/sofa';

/** When each part of the opening begins, in seconds */
export const TIMES = { half: 6.4, telephone: 12.6, hold: 18.8, wheel: 21, carved: 27.6, back: 29.4, gerver: 31.2, proof: 36.8, module: 42.4, over: 47.6 };

const INVITE = 'Drag to push the sofa round the corner. Tap a wall, a lamp, a door or the sofa to hear about it.';
export const FINISHED = 'The largest sofa known to get round this corner, half-way through its turn. Drag to push it, or tap things to hear about them.';

export const OPENING: [number, string][] = [
  [0.6, 'A corridor turns a corner. In 1966 Leo Moser asked: what is the largest sofa you can slide round it, without lifting or tipping?'],
  [TIMES.half, 'The square is as wide as the corridor. Call its area 1. A half-disc turns about the inner corner, and is larger: 1.57.'],
  [TIMES.telephone, 'In 1968 John Hammersley found a much larger one: 2.2074. Its front is hollowed out to make room for the corner.'],
  [TIMES.hold, 'To see why it has this shape, hold the sofa still and let the corridor turn round it.'],
  [TIMES.wheel + 2.4, 'The walls cut away all the cloth that would not fit. What is left is the sofa.'],
  [TIMES.gerver, 'In 1992 Joseph Gerver found one only half a per cent larger, 2.2195. Its outline is made of 18 pieces.'],
  [TIMES.proof, 'In 2024 Jineon Baek posted a proof that none is larger. It is still under review, and experts broadly accept it.'],
  [TIMES.module, 'This module is about questions of shape like this one, settled or changed only in the last few years.'],
  [TIMES.over, INVITE],
];

export interface Kind { name: string; short: string; area: number; about: string }
/** The sofas to choose from. The last is the visitor's own. */
export const KINDS: Kind[] = [
  { name: 'A square', short: 'Square', area: 1, about: 'The square slides into the corner and out again without turning. Its side is the width of the corridor, so its area is 1.' },
  { name: 'A half-disc', short: 'Half-disc', area: Math.PI / 2, about: 'The half-disc turns about the inner corner. Its radius is the width of the corridor, so its area is π/2, about 1.57.' },
  { name: 'Hammersley’s sofa, 1968', short: 'Hammersley', area: HAMMERSLEY_AREA, about: 'A half-disc cut in two and moved apart, with a block between and a smaller half-disc cut from the front. Its area is 2/π + π/2.' },
  { name: 'Gerver’s sofa, 1992', short: 'Gerver', area: GERVER_AREA, about: 'Gerver looked for a sofa that no small change of the path improves. The gold studs round its edge mark where its 18 pieces meet.' },
  { name: 'Your own sofa', short: 'Your own', area: 0, about: 'Drag the five rings to change the path of the inner corner. The corridor cuts the largest sofa for that path.' },
];
export const OWN = KINDS.length - 1;

const share = (area: number) => {
  const less = 100 * (1 - area / GERVER_AREA);
  return less < 0.005 ? 'The largest there is, if Baek’s proof holds' : `${less < 10 ? less.toFixed(less < 1 ? 2 : 1) : Math.round(less)}% below Gerver’s record of 2.2195`;
};
export const figures = (kind: number, area: number): [string, string] => (area > 0
  ? [`${KINDS[kind].name}: ${kind === 0 ? 'area 1' : `area ${area.toFixed(4)}`}`, share(area)]
  : [`${KINDS[kind].name}: nothing is left`, 'No sofa can follow this path']);
export const searching = (tries: number) => `${tries.toLocaleString('en')} small changes tried`;

export const SEARCH = 'The computer bends the path a little, at random, and keeps each change that gives a larger sofa.';
export const SEARCHED = 'It comes close to Gerver’s sofa and never passes it. Drag a ring to spoil the path and try again.';
export const HELD = 'Now the sofa stays still and the corridor turns. Drag to turn it.';
export const LET_GO = 'The corridor stays still again, and the sofa moves.';

export const SAID = {
  lamp: ['Out. Tap it again to light it.', 'And lit again. The sofa passes under the lamps, so they take no room from it.'],
  outer: 'The outer wall. Touching it is allowed, and a good sofa touches it for most of the turn. Crossing it is not.',
  inner: 'The inner corner does most of the cutting. The hollow in the front of the sofa is there to let it through.',
  carpet: 'The corridor is one unit wide, before and after the corner. Every area here is counted in squares of that width.',
  rooms: 'The rooms are dark, and everyone is asleep. Please do not scrape the walls.',
  fern: 'A fern, in an alcove. It is out of the way: the sofa keeps to the corridor itself.',
  luggage: 'Somebody is moving too. Luggage can be tipped and lifted. In this problem the sofa only slides and turns on the floor.',
};
export const DOOR_LINES: Record<string, string> = {
  1966: 'Room 1966. In that year Leo Moser asked for the largest shape that gets round the corner.',
  1968: 'Room 1968. John Hammersley found his sofa of area 2.2074, and proved that none can have more than 2√2, about 2.83.',
  1992: 'Room 1992. Joseph Gerver found his sofa of area 2.2195. He thought it was the best, but could not prove it.',
  2024: 'Room 2024. In November Jineon Baek posted his proof that Gerver’s sofa is the largest. It does not rely on a computer search.',
};

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'The small gold lights show where the sofa touches a wall at this moment.',
  'In 2018 Yoav Kallus and Dan Romik used a computer to show that no sofa has an area above 2.37.',
  'Between Hammersley’s sofa of 1968 and Gerver’s of 1992 the area grew by about half a per cent.',
  'Every path of the inner corner gives one largest sofa. So the question is which path to take.',
  'The outline is exact. The cushions, the buttons and the hotel are made up.',
];

/** When each part of the opening begins, in seconds */
export const TIMES = { field: 6.5, whirl: 14, edge: 22, inside: 29.5, storm: 37, over: 44.5 };

const INVITE = 'Draw a loop on the field and let go to close it. Or tap to set down a whirl.';
/** An upward swipe scrolls the page, so a finger has to set off sideways */
export const INVITE_FINGER = 'Draw a loop with a finger, setting off sideways. Or tap to set down a whirl.';

export const OPENING: [number, string][] = [
  [0.8, 'Wind over a field of barley. At this spot it has a direction and a strength, and the stalk shows both.'],
  [TIMES.field, 'So does every other spot. A direction and a strength at every place make a vector field.'],
  [TIMES.whirl, 'Now the wind has whirls in it. A small wheel set down here turns. How strongly the wind turns it is called the curl.'],
  [TIMES.edge, 'Walk once round a loop, adding up how much the wind helps or hinders you along the way.'],
  [TIMES.inside, 'Then add up the curl over all the ground inside. The two totals are equal. This is Green’s theorem.'],
  [TIMES.storm, 'Cold air falling from a storm spreads out along the ground. What blows out across the loop equals all the spreading inside.'],
  [TIMES.over, INVITE],
];

export type Kind = 'turning' | 'spreading';

export const NAMES: Record<Kind, { edge: string; inside: string }> = {
  turning: { edge: 'Wind along the edge', inside: 'Curl inside' },
  spreading: { edge: 'Wind out across the edge', inside: 'Spreading inside' },
};

/** Said after a loop is closed, in turn */
export const LOOPS: Record<Kind, string[]> = {
  turning: [
    'One total looks only at the edge, the other only at the ground inside. They agree for every loop you can draw.',
    'Anticlockwise turning counts as plus and glows rose. Clockwise turning counts as minus and glows blue.',
    'This wind is made up. It comes from a few formulas, not from a weather model, and it blows only along the ground.',
    'The stalks, the seeds and both totals follow the same formulas. The gusts are for show: they change how far a stalk leans, never which way.',
    'The theorem is named after George Green, whose essay of 1828 has related results. This form is usually said to appear first with Cauchy, in 1846.',
  ],
  spreading: [
    'What blows out across the edge must have spread out somewhere inside. The two totals agree for every loop you can draw.',
    'Places where air spreads out count as plus and glow rose. Places where it flows together count as minus and glow blue.',
    'This wind is made up. It comes from a few formulas, not from a weather model, and it blows only along the ground.',
  ],
};
export const CROSSED = 'This loop crosses itself. Ground it goes round twice counts twice, and ground it goes round the other way counts as minus.';
export const NOTHING = 'Both totals are close to nothing here. The wind that helps you on one side of the loop hinders you on the other.';
export const SMALL = 'That loop is too small to measure. Draw a wider one.';

/** Said after a tap, in turn: first for a whirl or outflow that counts as plus, then for one that counts as minus */
export const TAPS: Record<Kind, string[]> = {
  turning: [
    'A whirl that turns anticlockwise. Tap again for one that turns the other way.',
    'This whirl turns clockwise, so it takes away from the total of any loop drawn round it.',
    'Far from the middle of a whirl the air still goes round it, yet a small wheel there would hardly turn. Nearly all the curl is in the middle.',
    'Whirls that turn opposite ways can cancel. Draw one loop round both.',
  ],
  spreading: [
    'Air comes down here and spreads out along the ground. How strongly it spreads at each place is called the divergence.',
    'Here air flows together, so this place counts as minus.',
  ],
};
export const SWITCHED: Record<Kind, string> = {
  turning: 'Now the totals count turning: the wind along the edge, and the curl inside.',
  spreading: 'Now the totals count spreading: the wind out across the edge, and the divergence inside. A tap sets down falling air.',
};
export const KEYS = 'Arrow keys move the loop, plus and minus change its size, and Enter sets down a whirl in the middle of it.';

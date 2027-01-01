/** When each part of the opening begins, in seconds */
export const TIMES = { still: 5.6, notes: 11.2, same: 15.8, reversed: 22, pair: 27.4, all: 32.8, name: 39, rest: 44.8 };

const INVITE = 'Tap the plate to strike it, or sweep the sand with a finger. Then turn or reflect the note.';
export const OPENING: [number, string][] = [
  [0.4, 'Sprinkle sand on a brass plate and make the plate ring. Wherever it shakes, the grains jump.'],
  [TIMES.still, 'They come to rest along the lines where it stays still. Ernst Chladni published figures like these in 1787.'],
  [TIMES.notes, 'Every note of the plate has its own figure. Higher notes make finer ones.'],
  [TIMES.same, 'Turn the plate a quarter. The glass shows the vibration, copper for up and blue for down. It comes back the same.'],
  [TIMES.reversed, 'This one comes back reversed. Up has become down, and the sand still shows the same figure.'],
  [TIMES.pair, 'Here two vibrations share one pitch. Any mixture of them rings at that pitch too, each with its own figure.'],
  [TIMES.all, 'A square has eight symmetries. They allow four single kinds of note and one double kind, and no others.'],
  [TIMES.name, 'The five kinds are the irreducible representations of the square’s symmetry group. Every motion of the plate splits into them.'],
  [TIMES.rest, INVITE],
];
export const REPLIES = [INVITE];
export const STILL = 'Sand on a ringing brass plate. The symmetries of the square allow only five kinds of note. This one is of the kind that always comes back the same.';
export const LABEL = 'A square brass plate on a turned stem, on a table of dark green leather in evening light from a tall window. Pale sand lies on it in a fine figure of rings and curled petals, along the lines where the ringing plate stays still. '
  + 'In the dark around it stand more plates with other figures, in five groups, one for each kind of note. Arrow keys look round. Enter strikes the plate. '
  + 'A slider chooses the note. Buttons turn the plate a quarter, reflect the vibration, show all the plates and open notes about the picture. For a double note, a second slider mixes its two vibrations.';

/** What the symmetries do to each kind, in the order of the table */
const DOES = [
  'Comes back the same from every turn and reflection (the trivial kind)',
  'The same when turned, reversed by every mirror (the sign kind)',
  'Reversed by a quarter turn and by a diagonal mirror (written χ₂)',
  'Reversed by a quarter turn and by a middle mirror (written χ₃)',
  'Two vibrations at one pitch, which turns and mirrors mix (the standard kind)',
];
/** For the groups, before the names that mathematicians use */
export const SHORT = ['Always the same', 'Mirrors reverse it', 'Turns and diagonals reverse it', 'Turns and middles reverse it', 'Pairs that mix'];
/** Shorter, for the bars and for a phone. What a diagonal or a middle mirror reverses, a quarter turn reverses too. */
export const BRIEF = ['Always the same', 'Mirrors reverse it', 'Diagonals reverse it', 'Middles reverse it', 'Pairs that mix'];

export const noteSay = (i: number, all: number, kind: number, ratio: number): [string, string] => [
  `Note ${i + 1} of ${all}${kind === 4 ? ', a double note' : ''}`,
  `${DOES[kind]}${i ? `. ${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)} times the lowest pitch` : ''}`,
];

const MOVES = { turn: 'A quarter turn', middle: 'A mirror across the middle', diagonal: 'A mirror across the diagonal' };
export type Move = keyof typeof MOVES;
const num = (v: number) => (Math.abs(v) < 0.005 ? '0' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`);
/** What a symmetry did: how much of the vibration came back, and how much of its partner came with it */
export function moveSay(move: Move, same: number, other: number | null): string {
  if (Math.abs(same) > 0.995) return same > 0 ? `${MOVES[move]}: the vibration comes back just the same.` : `${MOVES[move]}: the vibration comes back exactly reversed. Up is down, and the still lines stay where they were.`;
  return `${MOVES[move]}: a mixture, ${num(same)} of this vibration and ${num(other ?? 0)} of its partner.`;
}

const COUNTS = ['', '', 'two', 'three', 'four', 'all five'];
/** Kinds with less than half a per cent are not counted, as in the bars */
export function strikeSay(shares: number[]): string {
  if (shares[0] > 1 - 1e-9) return 'Struck in the very middle. Only the kind that always comes back the same moves there, so nothing else rings.';
  const live = shares.filter((s) => s >= 0.005).length;
  if (live === 1) return 'Close to the middle, nearly all of the blow goes to the kind that always comes back the same.';
  const rest = live < 5 ? `, and the other${live === 4 ? ' hardly answers' : 's hardly answer'} here` : '';
  return `One blow starts many notes at once. It splits into ${COUNTS[live]} kinds${rest}.`;
}
export const ALL_SAY = 'One group for each kind of note. Tap a plate to hand its note to the front one.';
export const FAMILY_SAY = 'Every mixture of the two vibrations rings at the same pitch, and each has a figure of its own.';
export const SWEEP_SAY = 'Let go, and the plate sings again. The sand finds its figure.';
export const pickSay = (i: number, kind: number) => `Note ${i + 1} is now on the front plate. ${WHICH[kind]}`;
const WHICH = ['It always comes back the same.', 'Every mirror reverses it.', 'A quarter turn and a diagonal mirror reverse it.', 'A quarter turn and a middle mirror reverse it.', 'It is one of a pair that turns and mirrors mix.'];
export const BACK_SAY = INVITE;

export const ABOUT: [string, string][] = [
  ['The plate', 'A thin square brass plate with free edges, worked out by the method that Walther Ritz published in 1909: of all sums of simple shapes, find those that keep their form while they ring. It is solved afresh on your device, with a Poisson’s ratio of 0.34. The first notes agree with published tables. The stem and the weight of the sand are left out. In a real plate, the stem would disturb the trivial kind, which moves in the middle.'],
  ['The five kinds', 'A square has four turns and four reflections, counting the one that does nothing. Each note is compared with itself after all eight. The eight answers always match one row of the character table in the lessons: trivial, sign, χ₂, χ₃ or standard. Here χ₂ is the kind that keeps its sign across the middles and reverses across the diagonals, and χ₃ the other way round. The kinds follow from the symmetry alone, before anything is worked out about brass.'],
  ['Single and double', 'A single kind takes one number for each symmetry, 1 or −1. The double kind needs a table of two by two numbers. Count 1 for each single kind and 2 × 2 for the double one: 1 + 1 + 1 + 1 + 4 = 8, the number of symmetries.'],
  ['Pairs, and near misses', 'The two notes of a pair have exactly the same pitch, because a quarter turn carries one to the other. Two notes of different kinds may also lie very close by chance. They are no pair, and no turn or reflection mixes them.'],
  ['A blow', 'A note starts in proportion to how far it moves where you strike. The bars share out the energy among the five kinds. High notes start less, as with a soft mallet. Only the notes offered here are counted, and the plate swinging as a whole is left out. The ringing is slowed down enormously.'],
  ['The glass', 'It shows the shape of the vibration, far too high. A real plate usually moves by less than the width of a grain of sand.'],
  ['The sand', 'The grains obey a simplified rule. Where the plate shakes hard enough they are thrown up, fall under gravity, land a little way off, and drift towards stiller places. A few heavy grains stay where they fell. Heaps slide when they get too steep. Their flight is slowed, and the finest dust, which gathers elsewhere, is missing. On the plates behind, the grains are larger and fewer. Each group there has its lowest notes at the back, and in the double kind neighbours are a pair.'],
  ['History', 'Ernst Chladni drew a violin bow along the edge of a plate and published the figures in 1787. Ritz worked out the free square plate in 1909. The room, the table and the light are invented.'],
];

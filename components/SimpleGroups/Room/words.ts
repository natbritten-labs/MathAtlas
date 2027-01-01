import { ROTATIONS, type RotationKind } from '@/lib/simple-groups/icosahedral';
import { cycles, swaps, type Part } from '@/lib/simple-groups/jewel';

/** When each part of the opening begins, in seconds */
export const TIMES = { topic: 0.8, cubes: 6.8, half: 13, more: 18.6, sixty: 25, split: 32.2, none: 39.6, known: 44.6, hint: 51.5 };
export const INVITE = 'Drag the jewel to turn it, or tap a cube to see it alone.';
export const OPENING: [number, string][] = [
  [TIMES.topic, 'A group is a collection of moves, such as turns. A simple group is one that cannot be split into smaller groups.'],
  [TIMES.cubes, 'Here is one, held by a jewel. Five cubes of different stones share the corners of a gold dodecahedron.'],
  [TIMES.half, 'Give it half a turn, and it fits its own place again. Two pairs of cubes have changed places.'],
  [TIMES.more, 'A third of a turn moves three cubes round. A fifth of a turn moves all five.'],
  [TIMES.sixty, 'There are 60 such turns, counting the one that does nothing. Each shuffles the cubes in its own way. This group is called A₅.'],
  [TIMES.split, 'Could it be split? A part would need whole families of like turns, with the one that does nothing, and a size that divides 60.'],
  [TIMES.none, 'Only 1 and 60 divide it, so A₅ is simple. It is the smallest simple group that is not just a cycle with a prime number of steps.'],
  [TIMES.known, 'Every finite simple group is known: 18 families, and 26 that belong to none. More than 100 mathematicians worked on the proof.'],
  [TIMES.hint, INVITE],
];
export const REPLIES = [INVITE];
export const STILL = 'Sixty turns bring this jewel back to its own place. They form a group called A₅, which cannot be split into smaller groups.';
export const LABEL = 'A jewel hanging in an old cabinet: five interlocking cubes of gold, red garnet, blue lapis, green malachite and pale mother-of-pearl, inside an open gold dodecahedron. Behind it hang copies of it in its other positions. Use the arrow keys to turn it, and it settles in the nearest of its sixty positions. Press Enter to see the cubes one at a time. With all sixty in view, Enter goes through them. Press Escape to come back.';

export const STONES = ['gold', 'garnet', 'lapis', 'malachite', 'pearl'];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (all: string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);

/** What a turn did to the cubes, given which cube was at each place before */
export function shuffleWords(turn: number, before: readonly number[]): string {
  const { cubePerm } = ROTATIONS[turn];
  const round = cycles(cubePerm).map((c) => c.map((place) => STONES[before[place]]));
  const still = cubePerm.flatMap((to, i) => (to === i ? [STONES[before[i]]] : []));
  if (!round.length) return 'Every cube is where it was.';
  if (round.length === 2) return `${capital(list(round[0]))} change places, and so do ${list(round[1])}. ${capital(still[0])} stays.`;
  const [c] = round;
  const chain = c.map((name, i) => (i ? `${name} to where ${c[(i + 1) % c.length]} was` : `${capital(name)} goes to where ${c[1]} was`));
  return still.length ? `${list(chain)}. ${capital(list(still))} stay.` : `All five move. ${capital(c[0])} takes the place of ${c[1]}, ${c[1]} of ${c[2]}, ${c[2]} of ${c[3]}, ${c[3]} of ${c[4]}, and ${c[4]} of ${c[0]}.`;
}

const KIND: Record<RotationKind, string> = {
  identity: 'No turn', edge: 'Half a turn about an edge', vertex: 'A third of a turn about a corner',
  face72: 'A fifth of a turn about a face', face144: 'Two fifths of a turn about a face',
};
/** The two lines beside the beads */
export function record(turn: number): [string, string] {
  const r = ROTATIONS[turn], n = swaps(r.cubePerm);
  return [KIND[r.kind], n ? `Worth ${n} swaps, an even number` : 'No cube has moved'];
}

/** The names of the families, in the order of ROTATION_CLASSES */
export const FAMILIES = ['no turn', 'half-turns', 'thirds', 'fifths', 'two fifths'];

export const sumWords = (sizes: number[], total: number) => (sizes.length ? (sizes.length === 1 ? `${total}` : `${sizes.join(' + ')} = ${total}`) : 'Choose some families');
export function verdict({ size, left, families }: Part): string {
  if (!size) return 'Switch families of turns on and off';
  if (!families.includes(0)) return 'Every group needs the turn that does nothing';
  if (size === 1) return 'The one that does nothing, alone. This splits nothing off.';
  if (size === 60) return 'All sixty. This is the whole group again.';
  return `60 ÷ ${size} leaves ${left} over. Not a group.`;
}
export const SPLIT = 'Try to split the group. Switch on whole families of turns, and find a total that divides 60.';
export const ALL = 'All sixty positions, in five families of like turns. Tap one to see what it does to the cubes.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The jewel', 'A dodecahedron has 12 faces and 20 corners. Eight of the corners can be chosen to make a cube, in exactly five ways, and every corner belongs to two of the cubes. The five cubes here pass through each other, and each is given its own stone.'],
  ['Sixty turns', 'There are 15 half-turns about the middles of edges, 20 thirds of a turn about corners, 12 fifths and 12 two fifths of a turn about faces, and the turn that does nothing. That makes 60. No two shuffle the cubes in the same way, and each is worth an even number of swaps. So they match the 60 even shuffles of five things. Mirror images are not counted, because no turn makes one.'],
  ['The beads', 'The upper row shows which cube was at each of five places before the turn, and the lower row shows which is there after it. Let go of the jewel anywhere, and it goes to the nearest of its sixty positions. That is never more than about 45 degrees away.'],
  ['Why it cannot be split', 'A part that can be split off is called a normal subgroup. It must contain the turn that does nothing, and with any turn it must contain all the turns that are the same but seen from another side. So it is made of whole families. By Lagrange’s theorem, the size of any group inside another divides the size of the whole. Dividing 60 is not enough by itself to make a group, but here nothing except 1 and 60 even gets that far.'],
  ['Simple groups', 'Every finite group can be taken apart into simple groups, and the list of pieces is always the same, much as a number has one list of prime factors. Cycles with a prime number of steps are simple too. After those, A₅ is the smallest.'],
  ['All of them', 'The 18 families are the cycles of prime length, the alternating groups, which start with A₅, and 16 families of Lie type. The other 26 are called sporadic. The proof was announced complete in 1983, and its last known gap was closed in 2004. It fills roughly 10,000 pages.'],
  ['The picture', 'The turns, the cubes and the sums are calculated exactly. The stones, the gold and the cabinet are imagined. The cage is drawn a little larger than the cubes so that it can hold their corners.'],
];

import type { Fill, Push } from '@/lib/random-matrix/wires';

const whole = (x: number) => x.toLocaleString('en');

/** When each part of the opening begins, in seconds */
export const TIMES = { table: 5.2, places: 11, two: 16.4, see: 22, slide: 27.4, far: 33.6, round: 39.4, why: 44.6, over: 51.5 };

export const INVITE = 'Tap a wire to send its birds up, or drag a bird towards the next one. Change the table below.';

/** For a picture that does not move, which opens on the finished evening */
export const STILL = 'Each swallow on the upper wire stands at an eigenvalue, a special number worked out from a table of random numbers. The lower wire is pure chance. Tap either one.';

export const opening = (birds: number): [number, string][] => [
  [0.6, 'Swallows settle on the wires at dusk. In this picture, each bird stands for a number.'],
  [TIMES.table, 'Fill a square table with random numbers. From it, mathematics can work out a short list of special numbers, its eigenvalues.'],
  [TIMES.places, 'Each eigenvalue is a place along the wire. One swallow lands on each.'],
  [TIMES.two, 'A bigger table sends more birds to the upper wire. On the lower wire, just as many places are picked by pure chance.'],
  [TIMES.see, 'Chance leaves crowds and long gaps. The eigenvalues keep their distance, though nobody told them to.'],
  [TIMES.slide, 'Now the numbers in the table change a little at a time. Two birds that come close always turn back. They never pass.'],
  [TIMES.far, `A table with ${whole(birds)} rows needs ${whole(birds)} birds. Each keeps to its own place, on the lowest wire still free there.`],
  [TIMES.round, 'Together they fill a half circle, thickest in the middle. Nobody drew it. Large tables of random numbers like this one all give the same shape.'],
  [TIMES.why, 'The energies of heavy atomic nuclei keep their distance in the same way. So do the zeros of Riemann’s zeta function, as far as anyone has computed, and nobody knows why.'],
  [TIMES.over, INVITE],
];

export const FILLS: [Fill, string][] = [['gaussian', 'Bell curve'], ['rademacher', 'Coin flips'], ['uniform', 'Flat']];
const FILLED: Record<Fill, string> = { gaussian: 'numbers from a bell curve', rademacher: 'coin flips, each 1 or −1', uniform: 'numbers spread evenly between two limits' };

export const filled = (fill: Fill, birds: number) => `Both tables now hold ${FILLED[fill]}. The ${whole(birds)} birds in front of the sun have new places, and the half circle is the same.`;

export function pushed(push: Push): string {
  if (push === 0) return 'Now only the diagonal of the table is filled, so its numbers have nothing to do with each other. The push is gone, and both wires are pure chance.';
  if (push === 1) return 'An ordinary table of random numbers. The smaller the gap, the rarer it is, in proportion. Heavy nuclei are spaced like this.';
  if (push === 2) return 'Each entry is now a complex number, made of two. The push is stronger. The zeros of Riemann’s zeta function seem to be spaced like this.';
  return 'Each entry is now a quaternion, made of four numbers. This is the strongest push of the three classical kinds, and the birds stand almost evenly.';
}

export function sized(n: number): string {
  if (n <= 8) return `${n} rows give ${n} birds. In so small a table, a bird now and then stands a little past the edge of the half circle.`;
  return `${n} rows give ${n} birds, drawn smaller when there are more. A longer wire would be needed to draw them at one size, but the pattern of the gaps is the same.`;
}

export const SLID = 'Every number in the table slides towards another random number. The birds above never pass. Those below walk past each other, or hop over.';
export const NEW_ABOVE = 'A new table of random numbers, and a new place for each bird above. They still keep their distance.';
export const NEW_BELOW = 'New places below, picked by pure chance from the same half circle. Some birds have to squeeze together.';
export const NEW_BOTH = 'A new table above, and new places of pure chance below. Look for the closest pair on each wire.';
export const ABOVE_CHANCE = 'New numbers on the diagonal, and nothing else in the table. These places are pure chance too.';
export const CROWD = (birds: number, chance: boolean) => (chance
  ? `These ${whole(birds)} places are pure chance, drawn from the half circle itself. The shape is there, but its edge is ragged.`
  : `The same ${whole(birds)} birds come back to the same places, because their table has not changed. The edge of the sun is drawn where the half circle law says.`);
export const HELD = 'While you hold this bird, the others move to where they are most likely to stand, given where you pull it. That comes from the formula for the odds, not from a table.';
export const HELD_LOOSE = 'These places are pure chance. This bird can go anywhere, and the others take no notice.';
export const LET_GO = 'Let go, and every bird returns to the place its table gives.';
export const edited = (row: number, column: number) => (row === column
  ? `You changed one number on the diagonal, in row ${row + 1}. Every bird moves a little.`
  : `You changed the number in row ${row + 1}, column ${column + 1}, and its mirror image. Every bird moves a little.`);

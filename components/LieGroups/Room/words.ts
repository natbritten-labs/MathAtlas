/** When each part of the opening begins, in seconds */
export const TIMES = { first: 5.2, second: 12.4, pass: 17.6, passed: 23, many: 24.2, turn: 29, over: 46.5 };

export const INVITE = 'Drag to turn the globe by hand. Tap a ribbon to follow it alone.';

export const OPENING: [number, string][] = [
  [0.7, 'A globe and a silk ribbon. One end of the ribbon is fixed to the globe, and the other end to a post.'],
  [TIMES.first, 'Turn the globe once, and the ribbon has one full twist. While both ends are held, no way of moving the ribbon will take it out.'],
  [TIMES.second, 'Turn it a second time, the same way. Now there are two twists.'],
  [TIMES.pass, 'Now hold the globe still and pass the ribbon once round it. Both twists come out.'],
  [TIMES.many, 'Now twelve ribbons, each tied to a post of its own.'],
  [TIMES.turn, 'The globe turns, always the same way. The ribbons sweep over and under it and never touch. After every second turn they are as they were at the start.'],
  [36.2, 'All the ways to turn an object form a smooth space of three dimensions. Turns can also be combined and undone, which makes the space a Lie group.'],
  [41.8, 'In that space, the path of one full turn can never be shrunk to a point. The path of two full turns can.'],
  [TIMES.over, INVITE],
];

const signed = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n)}`;

/** The count of turns, and how the ribbons stand. `turns` need not be whole. */
export function tally(turns: number, wound: boolean): [string, string] {
  const near = Math.round(turns);
  const settled = Math.abs(turns - near) < 0.07;
  const whole = settled ? near : Math.trunc(turns);
  const main = `Turns: ${signed(whole)}`;
  if (wound) {
    if (settled && near === 0) return [main, 'The ribbons are as at the start'];
    return [main, `Each ribbon is wound ${settled ? (Math.abs(near) === 1 ? 'once' : `${Math.abs(near)} times`) : 'further with every turn'}`];
  }
  if (settled) return [main, near % 2 === 0 ? 'The ribbons are as at the start' : 'The ribbons are not back yet'];
  return [main, `The ribbons will be as at the start after turn ${signed(2 * Math.ceil(turns / 2))}`];
}

const RIBBON = [
  'Follow this ribbon. Its two ends stay tied, and after every second turn of the globe it is back where it began.',
  'No two ribbons ever touch. All the silk at one distance from the middle turns together, like a thin shell, so what starts apart stays apart.',
  'This is called the belt trick, or the plate trick. It is also called Dirac’s string trick, after the physicist Paul Dirac.',
  'The silk here stretches to more than three times its length as it goes round. A real ribbon would need plenty of slack to do the same.',
];
const GLOBE = [
  'Neutrons tell one turn from two. A full turn changes the sign of a neutron’s quantum state, and a second turn changes it back. Experiments showed this in 1975.',
  'Every rotation has two quaternions, q and −q. One full turn leads from q to −q, and the second turn leads back to q.',
  'Nothing but the ribbons is tied to the globe. A cord from above would get in the way, because the ribbons pass over the top.',
];
export const aboutRibbon = (n: number) => RIBBON[n % RIBBON.length];
export const aboutGlobe = (n: number) => GLOBE[n % GLOBE.length];

export const WOUND = 'Here nobody passes the ribbons over and under. Every turn winds them tighter, and they come undone only when the globe turns back.';
export const FREED = 'The belt trick again. The globe can turn for ever, and the ribbons never wind up.';

/** When each part of the opening begins, in seconds */
export const TIMES = { notes: 8.5, time: 17, part: 25.5, whole: 34, over: 43 };

export const INVITE = 'Pull a glowing loop and let go to pluck it. Drag elsewhere to turn the glass.';

export const OPENING: [number, string][] = [
  [0.8, 'String theory proposes that the smallest things are tiny strings, some of them closed loops. No experiment has found evidence for it yet.'],
  [TIMES.notes, 'A loop can vibrate in many ways. From far away, each way would look like a different particle.'],
  [TIMES.time, 'Now time runs upwards. The loop leaves its history below it, and the history of a loop is a tube.'],
  [TIMES.part, 'One loop becomes two. The histories of points, the thin lines, would meet at a corner. The glass has none.'],
  [TIMES.whole, 'Loops part and join, and their history stays one smooth surface. Its ribs are the notes the strings are playing.'],
  [TIMES.over, INVITE],
];

/** Said in turn after a pluck, before the notes it set going */
export const FACTS = [
  'One state of a closed string has the properties of a graviton, the particle that would carry gravity: no mass, and spin 2.',
  'Strings are usually supposed to be near 10⁻³⁵ metres long. The theory does not fix the size, and nothing so small can be seen today.',
  'The theory needs more dimensions than the ones we know: ten of space and time together in its best-known forms.',
  'A pluck splits into two waves, one running each way round the loop. Crossing, they press diamonds into the glass.',
  'Away from the junctions, the waves obey the wave equation of a free string. The shape of the junctions, and how wide each loop grows, are only part of the picture.',
];

const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

export const describePluck = (notes: number[]) => {
  const many = [...notes].sort((a, b) => a - b).map((n) => COUNT[n] ?? String(n));
  return `Your pluck. Its strongest notes have ${many.join(' and ')} waves round the loop.`;
};

export const describeNote = (n: number) => `Every loop now plays one pure note, with ${COUNT[n]} waves round it. Watch the new ribs sink into the glass.`;
export const OWN_NOTES = 'Each loop has its own notes again.';

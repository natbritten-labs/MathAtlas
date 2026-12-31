import type { MessageCode } from '@/lib/information-theory/mobile';

/** When each part of the opening begins, in seconds */
export const TIMES = { floor: 6.2, join: 12.6, path: 25.6, count: 37, least: 44.4, over: 52 };

/** The first two paragraphs of Jane Eyre, by Charlotte Brontë, 1847 */
export const JANE_EYRE = 'There was no possibility of taking a walk that day. We had been wandering, indeed, in the leafless shrubbery an hour in the morning; but since dinner (Mrs. Reed, when there was no company, dined early) '
  + 'the cold winter wind had brought with it clouds so sombre, and a rain so penetrating, that further outdoor exercise was now out of the question. I was glad of it: I never liked long walks, especially on chilly afternoons: '
  + 'dreadful to me was the coming home in the raw twilight, with nipped fingers and toes, and a heart saddened by the chidings of Bessie, the nurse, and humbled by the consciousness of my physical inferiority to Eliza, John, and Georgiana Reed.';

export const READY: { name: string; text: string; words: string }[] = [
  { name: 'Jane Eyre', text: JANE_EYRE, words: 'The opening of Jane Eyre again: 525 letters, and all 26 of the alphabet are in it. Tap one for its code.' },
  { name: 'A snore', text: 'Zzzzzzzzzzzz', words: 'Every letter is a Z, so there is never anything to find out: the entropy is 0. A code still has to spend 1 bit on each Z.' },
  { name: 'All alike', text: 'ABCDEFGHIJKLMNOP', words: 'Sixteen letters, all equally common. Every code is 4 steps long, so nothing is saved over codes of equal length.' },
];

export const INVITE = 'Type a message to rebuild the mobile. Tap a letter for its code. Push a plate, or drag the wall to turn it all.';

export const OPENING: [number, string][] = [
  [0.8, 'A plate of painted steel for the letter E. It is large because E is common: 63 of the 525 letters that open the novel Jane Eyre.'],
  [TIMES.floor, 'All 26 letters are there. The heavier the plate, the more often its letter occurs.'],
  [TIMES.join, 'Take the two lightest and hang them from a rod, at the point where they balance. Count the pair as one piece, and do it again until everything hangs from one wire.'],
  [TIMES.path, 'The way down to a letter is its code: 0 for left, 1 for right. The common E takes only 3 steps. The rare Z takes 9.'],
  [TIMES.count, 'Each step is one bit. The text needs 4.20 bits a letter on average, where codes of equal length need 5. David Huffman showed in 1952 that a tree built this way is the best code of its kind.'],
  [TIMES.least, 'Claude Shannon had found the limit in 1948. If letters were drawn at random, as often as here, no code that loses nothing could average under 4.17 bits: the entropy.'],
  [TIMES.over, INVITE],
];

/** Said in turn when the mobile is turned or pushed */
export const FACTS = [
  'Real English can be squeezed further, because the letters are not independent: after a Q, a U is almost certain.',
  'No code is the beginning of another, so the 0s and 1s can run on without gaps and still be read back.',
  'Each rod hangs from its point of balance. The plates have weight, by area. Rods and wires are counted as weightless.',
  'Whoever reads the message also needs the code itself. Those bits are not counted here.',
  'Every piece has room to turn right round on its wire without touching another. The swinging is only a likeness of the real thing.',
];

const plural = (n: number, word: string) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;
export const bitsOf = (m: MessageCode) => m.letters.split('').reduce((s, c) => s + m.codes[c].length, 0);

export function describeMessage(m: MessageCode): string {
  const bits = bitsOf(m);
  const same = m.equal * m.letters.length;
  if (m.counts.length === 1) return `Only the letter ${m.letters[0]}, so there is never anything to find out: the entropy is 0. A code still has to spend 1 bit on each.`;
  const saved = same === bits ? 'Codes of equal length would take just as many.' : `Codes of equal length would take ${same.toLocaleString('en')}.`;
  return `Your message: ${plural(m.letters.length, 'letter')} in ${plural(bits, 'bit')}. ${saved}`;
}

export const describeStart = (m: MessageCode) => (m.counts.length === 1
  ? 'Every letter is the same, so there is a single plate and nothing to join.'
  : `A new mobile for ${plural(m.counts.length, 'different letter')}. Again the two lightest pieces are joined first.`);

export function describeLetter(m: MessageCode, letter: string): string {
  const [n, code] = [m.counts.find((c) => c.symbol === letter)!.prob, m.codes[letter]];
  if (m.counts.length === 1) return `${letter} is the only letter, so it needs no rod. Its code is 0, by convention.`;
  return `${letter} occurs ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`} in ${m.letters.length}. From the top: ${[...code].map((b) => (b === '0' ? 'left' : 'right')).join(', ')}. Its code is ${code}.`;
}

export function describeRod(left: number, right: number): string {
  if (left === right) return `This rod carries ${plural(left, 'letter')} on each side, so it hangs from its middle.`;
  const times = (Math.max(left, right) / Math.min(left, right)).toFixed(2);
  return `This rod carries ${left} on the left and ${right} on the right. The lighter side has the longer arm, ${times} times as long, so the two balance.`;
}

export const EMPTY = 'There is no letter from A to Z in that, so the last mobile stays up.';

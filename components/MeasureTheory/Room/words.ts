import { placesOf, WHOLE, cutInTwo, layers } from '@/lib/measure-theory/doubling';

/** When each part of the opening begins, in seconds */
export const TIMES = { cut: 5.2, point: 11, many: 17, lift: 23.5, proof: 31.5, honest: 38.5, over: 45.5 };

export const INVITE = 'Drag a fruit to turn it, or tap it to look into its dust. The buttons cut it, and double it again.';
export const OPENING: [number, string][] = [
  [0.4, 'Measure theory asks how much there is of a thing. What is its length, its area, its volume?'],
  [TIMES.cut, 'Cut a fruit in two, and the volumes of the parts add up to the volume of the whole. It seems it could not be otherwise.'],
  [TIMES.point, 'Now sort the points of its skin. Start at one point and turn the ball by a or by b, forwards or backwards, again and again.'],
  [TIMES.many, 'Each place is coloured by the last turn that led to it. Go on, and all four colours are strewn over the whole skin.'],
  [TIMES.lift, 'Lift out the crimson and turn it back by a. Now it lies on the places of three colours. Add the violet, and the sphere is full.'],
  [TIMES.proof, 'In 1924 Stefan Banach and Alfred Tarski proved it for a solid ball. A few pieces, only turned and moved, make two balls as large as the first.'],
  [TIMES.honest, 'No knife can do this. Some of the pieces have no volume, so no volume was doubled. Measure theory asks which sets have one.'],
  [TIMES.over, INVITE],
];
/** For a picture that does not move */
export const STILL = 'One ball can be taken apart into a few pieces that make two balls as large as the first. Tap a fruit to see how.';

export const LETTERS = ['a', 'a⁻¹', 'b', 'b⁻¹'] as const;
export const COLOURS = ['crimson', 'violet', 'green', 'gold'] as const;
const many = (n: number) => n.toLocaleString('en');
const list = (all: string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export const DUST = 'Every grain is a place that one point reaches. Tap a grain for its turns. Take colours away, or turn one back by its letter.';
export const KNIFE = 'Move the knife wherever you like. However you cut, the two parts weigh 240 grams together.';
export const DOUBLING = ['One fruit again. The same turns, made in reverse, bring every piece back to its place.', 'Each pair of pieces closes to a whole ball. Nothing has been stretched.', 'Each of the two balls comes apart in the same way, and now there are four.'];
export const CLOSING = 'The right fruit is made of two pieces that have nearly met. Tap one of its grains to hear its turns.';

export const grams = (hundredths: number) => `${(hundredths / 100).toFixed(2)} g`;
export function weighed(k: number): [string, string] {
  const [p, q] = cutInTwo(k);
  return [`${grams(p)} and ${grams(q)}`, `Together ${grams(WHOLE)}`];
}

const turnsWords = (n: number) => (n === 1 ? 'one turn' : `${n} turns`);
/** What lies where when some colours are taken away or turned */
export function covering(depth: number, starts: number, shown: boolean[], turned: boolean[]): string {
  const on = layers(shown, turned);
  const size = placesOf(depth);
  const total = size.reduce((s, v) => s + v, 0) * starts;
  const full = on.reduce((s, v, i) => s + (v ? size[i] : 0), 0) * starts;
  const bare = COLOURS.filter((_, i) => !on[i] && size[i]);
  const twice = COLOURS.filter((_, i) => on[i] > 1 && size[i]);
  const reach = `places of up to ${turnsWords(depth - 1)}`;
  if (!bare.length) return `All ${many(total)} ${reach} filled${twice.length ? `, ${list([...twice])} more than once` : ''}`;
  return `${many(full)} of ${many(total)} ${reach} filled. Bare: ${list([...bare])}`;
}
export const turnedSay = (l: number, back: boolean) => (back
  ? `The ${COLOURS[l]} dust is back on its own places.`
  : `${capital(COLOURS[l])}, turned back by ${LETTERS[l]}, loses its last turn. It now lies on ${list(COLOURS.filter((_, i) => i !== (l ^ 1)).map(String))} places, and on no ${COLOURS[l ^ 1]} ones.`);
export const shownSay = (l: number, on: boolean, covered: boolean) => (on
  ? `${capital(COLOURS[l])} is back: the places whose last turn was ${LETTERS[l]}.`
  : covered
    ? `The ${COLOURS[l]} dust is gone, yet its places are still filled, by dust that was turned onto them.`
    : `Without ${COLOURS[l]}, the places whose last turn was ${LETTERS[l]} are bare. They are strewn over the whole sphere.`);
export const deepSay = (depth: number) => (depth === 0 ? 'No turn yet: only the starting points.' : `After up to ${turnsWords(depth)}. One turn more gives about three times as many places, and there is no end to it.`);

/** The word of one grain. Turns are told in the order in which they are made. */
export function grainSay(word: number[], turned: boolean): string {
  if (!word.length) return 'This grain is a starting point. No turn has been made yet.';
  const made = [...word].reverse().map((l) => LETTERS[l]);
  const told = `This grain is ${COLOURS[word[0]]}. Its turns, in order: ${made.join(', ')}.`;
  if (!turned) return told;
  const rest = word[1];
  return `${told} Turned back by ${LETTERS[word[0]]}, it lies ${rest === undefined ? 'on a starting point' : `on a ${COLOURS[rest]} place`}.`;
}

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The two turns', 'Turn a goes round the upright axis, and b round one at a right angle to it, both by the angle whose cosine is 3/5, about 53 degrees. Different chains of turns always lead to different places, unless a turn is undone at once.'],
  ['What you see', 'A picture can hold only a finite part. Here 8 starting points are followed for up to 9 turns, or 8 on a phone. When two fruits become four, each gets 4 of them. The places are worked out with whole numbers.'],
  ['What is missing', 'A turned piece loses one turn from every word. So each new fruit is filled up to one turn less than the first, and holds half as many grains. In the endless set nothing is lost. When a fruit is doubled again, fresh dust is drawn.'],
  ['The theorem', 'The real pieces need a starting point for each of endlessly many orbits, picked with the axiom of choice. Four pieces are enough for a sphere, apart from a scattered set of points on the axes of the turns. That set takes a further trick.'],
  ['The solid ball', 'Let every point of the skin carry the line down to the centre. The centre itself needs care. Raphael Robinson showed in 1947 that five pieces are enough and four are too few.'],
  ['The colours', 'Crimson is a, violet is a⁻¹, green is b and gold is b⁻¹. They only name the pieces. The skin, its pores and the flesh are painted, and the dust takes on the colour of the skin when two pieces have met. The pieces are only ever turned and carried.'],
  ['The knife', 'A cut by a plane gives two parts that do have volumes, and the weights shown are exact for an even fruit of 240 grams.'],
];

import type { Library } from '@/lib/proof-assistants/mathlib';

/** When each part of the opening begins, in seconds */
export const TIMES = { lean: 7.2, threads: 13.4, back: 17, hall: 20, pour: 26.4, wake: 32.6, plain: 33.4, gone: 35.6, returned: 40, over: 45 };

/** The two books of the story, by their files' names, and the numbers the captions give, which the tests count again */
export const PYTHAGORAS = 'Geometry.Euclidean.Angle.Unoriented.RightAngle';
export const PLAIN = 'Order.Basic';
/** The theorem that stays lit when the opening is over, by its number on the list below: its foundations reach every gallery */
export const LAST = 48;
export const COUNTS = { files: 8791, pythagoras: 2024, plain: 8013, readOn: '25 December 2026' };
/** Where Pythagoras’s book stands, for the first pictures, before the library has arrived */
export const FIRST_BOOK = { ring: 20, x: 28.66, y: 0.30126, thick: 0.1851, tall: 0.60252 };
const say = (n: number) => n.toLocaleString('en-US');

export const INVITE = 'Tap a book to light everything it rests on. Drag to look round the hall.';
export const OPENING: [number, string][] = [
  [0.5, 'A proof is a chain of steps, and people make mistakes. A proof assistant is a program that checks every step.'],
  [TIMES.lean, 'With one of these programs, Lean, people have built a shared library of checked mathematics. This is one book from it.'],
  [TIMES.threads, 'It rests on other books, whose results have been checked too. Those rest on others again.'],
  [TIMES.hall, `This is the library, called Mathlib, on ${COUNTS.readOn}. It has ${say(COUNTS.files)} files, and each is a book here.`],
  [TIMES.pour, `The first book holds Pythagoras’s theorem, in a very general form. It rests on ${say(COUNTS.pythagoras)} others, all the way down to the floor.`],
  [TIMES.wake, `Near the floor is a plain book about putting things in order. Take it out, and the ${say(COUNTS.plain)} that rest on it go dark.`],
  [TIMES.returned, 'So every step has to be right. A small program called the kernel checks each one.'],
  [TIMES.over, INVITE],
];
export const REPLIES = [
  'One book rests on another when its file imports the other, directly or through more files. It may use only a part of each.',
  'The kernel checks that every step follows. It can’t tell whether a statement says what people meant by it.',
  'A checked proof still rests on the kernel being right, and on the few axioms that Lean starts from.',
  'The leather shows the subject: blue for logic, sets and order, red for algebra, green for geometry and topology, purple for categories.',
  'No book rests on one from a higher shelf. The higher a book stands, the longer the chain of files below it.',
  INVITE,
];
/** Said when the floor is tapped */
export const GROUND = 'Only one file imports nothing at all. It is a small tool on the lowest shelf, and every other book here rests on it.';
export const NOTE = `Mathlib’s import graph, read on ${COUNTS.readOn}`;

/** Short titles for the famous theorems on offer, by their number on Freek Wiedijk’s list */
const FAMOUS: [number, string][] = [
  [4, 'Pythagoras’s theorem'], [1, '√2 is irrational'], [11, 'Primes never run out'], [63, 'Cantor’s theorem'], [2, 'Fundamental theorem of algebra'],
  [15, 'Fundamental theorem of calculus'], [47, 'Central limit theorem'], [53, 'π is transcendental'], [72, 'Sylow’s theorem'], [48, 'Dirichlet on primes'],
];
export const famous = (lib: Library) => FAMOUS.map(([n, title]) => ({ n, title, file: lib.hundred.find(([k]) => k === n)![3] }));

export type Mode = 'below' | 'above' | 'out';
const books = (n: number) => (n === 1 ? '1 book' : `${say(n)} books`);
/** The lines about the chosen book. `so far` counts up while the light runs. */
export function describe(lib: Library, i: number, mode: Mode, below: number, above: number, soFar: number) {
  const running = mode === 'below' ? soFar < below : soFar < above;
  const size = `${say(lib.lines[i])} lines. Imports ${lib.imports[i].length === 1 ? '1 file' : `${say(lib.imports[i].length)} files`}.`;
  const count = mode === 'below' ? `Rests on ${books(running ? soFar : below)}. ${above ? `${say(above)} rest${above === 1 ? 's' : ''}` : 'None rests'} on it.`
    : mode === 'above' ? `${books(running ? soFar : above)} rest${above === 1 ? 's' : ''} on it. It rests on ${say(below)}.`
      : `Without it, ${books(running ? soFar : above)} go${above === 1 ? 'es' : ''} dark.`;
  return { size, count };
}

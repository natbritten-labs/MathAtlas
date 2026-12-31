import { areaGap } from '@/lib/loop-quantum-gravity/spectra';

/** When each part of the opening begins, in seconds */
export const TIMES = { fall: 7, rings: 14.2, sheet: 23.5, steps: 31, away: 37.5, back: 41.5, over: 45 };

export const INVITE = 'Pull the weave and let go. Tap to bring the sheet of light there.';

export const OPENING: [number, string][] = [
  [0.8, 'In Einstein’s theory of gravity, from 1915, space can bend and ripple like cloth, and it is perfectly smooth.'],
  [TIMES.fall, 'Now fall towards it. Every power of ten looks as smooth as the last, down past atoms and far past anything measured.'],
  [TIMES.rings, 'Loop quantum gravity proposes that space is woven from loops. In this theory the rings do not lie in space, they are the space. No experiment has confirmed it.'],
  [TIMES.sheet, `A sheet of light. In this theory its area comes only from the threads that cross it, about ${areaGap().toFixed(1)} Planck areas for each of the simplest kind.`],
  [TIMES.steps, 'So in this theory an area goes up and down in steps, one crossing at a time. Above zero, the smallest is a single crossing.'],
  [TIMES.away, 'A square centimetre would take about 7 × 10⁶⁴ crossings. From far enough away the steps are too fine to see, and the cloth looks smooth.'],
  [TIMES.over, INVITE],
];

const UP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const power = (n: number) => `10${[...String(n)].map((c) => UP[c]).join('')}`;

/** Something about as large as this power of ten, in metres */
export function likeness(exponent: number): string {
  const known: Record<number, string> = {
    0: 'about a stride', [-1]: 'about the width of a hand', [-2]: 'about the width of a finger', [-3]: 'about a grain of sand', [-4]: 'about the width of a hair',
    [-5]: 'about a living cell', [-6]: 'about a bacterium', [-7]: 'about a virus', [-8]: 'a few turns of DNA', [-9]: 'about a sugar molecule', [-10]: 'about an atom', [-14]: 'about the nucleus of a gold atom', [-15]: 'about a proton',
  };
  if (known[exponent]) return known[exponent];
  if (exponent > -14) return 'inside an atom';
  if (exponent > -19) return 'inside a proton';
  if (exponent > -21) return 'the limit of experiments today';
  if (exponent > -32) return 'far beyond any experiment';
  if (exponent === -32) return 'about a hundred rings';
  if (exponent === -33) return 'about ten rings';
  return 'about one ring of the weave';
}

export const count = (n: number) => `${n} crossing${n === 1 ? '' : 's'}`;
export const area = (n: number) => (n * areaGap()).toFixed(1);

/** Said in turn when the sheet has been brought somewhere */
const FACTS = [
  'The size of a step depends on a number called the Immirzi parameter. The theory does not fix it. Here it is 0.2375, a value found from the entropy of black holes.',
  'Threads can carry larger labels, and then each crossing is worth more. All the threads here carry the smallest one.',
  'Abhay Ashtekar, Carlo Rovelli and Lee Smolin described weaves like this one in 1992. Theirs scattered the rings at random.',
  'Turn a large sheet any way you like, and the number of threads it meets for its size stays within about a tenth of the average. So the weave stands for flat space, roughly.',
  'One block of four rings, repeated for ever, makes the whole weave. Every ring is linked with six others.',
  'The theory’s full states are networks with joints, in quantum mixtures of many shapes. Still rings, and their silver and glow, are a picture.',
  'Pulling the weave is for play. It does not solve the equations of the theory.',
];
export const fact = (n: number) => FACTS[n % FACTS.length];

export const tellPull = (before: number, after: number) => (before === after
  ? 'Just before you let go, the sheet had as many crossings as before the pull, so its area was the same.'
  : `The sheet was crossed ${before} times, and just before you let go ${after} times. Its area changed by whole steps and nothing in between.`);

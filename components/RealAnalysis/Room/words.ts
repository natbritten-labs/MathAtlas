import { type Rough } from '@/lib/real-analysis/dunes';

/** When each part of the opening begins, in seconds */
export const TIMES = { dive: 6, ruler: 12.5, out: 17.5, build: 20.5, flight: 27, swing: 33.5, back: 41, over: 47 };

export const INVITE = 'Tap a crest to fly in there. Drag to look round, and use the sliders to change the rough dune.';

export const OPENING: [number, string][] = [
  [0.5, 'Two dunes at sunrise. Each crest is one line without a break. Real analysis asks what you find when you look at such a line ever more closely.'],
  [TIMES.dive, 'Go closer to the smooth crest, a thousand times closer. It grows straighter and straighter, until a ruler fits it.'],
  [TIMES.ruler, 'The steepness of that ruler is the slope of the crest at this point. Mathematicians call it the derivative.'],
  [TIMES.out, 'The other crest is a sum of waves. Each new wave is half as high as the one before, and three times as quick. They never stop.'],
  [TIMES.flight, 'Go closer here, and nothing gets straighter. Every small piece of the crest opens into a whole new range.'],
  [TIMES.swing, 'The ruler cannot settle. It swings up and down, and its slope grows and grows. This crest has no slope at any point.'],
  [TIMES.back, 'Karl Weierstrass showed such a curve in 1872. Many had believed there could be none, and “unbroken” and “slope” had to be defined with care.'],
  [TIMES.over, INVITE],
];
/** For a picture that does not move */
export const STILL = 'Both crests are unbroken lines. Up close, the smooth one turns straight and has a slope. The rough one never does. Tap a crest to go closer.';

const MINUS = '−';
export function slopeWords(s: number): string {
  const size = Math.abs(s);
  const text = size >= 1e6 ? size.toExponential(1).replace(/e\+?(.*)/, (_, e: string) => ` × 10${[...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`)
    : size >= 1000 ? Math.round(size).toLocaleString('en') : size >= 100 ? size.toFixed(0) : size >= 10 ? size.toFixed(1) : size.toFixed(3);
  return (s < 0 && /[1-9]/.test(text) ? MINUS : '') + text;
}
const NAMES: [number, string][] = [[1e24, 'septillion'], [1e21, 'sextillion'], [1e18, 'quintillion'], [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion']];
export function timesWords(m: number): string {
  for (const [size, name] of NAMES) if (m >= size) return `${+(m / size).toPrecision(3)} ${name}`;
  return m < 10 ? m.toFixed(1) : Math.round(m).toLocaleString('en');
}

/** What is known about the crest that has been made */
export function aboutRough({ a, b, shape, waves }: Rough): string {
  const turn = a * b;
  const step = `Each wave is ${a.toFixed(2)} times as high as the last and ${b} times as quick, and ${a.toFixed(2)} × ${b} = ${turn.toFixed(2)}.`;
  if (waves !== Infinity) {
    if (waves === 1) return shape === 'cosine' ? 'One wave alone is a smooth crest.' : 'One zigzag alone. It is straight everywhere but at its corners.';
    return shape === 'cosine' ? `With only ${waves} waves, the crest has a slope everywhere. Go close enough and it turns straight.` : `With only ${waves} zigzags, the crest is straight between its corners. Go close enough and you will see it.`;
  }
  if (turn >= 1 - 1e-9) return `${step} ${shape === 'cosine' ? 'G. H. Hardy proved in 1916 that whenever this is 1 or more, there is no slope at any point.' : 'This is 1 or more, and then there is no slope at any point.'}`;
  return `${step} ${shape === 'cosine' ? 'This is less than 1. The waves get flatter as well as lower, and the crest has a slope everywhere.' : 'This is less than 1. The crest has corners, but at most points it has a slope.'}`;
}
export const ON_SMOOTH = (slope: string) => `The closer you go, the better the ruler fits. Here the slope settles at ${slope}.`;
export const ON_ROUGH = 'Keep going closer, by tapping or with the slider. The ruler goes on swinging, and there is always more crest.';
export const RULER = 'The ruler joins two places on the crest. Bring them together: if its slope settles, that is the slope of the crest there.';
export const SHAPES = {
  cosine: 'These are the smooth waves that Weierstrass used. It is their endless sum that has no slope.',
  tent: 'Now each wave is a zigzag. Teiji Takagi built the simplest curve without a slope from zigzags in 1903, each half as high as the last and twice as quick. Here they are three times as quick.',
};

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The crests', 'Each crest is the graph of a function, worked out afresh at every depth. The smooth one is 0.35 × (0.8 cos πx + 0.24 sin 2πx). The rough one is 0.35 × the sum of aᵏ cos(3ᵏπx) over k = 0, 1, 2 and so on, and at first a is ½.'],
  ['Magnifying', 'Lengths and heights are magnified so that the crest in view stays about as tall. For the smooth crest both grow equally. For the rough crest at a = ½, heights grow only 2 times whenever lengths grow 3 times. Magnified equally, it would soon look like a row of upright walls. Stretching heights cannot make a crooked line straight or a straight line crooked.'],
  ['The ruler', 'It joins two places on the crest. As you go closer, its far end moves in. The slope is given for the dune before any stretching.'],
  ['What is proved', 'A picture shows only some points and some depths. That there is no slope at any point is a theorem. Weierstrass proved it in 1872 for steeper waves than these, and G. H. Hardy in 1916 for every a below 1 with 3a at least 1.'],
  ['The scenery', 'Only the crest line is the curve. The slopes beside it carry its waves downhill and let them fade. Waves less than a quarter of a pixel high are left out until you come closer.'],
];

import type { Stone } from './palette';

/** When each part of the opening begins, in seconds */
export const TIMES = { dark: 6.2, line: 7.6, rule: 12.8, grow: 19, end: 31, wide: 34.5, home: 41, over: 46 };

export const INVITE = 'Tap a band to see the line at that moment. Drag to turn the stone, or draw a line of your own.';

export const OPENING: [number, string][] = [
  [0.5, 'A geometric flow lets a shape change by itself, step by step, by one simple rule. Here is a picture of a whole flow at once.'],
  [TIMES.line, 'It began with a closed line. Any will do, however wild, as long as it never crosses itself.'],
  [TIMES.rule, 'The rule: every point moves towards the inside of its bend, and faster where the bend is sharper. Capes draw back, and bays fill.'],
  [TIMES.grow, 'Each moment leaves its own colour behind. The line grows shorter and calmer, and it never touches itself.'],
  [TIMES.end - 2.5, 'It becomes rounder and rounder, and vanishes in a point. Together, all its moments look like a slice of agate.'],
  [TIMES.wide, 'Michael Gage, Richard Hamilton and Matthew Grayson proved in 1986 and 1987 that every such line ends this way, as close to a circle as you like.'],
  [TIMES.home, 'In three dimensions a related flow, Ricci flow, led from Hamilton’s work to Grigori Perelman’s proof of the Poincaré conjecture in 2002 and 2003.'],
  [TIMES.over + 1.5, INVITE],
];
/** For a picture that does not move */
export const STILL = 'A wild closed line, flowing by one simple rule, left a band of colour at each moment. It always ends round. Tap a band to see the line then.';

export const NAMES: Record<Stone, string> = { coast: 'Coast', star: 'Star', flower: 'Flower', leaf: 'Leaf', spiral: 'Spiral', letter: 'Letter S', drawn: 'Draw' };
export const CHOSEN: Record<Stone, string> = {
  coast: 'A wild line with capes and bays of every size. Watch the sharpest capes go first.',
  star: 'Eight arms draw back while the bays between them fill. The line loses all its bends and ends round.',
  flower: 'The narrow gaps between the petals fill first, because the line bends most sharply there. Then the petals melt into one round shape.',
  leaf: 'The points and the stalk go first. The broad middle takes most of the time.',
  spiral: 'The long arm unwinds from its tip. The line never touches itself on the way, and it still ends round.',
  letter: 'The two ends of the S draw back along its curves, and the eye opens in the middle.',
  drawn: 'This stone grew from your line. Grayson’s theorem says it had to end round.',
};
export const DRAW = 'Draw one closed line on the dark slab, as wild as you like, without crossing it. Let go to close it.';
export const CROSSED = 'Your line crosses itself at the bright spot. There a loop can shrink to a sharp point first, so the theorem leaves such lines out. Please try another.';
export const SHORT = 'That line is too small to grow a stone from. Draw a larger loop.';

const percent = (v: number) => `${v > 0 && v < 0.01 ? 'under 1' : Math.round(v * 100)}%`;
export function bandWords(time: number, length: number, area: number, bends: number): string {
  if (time > 0.999) return 'Here the line vanishes, at the same moment for every line with the same area.';
  const shape = bends ? `It still has ${bends / 2} ${bends === 2 ? 'bay' : 'bays'}.` : 'It has no bays left, and from here on it only grows rounder.';
  return `This is the line after ${percent(time)} of its time. Its length is ${percent(length)} and its area ${percent(area)} of what they were. ${shape}`;
}
export const figures = (time: number, length: number, area: number, round: number): [string, string] =>
  [`Time ${percent(time)}, area left ${percent(area)}`, `Length ${percent(length)}, roundness ${percent(round)}`];

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The rule', 'Each point moves at right angles to the line, towards the inside of its bend, at a speed equal to the curvature there. It is called curve shortening flow. The stone shows the computed solution, with an error in the area below a thousandth of the whole.'],
  ['The colours', 'Every place has the colour of the moment when the line first came by. So each edge between two colours, and each fine line inside a band, is the line itself at one moment. Inside the first line, the same moment has the same colour all over a stone. Which colours, and how long each lasts, were chosen for their looks. Bays move outwards at first, so you can still see the first line as a pale seam. The filled bays outside it are dark with rust and grit.'],
  ['Time', 'The area falls at the same rate for every closed line that does not cross itself, by 2π in each unit of time. So two lines with the same area last equally long, whatever their shapes. Near the end the line runs faster and faster.'],
  ['What is proved', 'Michael Gage and Richard Hamilton showed in 1986 that a line without bays shrinks to a point and becomes as round as you like on the way. Matthew Grayson showed in 1987 that every closed line that does not cross itself first loses its bays. That every one ends round rests on their theorem. The pictures show only some of them.'],
  ['Roundness', 'It is 4π × area ÷ length². A circle has 100%, and every other shape has less.'],
  ['The arrows', 'They point the way each place moves, and longer means faster. The longest are shortened to fit.'],
  ['Real agates', 'They are laid down in hollows of rock by other processes, and do not form by this flow. The crystals, which cover the last moments, and the rock, rust, cracks and cloudiness here are decoration.'],
];

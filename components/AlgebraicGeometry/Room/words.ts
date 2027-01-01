import { STEPS, type CurveId } from '@/lib/algebraic-geometry/staircase';

/** When each part of the opening begins, in seconds */
export const TIMES = { topic: 0.5, bad: 6.4, lift: 12.6, branches: 19.6, above: 25.6, cusp: 33, proof: 39.6, hint: 46.6 };
export const INVITE = 'Drag to look round the tower. Tap the path to send a light along it, or tap a step to see its line.';
export const OPENING: [number, string][] = [
  [TIMES.topic, 'Algebraic geometry studies shapes that are given by equations. This curve is y² = x³ + x², and it crosses itself.'],
  [TIMES.bad, 'At the crossing it runs in two directions at once, and most tools stop working. The repair is called blowing up the point.'],
  [TIMES.lift, 'Take every straight line through the crossing, and lift it to a height given by its direction. The floor becomes a staircase.'],
  [TIMES.branches, 'The one bad point is now a golden shaft, with a place for every direction. The two branches pass it at different heights.'],
  [TIMES.above, 'From straight above, it is still the old curve. From the side, it is one smooth path, and it never meets itself.'],
  [TIMES.cusp, 'A sharp point can be repaired in the same way. Lifted, the path runs past the shaft without a corner.'],
  [TIMES.proof, 'Heisuke Hironaka proved in 1964 that such lifts can make shapes like these smooth in every dimension, over the complex numbers.'],
  [TIMES.hint, INVITE],
];
/** For a picture that does not move */
export const STILL = 'A curve that crossed itself, lifted line by line into a staircase. Its two branches now pass the golden shaft at different heights.';
export const LABEL = 'The inside of a great round stone tower. Two flights of pale steps wind round a slender golden shaft, and a glowing path runs over them. '
  + 'It passes the shaft twice, once low and once high. Seen from straight above, the path is a curve that crosses itself. '
  + 'Arrow keys go round the tower, and up and down. Enter sends a light along the path. Plus and minus lift the steps and lower them. '
  + 'Buttons choose the curve, look from above, lift a curve a second time and tell more about the picture.';

export const NAMES: [CurveId, string, string][] = [['loop', 'Crossing', 'Crossing'], ['cusp', 'Sharp point', 'Sharp point'], ['touch', 'Two that touch', 'Touching'], ['three', 'Three branches', 'Three']];

const EQUATION: Record<CurveId, string[]> = {
  loop: ['y² = x³ + x²'],
  cusp: ['y² = x³'],
  touch: ['y² = x⁵ + x⁴', 's² = x³ + x², where s = y ÷ x'],
  three: ['y³ = x²y + ½x⁴'],
};
const FLAT: Record<CurveId, string[]> = {
  loop: ['Two branches cross at the middle'],
  cusp: ['One branch, with a sharp point at the middle'],
  touch: ['Two branches touch at the middle', 'After one lift: the two branches cross'],
  three: ['Three branches meet at the middle'],
};
const UP: Record<CurveId, string[]> = {
  loop: ['Smooth: it passes the shaft at two heights'],
  cusp: ['Smooth: it runs up the shaft and away again'],
  touch: ['Not smooth yet: both pass the shaft at one height', 'Smooth after two lifts'],
  three: ['Smooth: it passes the shaft at three heights'],
};
/** The two lines of figures: the equation, and what the lift has done */
export const figures = (id: CurveId, stage: number, lift: number): [string, string] =>
  [EQUATION[id][stage], lift < 0.02 ? FLAT[id][stage] : lift > 0.98 ? UP[id][stage] : 'Each line is on its way to its own height'];

export const CHOSEN: Record<CurveId, string[]> = {
  loop: ['Two branches cross, in two directions. So they are lifted to two heights, and the crossing is gone.'],
  cusp: ['The curve stops, turns back and makes a sharp point. One lift, and the path runs through without a corner.'],
  touch: [
    'These branches arrive in the same direction, so they are lifted to the same height and still meet. Press “Lift again”.',
    'Near the shaft the stairs were laid out flat, as a new floor. On it the two branches cross, and the second lift parts them.',
  ],
  three: ['Three branches pass through one point, in three directions. One lift gives each of them its own height.'],
};
export const ABOVE = 'From straight above, every step covers its own line of the floor. The path is exactly the old curve.';
export const RUN = 'The light follows the path through the old crossing. It goes past the shaft, and never turns a corner.';
export const RUN_FLAT = 'On the flat floor the light runs through the bad point. Lift the floor, and send it again.';
export const RUN_TURNS = 'On the flat floor the light runs into the sharp point and has to turn back. Lift the floor, and send it again.';
export const RUN_MEETS = 'After one lift the two branches still meet here, so the light comes back to the same place on the shaft.';

/** What a step is: its line, and its height */
export function stepWords(k: number): string {
  if (k === 0 || k === STEPS) return 'The top step and the lowest lie over the same line, the upright one. So they are one and the same step: in the true surface they are joined.';
  const angle = (k / STEPS) * 180 - 90;
  const slope = Math.tan((angle * Math.PI) / 180);
  const say = (v: number, n: number) => `${Number(v.toFixed(n))}`.replace('-', '−');
  return `This step covers one straight line through the middle, with slope ${say(slope, 2)}. That is ${say(angle, 2)}° from level, so it goes to height ${k} of ${STEPS}.`;
}
export const shaftWords = (k: number) => (k === 0 || k === STEPS
  ? 'The two ends of the shaft stand for the same direction, straight up. In the true surface they are joined.'
  : `Every line through the old point meets the shaft at its own height. This place belongs to the line with slope ${Number(Math.tan((k / STEPS - 0.5) * Math.PI).toFixed(2))}.`.replace('-', '−'));

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The stairs', 'Each step is a whole line through the middle of the floor, and both of its halves are at one height. The height is in proportion to the line’s angle, from straight down to straight up. This is the blow-up of the plane at a point. The steps are thin slices of a smooth ramp.'],
  ['Top and bottom', 'Turn a line through half a turn and it is the same line again. So the green step at the top and the green step at the foot are really one step, and the surface should be joined there. It is then a Möbius band. The ends cannot be brought together while every step stays straight above its own line, so here they are left apart.'],
  ['The path', 'Write y = s·x, where s is the slope. Then y² = x³ + x² becomes x²·s² = x²·(x + 1). The factor x² belongs to the shaft, met twice. Take it out, and s² = x + 1 is left, a smooth curve. It meets the shaft at the slopes 1 and −1. The glowing path is drawn from that equation.'],
  ['Two that touch', 'The branches of y² = x⁵ + x⁴ have the same direction at the middle. One lift gives s² = x³ + x², which is the crossing we began with. So it takes a second lift, on a new floor where the second direction is the slope s.'],
  ['On the floor below', 'The old floor is still there under the stairs, with the old curve set in brass. Each step stands straight above its own line.'],
  ['What was proved', 'A shape given by polynomial equations is called a variety. Heisuke Hironaka proved in 1964 that blow-ups can make any variety smooth, in every dimension, over fields like the complex numbers. The places to blow up must be chosen with care, and they can be curves or larger sets as well as points. For plane curves, points are enough.'],
  ['The light', 'The tower is imagined. Its light is worked out: one sunbeam, the sky in the windows and the glow of the path, with the light that bounces from stone to stone. The shaft is thicker than the line it stands for.'],
];

/** When each part of the opening begins, in seconds */
export const TIMES = { smooth: 7.2, left: 14, family: 20, ball: 26.5, turn: 34, asks: 40, over: 48.5 };

const INVITE = 'Drag over the metal to brush in whorls, and watch them melt. Drag the dark around it to turn it.';
/** The state of the conjecture follows lib/hodge/status.ts, and a test keeps the date the same */
const OPEN = 'In December 2026 this is still open.';
export const OPENING: [number, string][] = [
  [0.5, 'The Hodge conjecture grew out of a study of flows, like the one brushed into this bronze. It has whorls, springs and drains.'],
  [TIMES.smooth, 'Smooth the flow, much as heat evens out a hot spot. The whorls melt, and so do the springs and drains. The energy falls to a floor and stops.'],
  [TIMES.left, 'What runs round the holes, or through them, cannot be smoothed away. One calm flow is left.'],
  [TIMES.family, 'Other calm flows exist. On a surface with two holes, every one of them is a mixture of the same four.'],
  [TIMES.ball, 'A ball has no holes. Smoothed in the same way, it keeps no flow at all, and the metal is a plain mirror. So calm flows count holes. This is Hodge’s theorem.'],
  [TIMES.turn, 'Turn every stroke by a right angle, and the flow is calm again. Turn twice, and it runs backwards. The number i behaves like that too.'],
  [TIMES.asks, `Shapes made by equations also have calm patterns in higher dimensions. Hodge conjectured that certain balanced ones are always built from smaller shapes made by equations. ${OPEN}`],
  [TIMES.over, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'A calm flow, brushed into bronze. Smoothing cannot change it. On a surface with two holes, every calm flow is a mixture of the same four.';
export const LABEL = 'A large bronze sculpture with two holes stands in a dark hall on a polished floor. Its skin is finely brushed along a flow, and warm, blue and rose light runs over the strokes in long silken bands that sweep round both holes. '
  + 'Left and right arrow keys turn the sculpture, and up and down tilt the view. Enter brushes one mark into the metal, which then melts. '
  + 'Buttons choose a ball or a body with one, two or three holes, choose whether you brush whorls, springs or drains, smooth the flow at once, and turn every stroke by a right angle. Sliders behind the button Amounts set how much runs round and through each hole.';

const HOLES: Record<number, string[]> = { 1: ['the hole'], 2: ['the large hole', 'the small hole'], 3: ['the large hole', 'the middle hole', 'the small hole'] };
/** The names of the loops, in the order through, round, through, round … */
export const loopNames = (holes: number) => (HOLES[holes] ?? []).flatMap((hole) => [`Through ${hole}`, `Round ${hole}`]);

const signed = (x: number) => (x < -0.005 ? `−${(-x).toFixed(2)}` : Math.abs(x).toFixed(2));
/** The energy, and what is measured along the loops */
export function record(holes: number, above: number, loops: readonly number[], stirred: boolean): [string, string] {
  const first = `Energy above the least: ${Math.max(0, above).toFixed(2)}`;
  if (!holes) return [first, above < 0.005 ? 'No holes, and nothing is left' : 'No holes, so nothing will be left'];
  const [through, round] = [0, 1].map((k) => loops.filter((_, i) => i % 2 === k).map(signed).join(', ').replace(/, ([^,]*)$/, ' and $1'));
  return [first, `Round ${holes > 1 ? 'the holes' : 'the hole'} ${round}\nThrough ${holes > 1 ? 'them' : 'it'} ${through}${stirred ? ', stirred by whorls' : ''}`];
}

/** Said when something is pressed or touched */
export const SAID = {
  whorl: 'A whorl. While it lasts, the amounts round the holes depend on which loop you measure. It melts, and the calm flow is back.',
  spring: 'A spring, where strokes run out on all sides. It melts, and the amounts round the holes never move.',
  drain: 'A drain, where strokes run in from all sides. It melts, and the amounts round the holes never move.',
  onBall: 'A mark on the ball. It melts, and since there are no holes, nothing is left.',
  smooth: 'Smoothed. Only what runs round and through the holes is left.',
  smoothBall: 'Smoothed. On a ball nothing is left, and the metal is a mirror.',
  calm: 'This flow is calm already. Smoothing does not change it.',
  turn: 'Every stroke turned by a right angle. The flow is calm again, with the same energy, and the amounts have changed.',
  turnBall: 'A ball has no calm flow to turn. Brush it, and the marks melt away.',
  wait: 'The marks melt first. Then every stroke turns.',
  still: 'Here the calm flow stands still. Strokes come in from two sides and leave by the other two.',
  miss: 'Touch the metal itself to brush it.',
} as const;
export const CHOSEN = [
  'A ball. It has no holes, so smoothing takes away every flow.',
  'One hole, and two independent calm flows: round the hole and through it. They need not stand still anywhere.',
  'Two holes, and four independent calm flows. Each of them stands still at two points at most, where four streams meet.',
  'Three holes, and six independent calm flows. That is always two for each hole.',
];
export const amountSaid = (name: string) => `${name}, along the gold band. For each choice of amounts there is exactly one calm flow.`;

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'The strokes in the metal follow a flow along its surface. Where the flow is strong the brushing is deep, and where it stands still the metal is polished. Light spreads across the strokes, as it does on brushed steel, and so it shows which way they run.'],
  ['Three parts', 'Every flow on such a surface splits in exactly one way into springs and drains, whorls, and a calm part with neither. The energies of the three add up. Here energy means the square of the speed, added up over the surface.'],
  ['Smoothing', 'The flow follows the heat equation. Springs, drains and whorls fade, small ones first, and the calm part does not change. It has the least energy of all flows with the same amounts round and through the holes. In the opening, time runs faster and faster, so that you need not wait.'],
  ['The amounts', 'Follow a loop once round a hole, or once through it, and add up how much flow goes your way. Springs and drains never change this sum. Whorls do, and then it depends on the path of the loop. While whorls are left, the line at the bottom says so.'],
  ['Hodge’s theorem', 'With g holes there are exactly 2g independent calm flows: none on a ball, two with one hole, four with two. Calm flows need measured lengths and angles, but how many there are depends only on the holes.'],
  ['Where the flow stands still', 'With two holes no calm flow runs everywhere. It stands still at two points, or at one point counted twice, and streams from four sides meet there. Tap one to hear about it. With one hole there need be none.'],
  ['The right angle', 'Turning every stroke by a right angle keeps a flow calm and keeps its energy. Two turns reverse it. This is how the number i enters, and on shapes made by equations it sorts the calm patterns into types. The balanced types have equal shares of i and its mirror image.'],
  ['The conjecture', `This bronze shows the theorem that the conjecture stands on, and not the conjecture itself. The conjecture is about smooth shapes cut out by polynomial equations with complex numbers. Take a pattern of a balanced type whose sums over closed loops and their higher cousins are all fractions. Hodge’s conjecture says that it is a combination, with fractions, of smaller shapes cut out by equations. It is known up to dimension three. ${OPEN}`],
  ['How it is calculated', 'The body is cut into about nine thousand triangles, and the flow is one number for each of their edges. The count of calm flows, the sum of the energies and the fixed amounts are exact for the triangles, up to rounding. The right angle is very nearly exact. The strokes, the lamps and the hall are there for the eye.'],
];

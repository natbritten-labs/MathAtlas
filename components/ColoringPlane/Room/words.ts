/** When each part of the opening begins, in seconds */
export const TIMES = { rule: 5.8, rod: 12, spindle: 19, seven: 26.5, hoop: 33, state: 39, over: 45.5 };

export const INVITE = 'Drag the hoop over the fields. Tap a field to plant it in another color, or try fewer colors.';

export const OPENING: [number, string][] = [
  [0.4, 'Imagine that every point of a flat plane has a color. Here each place in the fields has the color of its flowers.'],
  [TIMES.rule, 'There is one rule. Two places exactly one step apart must have different colors. How few colors can do that?'],
  [TIMES.rod, 'This rod is one step long. While its ends stand on different colors, all is well. When both stand on red, the rule is broken.'],
  [TIMES.spindle, 'Three colors are too few. However they are planted, this frame of eleven rods always has one with both ends on one color.'],
  [TIMES.seven, 'Seven colors are enough, planted in hexagons of the right size. This hoop marks every place one step from its center.'],
  [TIMES.hoop, 'The flowers under it light up. Wherever it flies, it never touches the color at its center.'],
  [TIMES.state, 'So the answer is 5, 6 or 7. A computer-checked proof of 2026 says that 5 is too few, but it has not been refereed yet.'],
  [TIMES.over, INVITE],
];

export const COLOR_NAMES = ['red', 'white', 'pink', 'violet', 'yellow', 'coral', 'plum'] as const;
const name = (color: number) => COLOR_NAMES[color];
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export type Tool = 'hoop' | 'rod' | 'spindle';
export const TOOL_NAMES: Record<Tool, string> = { hoop: 'Hoop', rod: 'Rod', spindle: 'Spindle' };

/** Two lines about what the tool finds where it is now */
export function underTool(tool: Tool, colors: readonly number[], faults: number): [string, string] {
  if (tool === 'hoop') {
    const mine = name(colors[0]);
    return [`The center is on ${mine}`, faults
      ? `The hoop meets ${mine} in ${faults === 1 ? 'one place' : `${faults} places`}. This planting fails.`
      : `There is no ${mine} anywhere under the hoop.`];
  }
  if (tool === 'rod') {
    return colors[0] === colors[1]
      ? [`Both ends are on ${name(colors[0])}`, 'They are one step apart, so this planting fails.']
      : [`${capital(name(colors[0]))} and ${name(colors[1])}`, 'The ends are one step apart and differ, as they must.'];
  }
  return faults
    ? [`${faults} of 11 rods ${faults === 1 ? 'breaks' : 'break'} the rule`, `${faults === 1 ? 'It has' : 'They have'} both ends on one color.`]
    : ['All 11 rods obey the rule', 'The two ends of each are on different colors.'];
}

export const ABOUT_TOOL: Record<Tool, string> = {
  hoop: 'Every place under the hoop is exactly one step from its center. Drag it over the fields.',
  rod: 'The rod is one step long. Drag its middle to move it, or an end to turn it.',
  spindle: 'This is the Moser spindle: seven posts and eleven rods, each one step long. Three colors can never satisfy it.',
};

/** What is known about planting in so many colors. The dates and claims are those of `status.ts`. */
export const ABOUT_COUNT: Record<number, string> = {
  3: 'Three colors in drifts of any shape. The spindle proves that no planting in three colors works, so put it down anywhere.',
  4: 'In this planting about one step in 100 goes wrong. Aubrey de Grey proved in 2018 that no planting in four colors works.',
  5: 'In this planting about one step in 100 goes wrong. A computer-checked proof of 2026, not yet refereed, says five never work.',
  6: 'In this planting only about one step in 1,000 goes wrong. Whether any planting in six colors works is not known.',
  7: 'Seven colors, and no step goes wrong. John Isbell found in 1950 that hexagons in seven colors work.',
};

const steps = (size: number) => size.toFixed(2);
export const sizeName = (size: number) => `Field width ${steps(size)}`;
export function aboutSize(count: number, size: number, [low, high]: readonly [number, number]): string {
  if (count !== 7) return 'At this size the planting has faults too. Fly the hoop about to find them.';
  if (size < low) return 'These fields are too small. Two fields of one color come within one step of each other.';
  if (size > high) return 'These fields are too large. One step fits inside a single field.';
  return `Fields of this size work. Corner to corner, any width from ${steps(low)} to 1 step will do.`;
}

export const painted = (color: number, clash: boolean): string => clash
  ? `This field is now ${name(color)}. The rod shows a step from it to another place on ${name(color)}, so the planting fails.`
  : `This field is now ${name(color)}, and no step joins it to another field of ${name(color)}.`;
export const RESTORED = 'The field has its first color back.';
export const ONE_STEP = 'one step';
/** On the card while the flowers it would speak of are still coming up */
export const PLANTING = 'Planting…';

/** What the opening says, and when. The scene keeps time with it. */
export const HINT = 'Drag sideways to warm or cool the air, and up or down to change its moisture. Tap the ice, or the dark.';
export const TOUCH_HINT = 'Swipe sideways to warm or cool the air. Tap the ice to read it, or the dark to start a new crystal.';
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'Cold, still air. The glints are water molecules, wandering at random. Among them hangs one speck of ice.'],
  [8, 'Molecules that touch the ice can join it. They settle into a pattern with six sides, and a flat plate grows.'],
  [15.5, 'The corners stick out into moister air, so they grow fastest. They become arms, and the arms branch.'],
  [23.5, 'The second law says that total disorder never falls. So how can something this orderly make itself?'],
  [31, 'Each molecule that joins gives out heat, drawn here in gold. The heat adds slightly more disorder to the air than the water loses.'],
  [40, HINT],
];
/** When the first arms start, when the arms are nearly grown, and when the talk is of heat */
export const ARMS = 15;
export const GROWN_AT = 38;
export const HEAT = 30;

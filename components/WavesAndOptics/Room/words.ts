/** What the opening says, and when. The scene needs it too, to keep up with a visitor who taps ahead. */
export const HINT = 'Drag up or down to move the Sun. Tap the sky to visit a drop there and follow its light.';
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'The last of a storm. The Sun is low behind you, and rain is still falling in front of you.'],
  [7.5, 'Slow it down and look at one drop. It is a ball of water, and it shows the world upside down.'],
  [15.5, 'A thin sheet of sunlight enters the drop. It bends, spreads into colours, reflects off the back and leaves.'],
  [24, 'Wherever sunlight enters, it comes back at most 42° from the way it came. Near that angle the light crowds together.'],
  [32, 'Every drop does this. The ones 42° from the point opposite the Sun send you the bow.'],
  [40, HINT],
];

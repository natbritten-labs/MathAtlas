/** When each part of the opening begins, in seconds */
export const TIMES = { apart: 7.5, cool: 15, meet: 24, wave: 33, over: 42 };

export const INVITE = 'Drag a magnet over the needles. Tap to send out a wave, or tap a vortex.';

export const OPENING: [number, string][] = [
  [0.8, 'A field has a value at every place. Here the value is the direction in which a needle points.'],
  [TIMES.apart, 'Each needle pulls its neighbours into line with it. While the table is hot, they shake too hard to agree.'],
  [TIMES.cool, 'Now it cools. The rule still favours no direction, yet each patch settles on one by chance. This is called symmetry breaking.'],
  [TIMES.meet, 'At a vortex, the needles turn once round a point. It can only vanish by meeting one that turns the other way.'],
  [TIMES.wave, 'Now a gentle push. The longer a ripple, the less it costs. In a quantum field, ripples like this are massless particles, called Goldstone bosons.'],
  [TIMES.over, INVITE],
];

/** What a tap on calm needles says, in turn */
export const ABOUT_WAVES = [
  'Your wave runs outwards. All ripples that are many needles long travel at the same speed.',
  'Turn every needle by the same amount and the energy stays the same. That symmetry is why long ripples cost so little.',
  'This table is a classical model, with no quantum mechanics in it. But its long ripples obey the same rule as a massless particle: twice the length, half the frequency.',
  'In the story of the Higgs, three kinds of ripple like this are taken up by the W and Z particles, which gain their masses.',
  'On an endless flat table, ripples from the slightest warmth would slowly undo the agreement. In three dimensions it can last.',
];

import type { World } from '@/lib/algebraic-topology/winds';

/** When each part of the opening begins, in seconds */
export const TIMES = { stream: 6.2, birth: 13, pairs: 20.5, wild: 26, ring: 32, shape: 38.5, over: 45.5 };

export const INVITE = 'Stroke the world to comb its winds. Drag the dark sky to turn it. Tap a ring of light to count it.';
export const OPENING: [number, string][] = [
  [0.4, 'A world with seas, land and weather. Could the wind blow everywhere on it at the same time?'],
  [TIMES.stream, 'Here the wind streams steadily. It circles two spots, and right in the middle of each the air is still. Each of them counts plus one.'],
  [TIMES.birth, 'Now a whirl forms, and a second still spot comes with it. Winds meet and part there, as on a mountain pass. It counts minus one.'],
  [TIMES.pairs, 'Spots of these two kinds come in pairs and go in pairs. So the sum stays\u00a02.'],
  [TIMES.wild, 'However wild the weather, on a ball the sum is always\u00a02. So at every moment the air is still somewhere.'],
  [TIMES.ring, 'On a world shaped like a ring, the sum is\u00a00. There the wind can blow everywhere at once.'],
  [TIMES.shape, 'So counting still spots tells a ball from a ring. Henri Poincaré proved this for surfaces, and Heinz Hopf for every dimension.'],
  [TIMES.over, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'However the wind blows on a ball, the still spots always add up to\u00a02. On a ring they add up to\u00a00. Stroke a world, or tap a ring of light.';

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** The count, as it stands in the picture of this moment */
export function tally(counts: readonly number[]): [string, string] {
  const sum = signed(counts.reduce((a, b) => a + b, 0));
  if (!counts.length) return [`Sum ${sum}`, 'No still spot. The wind blows everywhere.'];
  const kinds = [...new Set(counts)].sort((a, b) => b - a).map((k) => `${many(counts.filter((c) => c === k).length, 'spot')} of ${k > 0 ? '+' : ''}${signed(k)}`);
  return [`Sum ${sum}`, `${kinds.join(' and ')}, far side included`];
}
export function walking(part: number, turned: number): [string, string] {
  return [`Turned ${turned < -0.005 ? '−' : ''}${Math.abs(turned).toFixed(2)} of a full turn`, part < 1 ? 'The arrow points where the wind blows' : 'Once round, back at the start'];
}
export function walked(count: number): string {
  if (count === 1) return 'On the walk once round, the arrow also turned once, the same way as it walked. So this spot counts plus one.';
  if (count === -1) return 'The arrow walked once round one way and turned once the other way. So this spot counts minus one.';
  return `On the walk once round, the arrow turned ${Math.abs(count) === 2 ? 'twice' : `${Math.abs(count)} times`}${count > 0 ? ', the same way as it walked' : ' the other way'}. So this spot counts ${count > 0 ? 'plus' : 'minus'} ${Math.abs(count) === 2 ? 'two' : Math.abs(count)}.`;
}
export const WALK = 'The weather waits. A small arrow walks once round the spot and turns as the wind does.';
export const COMBED = 'The wind now follows your hand. New still spots come in pairs, so the sum is the same as before.';
export const WINDY = 'Here the wind blows. A ring of light marks each spot where it does not.';
export const AWAY = 'Drag here to turn the world.';

export const CHOSEN: Record<World, string> = {
  ball: 'The ball. Comb it as you like, the sum stays 2, and some spot is always still.',
  ring: 'The ring. Here the sum is 0, and this wind has no still spot at all. Make it wilder, and spots come in equal numbers.',
  two: 'A world with two holes. Here the sum is −2, so even the calmest wind has still spots.',
};
export const LEVELS = [
  'A steady stream, with no whirls at all.',
  'A few whirls. Each comes with a pass, and the sum does not change.',
  'More whirls and as many more passes.',
  'Wild weather. The whirls wander, swell and fade, and the sum stays as it is.',
  'The wildest weather here. Still the same sum.',
];
export const SINGLE = 'This wind has just one still spot, and it counts plus two. Tap it to see why.';
export const THREADS = (on: boolean) => (on ? 'The fine threads run with the wind of this moment.' : 'The threads are gone. The clouds go on drifting with the same wind.');
export const HAND = (combs: boolean) => (combs ? 'Dragging over the world combs its winds now.' : 'Dragging turns the world now, wherever you start.');

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The wind', 'This is wind along the ground, with no up or down, at one moment. It is a made-up wind given by a formula. Nothing here forecasts real weather, which also needs heat, pressure and height.'],
  ['Still spots', 'A still spot is a place where the speed is zero. Near it the wind is light. The middle of a whirl is one sort. Others are places where the wind streams in or out from all sides, and passes, where winds meet and part.'],
  ['The count', 'Walk once round a still spot and watch the wind. The number of full turns it makes is the spot’s count, plus if it turns the way you walk, and minus if it turns the other way. Mathematicians call it the index.'],
  ['How it is found', 'No spot is placed by hand. Each world is cut into several thousand triangles. The turning of the wind is followed along every side, and a triangle round which it makes a full turn holds a still spot. This is done afresh for each new wind.'],
  ['When two spots meet', 'Two spots of opposite kind inside one small triangle cancel, and go uncounted until they are a little apart. Each side is measured once and used for both of its triangles, so no spot is ever lost or counted twice.'],
  ['The theorem', 'For any smooth wind with finitely many still spots, the sum is 2 minus twice the number of holes: 2 for a ball, 0 for a ring, −2 for two holes. Poincaré proved it for surfaces and Hopf for every dimension. Its name is the Poincaré–Hopf theorem.'],
  ['What the sum leaves open', 'A sum of 0 allows a wind without still spots, but does not force one. Whirls and passes can live on a ring too, in equal numbers.'],
  ['The clouds', 'The clouds are carried by the very wind that is counted, and that is where their curls come from. They are also slowly renewed, and stormy places get more of them. Their height, the depth of the air, and the speed of it all are far greater than on a real planet.'],
  ['The worlds', 'The seas and lands are invented. No planet shaped like a ring is known.'],
];

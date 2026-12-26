export interface ChaosPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const CHAOS_PAGES: ChaosPageInfo[] = [
  { slug: 'exact-but-unpredictable', title: 'Exact but Unpredictable', shortTitle: 'Unpredictable', description: 'Type three digits instead of six, as Edward Lorenz did, and lose the weather. Then put six suspects through three tests to see what counts as chaos', demoCount: 3 },
  { slug: 'the-double-pendulum', title: 'A Million Pendulums', shortTitle: 'Pendulums', description: 'Let go of a million double pendulums at once and pick any one of them. Check the equations against a real pendulum, and one kind of arithmetic against another', demoCount: 3 },
  { slug: 'the-shape-of-motion', title: 'The Shape of Motion', shortTitle: 'Shape of Motion', description: 'Build flows out of whirlpools and springs, draw a path that may never cross itself, and find out why chaos needs a third dimension', demoCount: 3 },
  { slug: 'tipping-points', title: 'Tipping Points', shortTitle: 'Tipping Points', description: 'Dim the Sun until the Earth freezes over, push a lake to the edge and listen for warnings, and make a nerve cell fire', demoCount: 3 },
  { slug: 'how-chaotic-is-it', title: 'How Chaotic Is It?', shortTitle: 'How Chaotic?', description: 'Stretch a ball of starts into a thread, type a word and see its fractal, and find out what ten times better measurements buy', demoCount: 3 },
  { slug: 'forecasting-the-weather', title: 'Fifty Tomorrows', shortTitle: 'Weather', description: 'Run fifty forecasts at once, place weather stations to keep them on track, judge a year of real forecasts, and flap a butterfly’s wings over a whole planet', demoCount: 4 },
  { slug: 'stretch-and-fold', title: 'Stretch and Fold', shortTitle: 'Stretch & Fold', description: 'Knead a picture until it is gone and get it back, spell any word with an orbit of Smale’s horseshoe, and ask which words Hénon’s map can say', demoCount: 3 },
  { slug: 'poincares-discovery', title: 'Poincaré’s Discovery', shortTitle: 'Poincaré', description: 'Draw the tangle that Poincaré would not draw, measure the mistake that cost him his prize money, and type numbers for a speck of dust to act out', demoCount: 3 },
  { slug: 'order-inside-chaos', title: 'Order Inside Chaos', shortTitle: 'Order Inside', description: 'Zoom into islands within a chaotic sea, find the last curve to break, and watch a cloud leak away once it has', demoCount: 3 },
  { slug: 'the-solar-system', title: 'Is the Solar System Stable?', shortTitle: 'Solar System', description: 'Watch Jupiter clear a gap in the asteroid belt, make the planets heavier until they collide, and draw one of 2,501 futures for Mercury', demoCount: 3 },
  { slug: 'routes-to-chaos', title: 'Roads to Chaos', shortTitle: 'Roads to Chaos', description: 'Hear a tone sink octave by octave into noise, time the calm spells between bursts, and lock two rhythms together', demoCount: 3 },
  { slug: 'hidden-in-the-data', title: 'Hidden in the Data', shortTitle: 'Hidden Shapes', description: 'Rebuild a real chaotic circuit from a single wire, tell chaos from noise, and measure how chaotic it is from the recording alone', demoCount: 3 },
  { slug: 'what-stays-predictable', title: 'What Stays Predictable', shortTitle: 'Predictable', description: 'Lose the weather and keep the climate, draw a rule and foretell its long run, and find the true path beside a wrong one', demoCount: 3 },
  { slug: 'taming-chaos', title: 'Taming Chaos', shortTitle: 'Taming', description: 'Hold a chaotic orbit still with tiny nudges, hide a message in chaos and see it read by someone without the key, and steer by almost nothing', demoCount: 3 },
  { slug: 'falling-into-step', title: 'Falling into Step', shortTitle: 'In Step', description: 'Bring a field of fireflies into time, find the moment when a crowd begins to agree, and split a ring into order and disorder', demoCount: 3 },
  { slug: 'mixing', title: 'Mixing by Stirring', shortTitle: 'Mixing', description: 'Stir dye with two rods, take your own strokes back, and braid three rods so that no fluid can escape being stretched', demoCount: 3 },
  { slug: 'machines-that-learn-chaos', title: 'Machines That Learn Chaos', shortTitle: 'Learning', description: 'Teach a small network to foretell Lorenz’s equations and a real circuit, then have the equations themselves read out of noisy data', demoCount: 3 },
  { slug: 'what-we-dont-know', title: 'What We Don’t Know', shortTitle: 'Open Questions', description: 'Compare what computers see with what has been proved, hunt for calm windows beside Hénon’s famous numbers, and see what was claimed in 2026', demoCount: 2 },
];

export function getChaosPageInfo(slug: string): ChaosPageInfo | undefined {
  return CHAOS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousChaosPage(currentSlug: string): ChaosPageInfo | null {
  const index = CHAOS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? CHAOS_PAGES[index - 1] : null;
}

export function getNextChaosPage(currentSlug: string): ChaosPageInfo | null {
  const index = CHAOS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < CHAOS_PAGES.length - 1 ? CHAOS_PAGES[index + 1] : null;
}

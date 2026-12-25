/**
 * Lessons of the Cosmology module, in order. demoCount is checked against the demos on each page
 * by __tests__/cosmology/lessons.test.ts.
 */
interface CosmologyPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const COSMOLOGY_PAGES: CosmologyPageInfo[] = [
  { slug: 'looking-back-in-time', title: 'Looking Back in Time', shortTitle: 'Looking Back', description: 'Fly from the Moon to the edge of the visible universe, and see each stop as it was when its light left', demoCount: 3 },
  { slug: 'the-expanding-universe', title: 'The Expansion of Space', shortTitle: 'Expansion', description: 'Put yourself in any galaxy, read a redshift, and retrace Hubble’s line of 1929', demoCount: 4 },
  { slug: 'the-distance-ladder', title: 'The Distance Ladder', shortTitle: 'Distance Ladder', description: 'Climb from the width of Earth’s orbit to distant supernovae, and watch the errors climb too', demoCount: 3 },
  { slug: 'building-a-universe', title: 'Building a Universe', shortTitle: 'Build One', description: 'Mix matter, light and dark energy, and get a bang, a bounce, a crunch or a rip', demoCount: 3 },
  { slug: 'how-old-and-how-big', title: 'How Old and How Big', shortTitle: 'Age and Size', description: 'Four honest answers to “how far away is it?”, and the horizons that limit what we can see and reach', demoCount: 3 },
  { slug: 'dark-matter', title: 'Dark Matter', shortTitle: 'Dark Matter', description: 'Weigh real galaxies and clusters, and find that most of the mass is missing from the picture', demoCount: 3 },
  { slug: 'the-first-three-minutes', title: 'The First Three Minutes', shortTitle: 'Three Minutes', description: 'Run the nuclear reactions that made the first helium, and check them against the sky', demoCount: 3 },
  { slug: 'the-afterglow', title: 'The Afterglow', shortTitle: 'Afterglow', description: 'Turn the whole microwave sky in your hands, and cook it again with other ingredients', demoCount: 3 },
  { slug: 'sound-waves-in-the-sky', title: 'Sound Waves in the Sky', shortTitle: 'Sound Waves', description: 'Play the young universe one note at a time, and tune a recipe to Planck’s measurements', demoCount: 3 },
  { slug: 'a-ruler-in-the-sky', title: 'A Ruler in the Sky', shortTitle: 'Cosmic Ruler', description: 'Drop a ripple into the early universe and find it again in a million galaxies', demoCount: 3 },
  { slug: 'the-cosmic-web', title: 'The Cosmic Web', shortTitle: 'Cosmic Web', description: 'Grow galaxies’ scaffolding from faint ripples, in two dimensions and three', demoCount: 3 },
  { slug: 'dark-energy', title: 'Dark Energy', shortTitle: 'Dark Energy', description: 'Set a random walk loose on real supernovae and see what it says the universe is made of', demoCount: 3 },
  { slug: 'is-dark-energy-changing', title: 'Is Dark Energy Changing?', shortTitle: 'Changing?', description: 'Weigh the evidence of 2025 and 2026, then try to explain it away', demoCount: 3 },
  { slug: 'the-hubble-tension', title: 'The Hubble Tension', shortTitle: 'Hubble Tension', description: 'Two ways to measure one number, two answers, and what it would take to reconcile them', demoCount: 3 },
  { slug: 'inflation', title: 'Inflation', shortTitle: 'Inflation', description: 'What a burst of growth in the first instant would explain, what it predicts, and what is untested', demoCount: 3 },
  { slug: 'the-far-future', title: 'The Far Future', shortTitle: 'Far Future', description: 'Watch other galaxies slip over the horizon, one by one, and compare the ways it could all end', demoCount: 3 },
  { slug: 'what-we-dont-know', title: 'What We Don’t Know', shortTitle: 'Unknowns', description: 'Too little lithium, neutrinos too light, galaxies too early: loose threads in a good story', demoCount: 3 },
];

export function getCosmologyPageInfo(slug: string): CosmologyPageInfo | undefined {
  return COSMOLOGY_PAGES.find((page) => page.slug === slug);
}
export function getPreviousCosmologyPage(slug: string): CosmologyPageInfo | undefined {
  const index = COSMOLOGY_PAGES.findIndex((page) => page.slug === slug);
  return index > 0 ? COSMOLOGY_PAGES[index - 1] : undefined;
}
export function getNextCosmologyPage(slug: string): CosmologyPageInfo | undefined {
  const index = COSMOLOGY_PAGES.findIndex((page) => page.slug === slug);
  return index >= 0 ? COSMOLOGY_PAGES[index + 1] : undefined;
}

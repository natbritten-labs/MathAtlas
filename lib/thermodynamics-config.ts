/**
 * Thermodynamics Module Configuration
 * Defines the structure and navigation for the Thermodynamics pages
 *
 * A fundamentals module: heat, work, entropy and temperature, derived from
 * the motion of many particles. Every demo simulates the particles, or counts
 * their arrangements, and measures the law instead of stating it.
 */

interface ThermoPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const THERMO_PAGES: ThermoPageInfo[] = [
  {
    slug: 'a-gas-in-a-box',
    title: 'A Gas in a Box',
    shortTitle: 'Gas in a Box',
    description:
      'Heat is motion. Fill a box with bouncing particles, measure the pressure they make and the temperature they share, and watch a bell curve of speeds appear from nothing but collisions',
    demoCount: 3,
  },
  {
    slug: 'heat-and-work',
    title: 'Heat and Work',
    shortTitle: 'Heat and Work',
    description:
      'There are two ways to give a gas energy: warm it or squeeze it. Push a piston, read the work as an area, and find that the total of heat and work is all that counts',
    demoCount: 3,
  },
  {
    slug: 'engines',
    title: 'Engines',
    shortTitle: 'Engines',
    description:
      'Turn heat into motion with a piston and two temperatures. Drive a cycle by hand, try to beat the limit Carnot found in 1824, then run it backwards as a refrigerator',
    demoCount: 3,
  },
  {
    slug: 'counting-arrangements',
    title: 'Counting Arrangements',
    shortTitle: 'Arrangements',
    description:
      'Why does heat spread out? Because there are more ways for it to be spread. Share energy between two blocks, count every arrangement, and watch the likely become the certain',
    demoCount: 3,
  },
  {
    slug: 'the-second-law',
    title: 'Temperature and the Second Law',
    shortTitle: 'Second Law',
    description:
      'Entropy is the logarithm of the number of arrangements, and temperature is what its slope is called. Mix, stir and let heat flow, and follow a number that only goes up',
    demoCount: 3,
  },
  {
    slug: 'the-arrow-of-time',
    title: 'The Arrow of Time',
    shortTitle: 'Arrow of Time',
    description:
      'Every collision runs equally well backwards, yet eggs never unbreak. Reverse the velocity of every particle and watch a gas unmix, then see how little it takes to spoil the trick',
    demoCount: 3,
  },
  {
    slug: 'maxwells-demon',
    title: 'Maxwell’s Demon',
    shortTitle: 'Maxwell’s Demon',
    description:
      'A small being guarding a door could sort hot from cold for nothing. Run the door yourself, build an engine powered by one bit, and find the price: forgetting',
    demoCount: 3,
  },
  {
    slug: 'the-boltzmann-distribution',
    title: 'The Boltzmann Distribution',
    shortTitle: 'Boltzmann',
    description:
      'One formula says how likely any state is at any temperature. Find it by letting a small system borrow energy from a large one, then use it to weigh atoms, predict air pressure and freeze out heat capacity',
    demoCount: 3,
  },
  {
    slug: 'random-motion',
    title: 'Random Motion',
    shortTitle: 'Random Motion',
    description:
      'A grain of dust in water never stops jiggling, because the water never does. Follow Brownian motion, measure the size of atoms with it, and link friction to fluctuation',
    demoCount: 3,
  },
  {
    slug: 'free-energy',
    title: 'Free Energy',
    shortTitle: 'Free Energy',
    description:
      'At constant temperature nature does not seek the lowest energy or the greatest entropy but a compromise. Stretch a rubber band, fold a chain, balance a reaction and pull on a molecule too fast',
    demoCount: 3,
  },
  {
    slug: 'phase-changes',
    title: 'Phase Changes',
    shortTitle: 'Phase Changes',
    description:
      'Cool a gas of sticky particles and it becomes a liquid, then a crystal. Boil, freeze and superheat it, trace the line where two phases balance, and walk round the critical point',
    demoCount: 3,
  },
  {
    slug: 'the-ising-model',
    title: 'The Ising Model',
    shortTitle: 'Ising Model',
    description:
      'A grid of tiny magnets, each preferring to agree with its neighbours. Cool it until it makes up its mind, find the temperature where it does, and see why one dimension is not enough',
    demoCount: 3,
  },
  {
    slug: 'critical-points',
    title: 'Critical Points and Universality',
    shortTitle: 'Universality',
    description:
      'At its critical point a magnet, a fluid and a forest fire look alike. Zoom out on fluctuations of every size, measure the exponents, and find different systems sharing the same numbers',
    demoCount: 3,
  },
  {
    slug: 'quantum-gases',
    title: 'Quantum Gases',
    shortTitle: 'Quantum Gases',
    description:
      'Classical physics predicts that an oven should glow with infinite light. Count identical particles the way nature does, and find the colour of hot things, the stiffness of metals and the coldest matter there is',
    demoCount: 3,
  },
];

export function getThermoPageInfo(slug: string): ThermoPageInfo | undefined {
  return THERMO_PAGES.find((page) => page.slug === slug);
}

export function getNextThermoPage(currentSlug: string): ThermoPageInfo | undefined {
  const currentIndex = THERMO_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === THERMO_PAGES.length - 1) return undefined;
  return THERMO_PAGES[currentIndex + 1];
}

export function getPreviousThermoPage(currentSlug: string): ThermoPageInfo | undefined {
  const currentIndex = THERMO_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return THERMO_PAGES[currentIndex - 1];
}

export function getTotalThermoDemos(): number {
  return THERMO_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}

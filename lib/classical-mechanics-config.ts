/**
 * Classical Mechanics Module Configuration
 * Defines the structure and navigation for the Classical Mechanics pages
 *
 * A fundamentals module: how things move and why, from position and velocity
 * through Newton's laws, energy, momentum, rotation, oscillation and orbits to
 * the Lagrangian and Hamiltonian formulations and chaos. Every demo is a
 * simulation the reader runs, with the conserved quantities shown alongside.
 */

interface MechanicsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const MECHANICS_PAGES: MechanicsPageInfo[] = [
  {
    slug: 'describing-motion',
    title: 'Describing Motion',
    shortTitle: 'Motion',
    description:
      'Position, velocity and acceleration are three views of one motion. Draw a journey and read its graphs, launch a projectile and see why its two directions never talk to each other',
    demoCount: 3,
  },
  {
    slug: 'force-and-newtons-laws',
    title: 'Force and Newton’s Laws',
    shortTitle: 'Newton’s Laws',
    description:
      'Forces do not cause motion; they change it. Push blocks, tilt ramps and hang weights to see three short laws account for everything that moves',
    demoCount: 3,
  },
  {
    slug: 'work-and-energy',
    title: 'Work and Energy',
    shortTitle: 'Energy',
    description:
      'Energy is a number that stays the same while everything else changes. Build a track, watch kinetic and potential energy trade places, and read a whole motion off the shape of a hill',
    demoCount: 3,
  },
  {
    slug: 'momentum-and-collisions',
    title: 'Momentum and Collisions',
    shortTitle: 'Momentum',
    description:
      'In every collision something is handed over and nothing is lost. Crash carts together, find the point that never notices, and fly a rocket by throwing mass away',
    demoCount: 3,
  },
  {
    slug: 'rotation',
    title: 'Rotation and Angular Momentum',
    shortTitle: 'Rotation',
    description:
      'Turning has its own force, its own mass and its own conserved quantity. Balance a lever, race shapes down a ramp and pull in your arms to spin faster',
    demoCount: 3,
  },
  {
    slug: 'oscillations',
    title: 'Oscillations and Resonance',
    shortTitle: 'Oscillations',
    description:
      'Anything near a stable balance point swings like a spring. Time a pendulum, damp it, drive it at its own frequency and couple two together to find their normal modes',
    demoCount: 3,
  },
  {
    slug: 'gravity-and-orbits',
    title: 'Gravity and Orbits',
    shortTitle: 'Orbits',
    description:
      'One inverse-square force gives every ellipse, parabola and hyperbola in the sky. Throw a moon, check Kepler’s three laws by measurement and plan a transfer to Mars',
    demoCount: 3,
  },
  {
    slug: 'moving-frames',
    title: 'Moving and Spinning Frames',
    shortTitle: 'Frames',
    description:
      'The laws look the same from a train at steady speed and different from a roundabout. Step onto a spinning platform to meet the centrifugal and Coriolis forces, and watch the Earth turn under a pendulum',
    demoCount: 3,
  },
  {
    slug: 'spinning-bodies',
    title: 'Spinning Bodies',
    shortTitle: 'Rigid Bodies',
    description:
      'A thrown book will not spin steadily about its middle axis, and a tilted top refuses to fall. Compute the tumbling of a rigid body and the slow circling of a gyroscope',
    demoCount: 3,
  },
  {
    slug: 'least-action',
    title: 'The Principle of Least Action',
    shortTitle: 'Least Action',
    description:
      'Of all the ways to get from here to there, nature takes the path that makes one number stationary. Bend a path by hand to find it, then let the same idea produce equations of motion in any coordinates',
    demoCount: 3,
  },
  {
    slug: 'symmetry-and-conservation',
    title: 'Symmetry and Conservation',
    shortTitle: 'Noether',
    description:
      'Every conservation law is a symmetry in disguise. Shift, turn and delay a system, and watch momentum, angular momentum and energy survive exactly when the laws do not notice',
    demoCount: 3,
  },
  {
    slug: 'phase-space',
    title: 'Phase Space and Hamilton’s Equations',
    shortTitle: 'Phase Space',
    description:
      'Plot position against momentum and a whole motion becomes one curve. Follow a blob of possible states as it stretches without ever changing area, and see why some computer simulations stay honest for ever',
    demoCount: 3,
  },
  {
    slug: 'chaos',
    title: 'Chaos',
    shortTitle: 'Chaos',
    description:
      'Perfectly lawful motion can still be unpredictable. Release two double pendulums a hair apart, slice a trajectory to see order and chaos side by side, and measure how fast a forecast is lost',
    demoCount: 3,
  },
  {
    slug: 'where-it-ends',
    title: 'Where Classical Mechanics Ends',
    shortTitle: 'The Limits',
    description:
      'Newton’s laws fail for the very fast, the very small and the very heavy, and still fly spacecraft across the solar system. Find where the errors become visible and how the newer theories reduce to the old one',
    demoCount: 3,
  },
];

export function getMechanicsPageInfo(slug: string): MechanicsPageInfo | undefined {
  return MECHANICS_PAGES.find((page) => page.slug === slug);
}

export function getNextMechanicsPage(currentSlug: string): MechanicsPageInfo | undefined {
  const currentIndex = MECHANICS_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === MECHANICS_PAGES.length - 1) return undefined;
  return MECHANICS_PAGES[currentIndex + 1];
}

export function getPreviousMechanicsPage(currentSlug: string): MechanicsPageInfo | undefined {
  const currentIndex = MECHANICS_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return MECHANICS_PAGES[currentIndex - 1];
}

export function getTotalMechanicsDemos(): number {
  return MECHANICS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}

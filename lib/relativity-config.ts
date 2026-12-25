/**
 * Lessons of the Relativity module, in order. demoCount is checked against the demos on each page
 * by __tests__/relativity/lessons.test.ts.
 */
interface RelativityPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RELATIVITY_PAGES: RelativityPageInfo[] = [
  { slug: 'speed-of-light', title: 'The Speed of Light', shortTitle: 'Speed of Light', description: 'Turn Michelson and Morley’s stone, race light clocks, and launch ships from ships without ever catching a flash', demoCount: 3 },
  { slug: 'lorentz', title: 'Lorentz Transformations', shortTitle: 'Lorentz', description: 'Work out the change of frame for yourself, then watch one train ride from two points of view at once', demoCount: 4 },
  { slug: 'spacetime-diagrams', title: 'Spacetime Diagrams', shortTitle: 'Diagrams', description: 'Draw lives as lines, drag the whole picture into another frame, and see what can cause what', demoCount: 3 },
  { slug: 'time-and-the-twins', title: 'Time and the Twins', shortTitle: 'The Twins', description: 'Plan a journey, compare the clocks, and fly to another galaxy within a lifetime', demoCount: 4 },
  { slug: 'paradoxes', title: 'Paradoxes', shortTitle: 'Paradoxes', description: 'A ladder too long for its barn, a telegraph into the past, and a spot of light that outruns light', demoCount: 3 },
  { slug: 'seeing-at-high-speed', title: 'Seeing at High Speed', shortTitle: 'Seeing', description: 'Fly down a street near the speed of light, and find out why nothing looks squashed', demoCount: 3 },
  { slug: 'energy-and-momentum', title: 'Energy and Momentum', shortTitle: 'E = mc²', description: 'Smash particles together, make new ones, and find the Z boson in real collisions', demoCount: 3 },
  { slug: 'rotating-frames-and-acceleration', title: 'Acceleration and Rotation', shortTitle: 'Acceleration', description: 'A horizon behind every rocket, a string that must snap, and a ring that tells you it is turning', demoCount: 3 },
  { slug: 'equivalence-principle', title: 'The Equivalence Principle', shortTitle: 'Equivalence', description: 'Falling is floating: tell a planet from a rocket if you can, and weigh light with a moving gamma-ray source', demoCount: 3 },
  { slug: 'curved-spacetime', title: 'Curved Spacetime', shortTitle: 'Curvature', description: 'Write any metric and see its rulers, light cones and curvature; and why the rubber sheet misleads', demoCount: 3 },
  { slug: 'geodesics', title: 'Geodesics and Orbits', shortTitle: 'Geodesics', description: 'The straightest path there is, from ants on a hill to Mercury’s missing 43 arcseconds', demoCount: 3 },
  { slug: 'gravity-bends-light', title: 'Gravity Bends Light', shortTitle: 'Bending Light', description: 'Hold a galaxy up to the sky as a lens, re-measure the eclipse of 1919, and find a planet by its shadow in brightness', demoCount: 3 },
  { slug: 'tests-of-relativity', title: 'Tests of Relativity', shortTitle: 'Tests', description: 'Atomic clocks on airliners, muons in the rain, radar past the Sun and the clocks in every phone', demoCount: 5 },
  { slug: 'einstein-equations', title: 'Einstein’s Equations', shortTitle: 'Einstein Eqs', description: 'What a ball of dust says about matter, what a warp drive would cost, and how hard a star can be squeezed', demoCount: 3 },
  { slug: 'gravitational-waves', title: 'Gravitational Waves', shortTitle: 'Grav Waves', description: 'Shake masses, stretch a detector, and dig the clearest signal ever recorded out of its noise', demoCount: 4 },
  { slug: 'cosmology', title: 'The Expanding Universe', shortTitle: 'Cosmology', description: 'Build a universe, trace its oldest light, and weigh the evidence that dark energy is changing', demoCount: 4 },
];

export function getRelativityPageInfo(slug: string): RelativityPageInfo | undefined {
  return RELATIVITY_PAGES.find((page) => page.slug === slug);
}
export function getPreviousRelativityPage(slug: string): RelativityPageInfo | undefined {
  const index = RELATIVITY_PAGES.findIndex((page) => page.slug === slug);
  return index > 0 ? RELATIVITY_PAGES[index - 1] : undefined;
}
export function getNextRelativityPage(slug: string): RelativityPageInfo | undefined {
  const index = RELATIVITY_PAGES.findIndex((page) => page.slug === slug);
  return index >= 0 ? RELATIVITY_PAGES[index + 1] : undefined;
}

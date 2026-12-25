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
  { slug: 'speed-of-light', title: 'The Speed of Light', shortTitle: 'Speed of Light', description: 'Turn Michelson and Morley’s stone and race clocks made of light', demoCount: 3 },
  { slug: 'lorentz', title: 'Lorentz Transformations', shortTitle: 'Lorentz', description: 'Work out the change of frame, then ride one train from two points of view', demoCount: 4 },
  { slug: 'spacetime-diagrams', title: 'Spacetime Diagrams', shortTitle: 'Diagrams', description: 'Draw lives as lines, change frame, and see what can cause what', demoCount: 3 },
  { slug: 'time-and-the-twins', title: 'Time and the Twins', shortTitle: 'The Twins', description: 'Plan a journey, compare the clocks, and fly to another galaxy within a lifetime', demoCount: 4 },
  { slug: 'paradoxes', title: 'Paradoxes', shortTitle: 'Paradoxes', description: 'A ladder too long for its barn, and a telegraph into the past', demoCount: 3 },
  { slug: 'seeing-at-high-speed', title: 'Seeing at High Speed', shortTitle: 'Seeing', description: 'Fly down a street near the speed of light, and find out why nothing looks squashed', demoCount: 3 },
  { slug: 'energy-and-momentum', title: 'Energy and Momentum', shortTitle: 'E = mc²', description: 'Smash particles together, make new ones, and find the Z boson in real collisions', demoCount: 3 },
  { slug: 'rotating-frames-and-acceleration', title: 'Acceleration and Rotation', shortTitle: 'Acceleration', description: 'A horizon behind every rocket, and a string that must snap', demoCount: 3 },
  { slug: 'equivalence-principle', title: 'The Equivalence Principle', shortTitle: 'Equivalence', description: 'Tell a planet from a rocket if you can, and weigh light itself', demoCount: 3 },
  { slug: 'curved-spacetime', title: 'Curved Spacetime', shortTitle: 'Curvature', description: 'Write any metric, see its curvature, and retire the rubber sheet', demoCount: 3 },
  { slug: 'geodesics', title: 'Geodesics and Orbits', shortTitle: 'Geodesics', description: 'The straightest path there is, from ants on a hill to Mercury’s missing 43 arcseconds', demoCount: 3 },
  { slug: 'gravity-bends-light', title: 'Gravity Bends Light', shortTitle: 'Bending Light', description: 'Use a galaxy as a lens and re-measure the eclipse of 1919', demoCount: 3 },
  { slug: 'tests-of-relativity', title: 'Tests of Relativity', shortTitle: 'Tests', description: 'Clocks on airliners, muons in the rain, radar past the Sun, and GPS', demoCount: 5 },
  { slug: 'einstein-equations', title: 'Einstein’s Equations', shortTitle: 'Einstein Eqs', description: 'What a ball of dust says about matter, and what a warp drive costs', demoCount: 3 },
  { slug: 'gravitational-waves', title: 'Gravitational Waves', shortTitle: 'Grav Waves', description: 'Shake masses and dig the clearest signal on record out of its noise', demoCount: 4 },
  { slug: 'cosmology', title: 'The Expanding Universe', shortTitle: 'Cosmology', description: 'Build a universe and weigh the evidence that dark energy changes', demoCount: 4 },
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

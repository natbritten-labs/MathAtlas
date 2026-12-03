/**
 * Geometry and Trigonometry Module Configuration
 * Defines the structure and navigation for the Geometry and Trigonometry pages
 *
 * A fundamentals module: the plane geometry of Euclid and the trigonometry
 * built on it, as figures the reader drags. Every theorem is shown holding
 * while the figure moves, and every number is measured off the picture
 * beside the formula that predicts it.
 */

interface GeometryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GEOMETRY_PAGES: GeometryPageInfo[] = [
  {
    slug: 'constructions',
    title: 'Straightedge and Compass',
    shortTitle: 'Constructions',
    description:
      'Euclid built geometry from two tools. Construct triangles, bisectors and hexagons step by step, watch four triangle centres line up, and meet the three problems the tools cannot solve',
    demoCount: 3,
  },
  {
    slug: 'congruence-and-similarity',
    title: 'Congruence and Similarity',
    shortTitle: 'Similarity',
    description:
      'When are two triangles the same? Find which three facts pin a triangle down and which do not, then scale a figure and watch lengths, areas and volumes grow at different rates',
    demoCount: 3,
  },
  {
    slug: 'pythagoras',
    title: 'Pythagoras’ Theorem',
    shortTitle: 'Pythagoras',
    description:
      'The most proved theorem in mathematics. Slide the pieces of five different proofs, find the triples a Babylonian scribe listed nearly four thousand years ago, and turn the theorem into a ruler for the plane',
    demoCount: 3,
  },
  {
    slug: 'circles',
    title: 'Circles',
    shortTitle: 'Circles',
    description:
      'Drag a point round a circle and an angle refuses to change. Explore inscribed angles, tangents and chords, then trap π between polygons the way Archimedes did',
    demoCount: 3,
  },
  {
    slug: 'area',
    title: 'Area',
    shortTitle: 'Area',
    description:
      'Area is what survives cutting and rearranging. Turn parallelograms into rectangles, find any polygon’s area from its corners, slide a stack of slices without changing its size, and unroll a circle',
    demoCount: 3,
  },
  {
    slug: 'the-unit-circle',
    title: 'The Unit Circle',
    shortTitle: 'Unit Circle',
    description:
      'Sine and cosine are the coordinates of a point going round a circle. Measure angles in radians by wrapping the radius round the edge, and find exact values hidden in two special triangles',
    demoCount: 3,
  },
  {
    slug: 'sine-waves',
    title: 'Sine Waves',
    shortTitle: 'Sine Waves',
    description:
      'Unroll the circle and a wave appears. Stretch, shift and add sine curves, follow a wheel, a spring and the tides, and find a wave in anything that goes round',
    demoCount: 3,
  },
  {
    slug: 'trigonometric-identities',
    title: 'Trigonometric Identities',
    shortTitle: 'Identities',
    description:
      'Every identity is a picture. See sin² + cos² = 1 as Pythagoras, prove the angle-addition formulas with a rectangle, and watch two notes beat',
    demoCount: 3,
  },
  {
    slug: 'solving-triangles',
    title: 'Solving Triangles',
    shortTitle: 'Solving Triangles',
    description:
      'Three facts determine a triangle; trigonometry finds the rest. Drag triangles to see the law of sines and the law of cosines at work, and find when one set of facts allows two triangles',
    demoCount: 3,
  },
  {
    slug: 'measuring-the-world',
    title: 'Measuring the World',
    shortTitle: 'Measuring',
    description:
      'Angles reach where tape measures cannot. Find the height of a tower from the ground, the size of the Earth from a shadow, and positions from intersecting circles',
    demoCount: 3,
  },
  {
    slug: 'coordinates-and-vectors',
    title: 'Coordinates and Vectors',
    shortTitle: 'Coordinates',
    description:
      'Descartes turned geometry into algebra. Put a grid under a figure, prove theorems by calculation, and add arrows to find the dot product hiding the cosine',
    demoCount: 3,
  },
  {
    slug: 'conic-sections',
    title: 'Conic Sections',
    shortTitle: 'Conics',
    description:
      'Slice a cone and four curves fall out. Draw an ellipse with a loop of string, bounce light off a parabola, and see one number, the eccentricity, turn each curve into the next',
    demoCount: 3,
  },
  {
    slug: 'transformations',
    title: 'Transformations and Symmetry',
    shortTitle: 'Transformations',
    description:
      'Slide, turn, flip. Combine mirror reflections to make every rigid motion of the plane, find the symmetries of a shape, and enlarge figures from a point',
    demoCount: 3,
  },
  {
    slug: 'the-parallel-postulate',
    title: 'The Parallel Postulate',
    shortTitle: 'Parallels',
    description:
      'One of Euclid’s assumptions troubled mathematicians for two thousand years. See what it decides, from the angles of a triangle to the existence of rectangles, then draw triangles on a globe, where it fails',
    demoCount: 3,
  },
];

export function getGeometryPageInfo(slug: string): GeometryPageInfo | undefined {
  return GEOMETRY_PAGES.find((page) => page.slug === slug);
}

export function getNextGeometryPage(currentSlug: string): GeometryPageInfo | undefined {
  const currentIndex = GEOMETRY_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === GEOMETRY_PAGES.length - 1) return undefined;
  return GEOMETRY_PAGES[currentIndex + 1];
}

export function getPreviousGeometryPage(currentSlug: string): GeometryPageInfo | undefined {
  const currentIndex = GEOMETRY_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return GEOMETRY_PAGES[currentIndex - 1];
}

export function getTotalGeometryDemos(): number {
  return GEOMETRY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}

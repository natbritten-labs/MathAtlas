export interface AlgebraicTopologyPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const ALGEBRAIC_TOPOLOGY_PAGES: AlgebraicTopologyPageInfo[] = [
  { slug: 'arithmetic-that-sees-holes', title: 'Arithmetic That Sees Holes', shortTitle: 'Seeing Holes', description: 'Carve any shape and have its holes found and ringed, count holes with helpers who see four squares each, and crush a mesh without losing one', demoCount: 3 },
  { slug: 'building-spaces', title: 'Building Spaces', shortTitle: 'Building Spaces', description: 'Build a space from dots, edges, triangles and solids, wind a disc round a circle several times, and count things you cannot tell apart', demoCount: 3 },
  { slug: 'gluing-groups', title: 'Gluing Groups', shortTitle: 'Gluing Groups', description: 'Read a word from any walk in a network, glue discs along words and see which group is left, and push a punctured surface back to its rim', demoCount: 3 },
  { slug: 'covering-spaces', title: 'Covering Spaces', shortTitle: 'Coverings', description: 'Wire the sheets of a covering and move a point on all of them at once, meet every covering with a given number of sheets, and lay one surface over another', demoCount: 3 },
  { slug: 'the-universal-cover', title: 'The Universal Cover', shortTitle: 'Universal Cover', description: 'Lift loops from a torus to the plane, walk in an endless tree, and drag yourself over hyperbolic octagons above a surface with two handles', demoCount: 3 },
  { slug: 'chain-complexes', title: 'The Boundary Operator', shortTitle: 'Boundary', description: 'Paint triangles and see their rims cancel, balance the flow in a network of pipes, and reduce a matrix until only the holes are left', demoCount: 3 },
  { slug: 'homology', title: 'Homology', shortTitle: 'Homology', description: 'See the patch that lies between two loops, slice a surface into curves that add to zero, and compute the holes of products and suspensions', demoCount: 3 },
  { slug: 'going-round-twice', title: 'Going Round Twice', shortTitle: 'Torsion', description: 'Pull tight a loop that will not shrink until it is doubled, take two twists out of a belt, and look for the seam of a one-sided surface', demoCount: 3 },
  { slug: 'cut-and-compute', title: 'Cut and Compute', shortTitle: 'Cut and Compute', description: 'Saw a surface in two and add its holes up again, glue pieces along their rims, and count the regions of any scribble', demoCount: 3 },
  { slug: 'maps-have-degrees', title: 'Maps Have Degrees', shortTitle: 'Degree', description: 'Comb the hair on a ball, a torus and a two-handled surface, wrap a ball round a ball, and count the points of a surface that face your way', demoCount: 3 },
  { slug: 'fixed-points-by-counting', title: 'Fixed Points by Counting', shortTitle: 'Fixed Points', description: 'Try to move every point of a torus, compare traces on cells and on holes, and predict the points of a curve over finite fields', demoCount: 3 },
  { slug: 'cohomology', title: 'Cohomology', shortTitle: 'Cohomology', description: 'Build impossible figures from cubes and measure by how much they fail, colour a sheet with holes, and see where a twist goes', demoCount: 3 },
  { slug: 'products-and-duality', title: 'Products and Duality', shortTitle: 'Products', description: 'Tell a torus from its double in homology by crossing curves, multiply rules triangle by triangle, and swap corners for faces', demoCount: 3 },
  { slug: 'flooding-a-landscape', title: 'Flooding a Landscape', shortTitle: 'Morse Theory', description: 'Sculpt a surface and flood it, follow the lines of steepest fall between pits, passes and peaks, and shrink every level curve to a point', demoCount: 3 },
  { slug: 'higher-homotopy', title: 'Higher Homotopy', shortTitle: 'Higher Homotopy', description: 'Draw on a ball and hold what lies over it in the three-sphere, let two maps change places, and turn a sweep over a ball into a number', demoCount: 3 },
  { slug: 'homotopy-groups-of-spheres', title: 'Homotopy Groups of Spheres', shortTitle: 'Groups of Spheres', description: 'Walk the skyline of the known groups, link and twist ribbons that stand for maps, and comb the three-sphere in three directions at once', demoCount: 3 },
  { slug: 'applications', title: 'Applications', shortTitle: 'Applications', description: 'Paint weather with two matching places on opposite sides of a globe, share a necklace fairly, steer a robot arm, and let two carts change places', demoCount: 4 },
];

export function getAlgebraicTopologyPageInfo(slug: string): AlgebraicTopologyPageInfo | undefined {
  return ALGEBRAIC_TOPOLOGY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousAlgebraicTopologyPage(currentSlug: string): AlgebraicTopologyPageInfo | null {
  const index = ALGEBRAIC_TOPOLOGY_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? ALGEBRAIC_TOPOLOGY_PAGES[index - 1] : null;
}

export function getNextAlgebraicTopologyPage(currentSlug: string): AlgebraicTopologyPageInfo | null {
  const index = ALGEBRAIC_TOPOLOGY_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < ALGEBRAIC_TOPOLOGY_PAGES.length - 1 ? ALGEBRAIC_TOPOLOGY_PAGES[index + 1] : null;
}

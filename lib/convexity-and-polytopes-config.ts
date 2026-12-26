export interface ConvexityAndPolytopesPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const CONVEXITY_AND_POLYTOPES_PAGES: ConvexityAndPolytopesPageInfo[] = [
  { slug: 'no-dents', title: 'Shapes with No Dents', shortTitle: 'No Dents', description: 'Draw a room and find every place from which one lamp lights it all, flip a shape’s pockets until it has none, and part two shapes with a line', demoCount: 3 },
  { slug: 'shrink-wrapping', title: 'Shrink-Wrap', shortTitle: 'Shrink-Wrap', description: 'Throw thousands of points and watch three methods wrap them, build a hull in space one point at a time, and measure how the number of corners grows', demoCount: 3 },
  { slug: 'three-theorems-about-crowds', title: 'Everything Balances Somewhere', shortTitle: 'Crowds', description: 'Try to beat the theorems of Helly, Radon and Carathéodory, halve two crowds with one cut, and find the point that no line can push to the edge', demoCount: 4 },
  { slug: 'the-five-solids', title: 'Why Only Five', shortTitle: 'Five Solids', description: 'Fold polygons round a corner until they close or run out of room, and find the five regular solids sitting inside one another', demoCount: 2 },
  { slug: 'cutting-corners', title: 'The Polyhedron Workshop', shortTitle: 'Workshop', description: 'Cut corners, raise pyramids and swap faces with corners on a live solid, make a whole family from three mirrors, and catch the impostor among the thirteen', demoCount: 3 },
  { slug: 'eulers-formula', title: 'Euler’s Formula from Solids', shortTitle: 'Euler’s Formula', description: 'Add up the angles missing at every corner, order a solid by its number of corners and faces, and count by sweeping a plane upwards', demoCount: 3 },
  { slug: 'two-ways-to-be-a-shape', title: 'Two Ways to Be a Shape', shortTitle: 'Duality', description: 'Drag a corner and see a wall answer, carve one solid while its partner grows a spike, and find that a slice of one is a shadow of the other', demoCount: 3 },
  { slug: 'unfolding', title: 'Cut It Open, Lay It Flat', shortTitle: 'Unfolding', description: 'Unfold any solid by animation, hunt for a cut that makes the paper overlap, and find the shortest walk round a corner', demoCount: 3 },
  { slug: 'rigid-or-floppy', title: 'Rigid or Floppy', shortTitle: 'Rigidity', description: 'Pull at frames of sticks and joints, flex a polyhedron whose faces never bend, and open a chain with Cauchy', demoCount: 3 },
  { slug: 'adding-shapes', title: 'Adding Shapes', shortTitle: 'Adding Shapes', description: 'Add two shapes by sliding one round the other, turn any shape into a disc by levelling it, steer a robot, and add up sticks in space', demoCount: 4 },
  { slug: 'volume-in-high-dimensions', title: 'Volume in High Dimensions', shortTitle: 'High Dimensions', description: 'See where the volume of a ball or a cube hides, look at random shadows of a thousand-cornered cube, and cut the cube for the largest slice', demoCount: 3 },
  { slug: 'into-the-fourth-dimension', title: 'Into the Fourth Dimension', shortTitle: 'Fourth Dimension', description: 'Pull out one direction after another, see a solid visit a flat world and a tesseract visit ours, and unfold eight cubes', demoCount: 3 },
  { slug: 'the-six-regular-shapes', title: 'The Six Regular Shapes', shortTitle: 'Six Shapes', description: 'Turn all six regular shapes of four dimensions in your hands, see why there are six, and fill the 120-cell one shell at a time', demoCount: 3 },
  { slug: 'walking-the-edges', title: 'Walking the Edges', shortTitle: 'Simplex Method', description: 'Sculpt a solid and send the simplex method up its edges, fool it with a bent cube, and race its rules', demoCount: 3 },
  { slug: 'through-the-middle', title: 'Through the Middle', shortTitle: 'Interior Paths', description: 'Follow a path through the inside of a solid to its best corner, trap an answer in shrinking ellipses, and find the roundest ellipse in any shape', demoCount: 3 },
  { slug: 'polytopes-from-puzzles', title: 'Polytopes from Puzzles', shortTitle: 'From Puzzles', description: 'Walk among all the ways to order four things, carve one solid into another by linking dots, and split any timetable into simple ones', demoCount: 3 },
  { slug: 'counting-lattice-points', title: 'Counting the Dots', shortTitle: 'Counting Dots', description: 'Find an area by counting dots, grow a shape and read off its polynomial, and see why space needs more than Pick’s rule', demoCount: 3 },
  { slug: 'how-many-faces', title: 'How Many Faces?', shortTitle: 'How Many Faces?', description: 'Build a shape in which every two corners are joined, compare shapes with the least and the most, and look for the farthest corners of all', demoCount: 3 },
];

export function getConvexityAndPolytopesPageInfo(slug: string): ConvexityAndPolytopesPageInfo | undefined {
  return CONVEXITY_AND_POLYTOPES_PAGES.find((page) => page.slug === slug);
}

export function getPreviousConvexityAndPolytopesPage(currentSlug: string): ConvexityAndPolytopesPageInfo | null {
  const index = CONVEXITY_AND_POLYTOPES_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? CONVEXITY_AND_POLYTOPES_PAGES[index - 1] : null;
}

export function getNextConvexityAndPolytopesPage(currentSlug: string): ConvexityAndPolytopesPageInfo | null {
  const index = CONVEXITY_AND_POLYTOPES_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < CONVEXITY_AND_POLYTOPES_PAGES.length - 1 ? CONVEXITY_AND_POLYTOPES_PAGES[index + 1] : null;
}

export interface FunctionalAnalysisPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FUNCTIONAL_ANALYSIS_PAGES: FunctionalAnalysisPageInfo[] = [
  { slug: 'when-a-point-is-a-function', title: 'When a Point Is a Function', shortTitle: 'Functions as Points', description: 'Drag a point and watch it be a function, put two functions tip to tail like arrows, and find a pair that is close by one measure and far apart by another', demoCount: 3 },
  { slug: 'measuring-size', title: 'Measuring Size', shortTitle: 'Norms', description: 'Bend the unit ball through every shape from star to square, turn a solid over into its dual, and test whether a way of measuring knows about angles', demoCount: 3 },
  { slug: 'filling-the-gaps', title: 'Filling the Gaps', shortTitle: 'Completeness', description: 'Watch sequences of functions close in on something that isn’t there, walk an endless staircase to a function with no slopes, and hunt for a lowest price that nobody ever pays', demoCount: 3 },
  { slug: 'casting-shadows', title: 'Casting Shadows', shortTitle: 'Projection', description: 'Drop the shadow of any function onto a space of building blocks you choose, find the nearest function that obeys a rule, and let a rope find its own shape', demoCount: 3 },
  { slug: 'infinite-coordinates', title: 'Infinite Coordinates', shortTitle: 'Coordinates', description: 'Give a function coordinates in waves, steps or polynomials and change one by hand, find out which endless lists make a function, and push every coordinate one place along', demoCount: 3 },
  { slug: 'too-big-to-be-compact', title: 'Too Big to Be Compact', shortTitle: 'Not Compact', description: 'Try to fill a ball with functions that keep their distance, lose the middle of a ball as dimensions are added, and store every gentle curve in a finite catalogue', demoCount: 3 },
  { slug: 'machines-that-eat-functions', title: 'Machines That Eat Functions', shortTitle: 'Operators', description: 'Feed drawings to machines that average, blur, shift and take slopes, hunt for the input each one stretches most, and measure a matrix with every ball at once', demoCount: 2 },
  { slug: 'functionals-and-duals', title: 'Functionals and Duals', shortTitle: 'Duals', description: 'Turn any question about a function into a function, look for a greatest value that is never reached, and let a kernel machine draw the shortest curve through your points', demoCount: 4 },
  { slug: 'slicing-with-planes', title: 'Slicing with Planes', shortTitle: 'Hahn–Banach', description: 'Part two shapes with a straight cut, stretch a functional from a line to the whole plane, and give a limit to a sequence that has none', demoCount: 3 },
  { slug: 'three-great-theorems', title: 'Three Great Theorems', shortTitle: 'Three Theorems', description: 'Dodge every fraction there is, put one bound on infinitely many questions, and stack gliding humps into a continuous function whose Fourier series runs away', demoCount: 3 },
  { slug: 'weak-convergence', title: 'Weak Convergence', shortTitle: 'Weakly Close', description: 'Follow functions that never settle and yet vanish through every probe, blend a striped wall into an even one, and find a problem whose best answer is infinitely fine', demoCount: 3 },
  { slug: 'almost-finite', title: 'Almost Finite', shortTitle: 'Compact Operators', description: 'Paint an operator and take it apart into simple pieces, push a system at its own resonance, and try to undo a blur without raising a storm', demoCount: 3 },
  { slug: 'the-spectrum', title: 'The Spectrum', shortTitle: 'Spectrum', description: 'Draw a string and hear its operator, find spectrum where there is no eigenvector, pull the walls of a box apart until levels merge into bands, and see a butterfly', demoCount: 4 },
  { slug: 'the-spectral-theorem', title: 'The Spectral Theorem', shortTitle: 'Spectral Theorem', description: 'Draw a rule for numbers and apply it to an operator, then split any function into the parts that lie below each level of the spectrum', demoCount: 2 },
  { slug: 'when-eigenvalues-mislead', title: 'When Eigenvalues Mislead', shortTitle: 'Misled', description: 'Climb the landscape around a matrix whose eigenvalues hide the truth, watch a stable system swell a hundredfold before it dies, and cut an endless matrix down to size', demoCount: 3 },
  { slug: 'distributions', title: 'Slopes for Everything', shortTitle: 'Distributions', description: 'Sharpen a needle until only its report is left, take the slope of a function with breaks in it, and ask whether a tent can stand on a pole without width', demoCount: 3 },
  { slug: 'the-language-of-quantum-mechanics', title: 'The Language of Quantum Mechanics', shortTitle: 'Quantum Language', description: 'Squeeze a packet toward an eigenvector that doesn’t exist, let the ends of an interval decide what momentum means, and try to beat a rule that no matrices can obey', demoCount: 3 },
  { slug: 'strange-spaces-and-open-questions', title: 'Strange Spaces and Open Questions', shortTitle: 'Open Questions', description: 'Shut a vector into the smallest room an operator never leaves, see the trick behind an operator said in 2026 to have no such room, and find circles inside a cube', demoCount: 3 },
];

export function getFunctionalAnalysisPageInfo(slug: string): FunctionalAnalysisPageInfo | undefined {
  return FUNCTIONAL_ANALYSIS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousFunctionalAnalysisPage(currentSlug: string): FunctionalAnalysisPageInfo | null {
  const index = FUNCTIONAL_ANALYSIS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index > 0 ? FUNCTIONAL_ANALYSIS_PAGES[index - 1] : null;
}

export function getNextFunctionalAnalysisPage(currentSlug: string): FunctionalAnalysisPageInfo | null {
  const index = FUNCTIONAL_ANALYSIS_PAGES.findIndex((page) => page.slug === currentSlug);
  return index >= 0 && index < FUNCTIONAL_ANALYSIS_PAGES.length - 1 ? FUNCTIONAL_ANALYSIS_PAGES[index + 1] : null;
}

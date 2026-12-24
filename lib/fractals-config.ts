/**
 * Fractals Module Configuration
 *
 * Shapes with detail at every scale, the simple rules that make them, and ways to measure them.
 * Everything is computed in the browser from lib/fractals/: escape-time pictures by perturbation
 * from a 400-bit reference orbit, iterated function systems, box and divider counts, interval maps,
 * flows with their Lyapunov exponents, cellular automata and random growth.
 */
import type { LessonInfo } from './lesson-navigation';

export const FRACTALS_PAGES: LessonInfo[] = [
  {
    slug: 'intro',
    title: 'What Is a Fractal?',
    shortTitle: 'What Is a Fractal?',
    description:
      'Magnify a circle, a coastline and a snowflake side by side and see which ones go smooth, invent a curve by bending one line, and tell a stored picture from a rule that never runs out',
    demoCount: 3,
  },
  {
    slug: 'fractal-geometry',
    title: 'Fractal Geometry',
    shortTitle: 'Fractal Geometry',
    description:
      'Cantor’s dust, Koch’s snowflake, Sierpiński’s triangle, Menger’s sponge and a folded strip of paper, built one step at a time with exact lengths, areas and volumes',
    demoCount: 5,
  },
  {
    slug: 'measuring-roughness',
    title: 'Measuring Roughness',
    shortTitle: 'Measuring Roughness',
    description:
      'What a dimension between one and two means: count the copies in a shape, lay grids over your own drawing, and solve for the dimension when the pieces come in different sizes',
    demoCount: 3,
  },
  {
    slug: 'how-long-is-a-coastline',
    title: 'How Long Is a Coastline?',
    shortTitle: 'Coastlines',
    description:
      'Walk dividers round real coastlines, plot the lengths that Lewis Fry Richardson noticed would not settle, and see how two neighbours can disagree about the border they share',
    demoCount: 3,
  },
  {
    slug: 'the-chaos-game',
    title: 'The Chaos Game',
    shortTitle: 'The Chaos Game',
    description:
      'Random jumps that draw an exact picture, a studio where you drag the maps and the attractor follows, Barnsley’s fern, and why any starting picture ends as the same one',
    demoCount: 4,
  },
  {
    slug: 'growing-plants',
    title: 'Growing Plants',
    shortTitle: 'Growing Plants',
    description:
      'Rewrite a word by a rule and let a turtle draw it: edit the rules of a plant, grow a garden in which no two are alike, and follow a line that fills a square',
    demoCount: 3,
  },
  {
    slug: 'julia',
    title: 'Julia Sets',
    shortTitle: 'Julia Sets',
    description:
      'Square and add, over and over. Follow one starting point, colour the whole plane by its fate, and run the rule backwards to see why every Julia set is either in one piece or dust',
    demoCount: 3,
  },
  {
    slug: 'mandelbrot',
    title: 'The Mandelbrot Set',
    shortTitle: 'Mandelbrot Set',
    description:
      'A map of all the Julia sets at once: watch the set close in step by step, lay out the Julia sets on their own map, and magnify it by more than a one with eighty zeros',
    demoCount: 3,
  },
  {
    slug: 'inside-the-mandelbrot-set',
    title: 'Inside the Mandelbrot Set',
    shortTitle: 'Inside the Set',
    description:
      'The fraction written on every bulb, the rays that number the boundary from outside, period doubling along the real axis, and what is still unknown about its area and its edge',
    demoCount: 4,
  },
  {
    slug: 'newtons-method',
    title: 'Newton’s Method',
    shortTitle: 'Newton’s Method',
    description:
      'A quick way to solve equations that draws a fractal on the way: drag the roots, find all the colours meeting at every boundary point, and catch starts that never settle',
    demoCount: 3,
  },
  {
    slug: 'bifurcation',
    title: 'Bifurcation and Chaos',
    shortTitle: 'Bifurcation',
    description:
      'One line of arithmetic goes from steady to doubling to chaos. Trace its orbits, zoom its diagram, measure Feigenbaum’s constant on two different maps, and see what period three forces',
    demoCount: 4,
  },
  {
    slug: 'lorenz',
    title: 'The Lorenz Attractor',
    shortTitle: 'Lorenz Attractor',
    description:
      'Turn the butterfly in your hands, start two copies a hair apart and time how long a forecast lasts, and reduce the whole flow to one curve, as Edward Lorenz did in 1963',
    demoCount: 3,
  },
  {
    slug: 'attractors',
    title: 'Strange Attractors',
    shortTitle: 'Strange Attractors',
    description:
      'Eight flows and five maps that settle on shapes of fractional dimension, the stretching and folding that makes them, and two ways to measure the result',
    demoCount: 4,
  },
  {
    slug: 'cellular-automata',
    title: 'Cellular Automata',
    shortTitle: 'Cellular Automata',
    description:
      'Conway’s Game of Life with a library of patterns, Sierpiński’s triangle hiding in Pascal’s, and how far a single changed cell can reach',
    demoCount: 3,
  },
  {
    slug: 'random-fractals',
    title: 'Random Fractals',
    shortTitle: 'Random Fractals',
    description:
      'Shapes made by chance that are rough by law: a jittering path, mountains with a roughness dial, clusters that grow like frost, and the moment a leaky sheet lets water through',
    demoCount: 4,
  },
  {
    slug: 'fractals-in-the-world',
    title: 'Fractals in the World',
    shortTitle: 'In the World',
    description:
      'What measurements support and what they do not: random dots that pass for a fractal, the branching of a human lung, a real price chart beside its shuffled self, and some famous myths checked',
    demoCount: 3,
  },
];

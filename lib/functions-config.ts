/**
 * Functions and Their Graphs Module Configuration
 *
 * How one quantity depends on another, and how to recognise the shape of that dependence. Everything is
 * computed live by lib/functions/: typed formulas drawn with honest breaks, transformations as exact
 * four-number maps, root finding, interpolation, long division, inverses, Briggs's logarithms in
 * 40-digit arithmetic, a working slide rule, and least-squares fits to bundled real data.
 */
import type { LessonInfo } from './lesson-navigation';

export const FUNCTIONS_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-a-function',
    title: 'What Is a Function?',
    shortTitle: 'What Is a Function?',
    description:
      'One input, one output. See a rule as a machine, a table and a graph at once, work out a hidden rule, run the vertical line test on curves you draw, and find which inputs a formula accepts',
    demoCount: 4,
  },
  {
    slug: 'reading-graphs',
    title: 'Reading Graphs',
    shortTitle: 'Reading Graphs',
    description:
      'Turn a graph into a story and back: a walk you reshape, vessels filling with water, zeros, peaks and average rates of any formula you type, and how a chart’s axes can mislead',
    demoCount: 4,
  },
  {
    slug: 'straight-lines',
    title: 'Straight Lines',
    shortTitle: 'Straight Lines',
    description:
      'Slope and intercept from two points you drag, two prices that cross, and a line laid by hand through James Forbes’s 1857 boiling-point readings from the Alps',
    demoCount: 3,
  },
  {
    slug: 'moving-graphs-around',
    title: 'Moving Graphs Around',
    shortTitle: 'Moving Graphs',
    description:
      'Shift, stretch and flip any graph with four numbers, see why changes inside the brackets go the opposite way to the one you expect, and match a target curve',
    demoCount: 3,
  },
  {
    slug: 'quadratics',
    title: 'Quadratics',
    shortTitle: 'Quadratics',
    description:
      'One parabola and its three formulas, completing the square with real squares, the quadratic formula on any numbers you type, and a ball thrown on the Earth, the Moon and Mars',
    demoCount: 4,
  },
  {
    slug: 'polynomials',
    title: 'Polynomials',
    shortTitle: 'Polynomials',
    description:
      'Drag the roots and watch the formula follow, zoom out until only the highest power is left, and run a curve through any points you place',
    demoCount: 3,
  },
  {
    slug: 'powers-and-roots',
    title: 'Powers and Roots',
    shortTitle: 'Powers and Roots',
    description:
      'What a half power or a negative power means, why giants would break their legs, and Max Kleiber’s 1932 measurements of how much heat animals of every size give off',
    demoCount: 4,
  },
  {
    slug: 'rational-functions',
    title: 'Rational Functions',
    shortTitle: 'Rational Functions',
    description:
      'One polynomial over another: drag zeros and poles, turn a pole into a hole, look closely at division by nearly nothing, and check Robert Boyle’s own 1662 figures for air under pressure',
    demoCount: 3,
  },
  {
    slug: 'composing-functions',
    title: 'Composing Functions',
    shortTitle: 'Composing',
    description:
      'Feed one function’s output to another. Trace a value through both, see when the order matters, and apply a function to its own output again and again',
    demoCount: 3,
  },
  {
    slug: 'inverse-functions',
    title: 'Inverse Functions',
    shortTitle: 'Inverses',
    description:
      'Running a function backwards: mirror a graph in the line y = x, cut down a domain until an inverse exists, undo a chain of steps in reverse, and solve equations by halving',
    demoCount: 3,
  },
  {
    slug: 'exponential-growth',
    title: 'Exponential Growth',
    shortTitle: 'Exponential Growth',
    description:
      'Doubling against powers, interest compounded ever faster and the number e, atoms that decay at random but halve on time, and yeast that grew until it ran out of room',
    demoCount: 4,
  },
  {
    slug: 'logarithms',
    title: 'Logarithms',
    shortTitle: 'Logarithms',
    description:
      'The question a logarithm answers, a slide rule that multiplies by sliding, the square roots Henry Briggs used to compute the first base-ten tables, and how to multiply by adding',
    demoCount: 4,
  },
  {
    slug: 'log-scales',
    title: 'Log Scales',
    shortTitle: 'Log Scales',
    description:
      'Decibels, pH, earthquake magnitudes and octaves as rulers for ratios, graph paper that straightens curves, and the power laws hidden in planets, animals and earthquakes',
    demoCount: 3,
  },
  {
    slug: 'waves-and-periodic-functions',
    title: 'Waves and Periodic Functions',
    shortTitle: 'Waves',
    description:
      'Amplitude, period and shift, a sine wave fitted to the length of the day in four cities, and a month of real tides at Boston taken apart into waves',
    demoCount: 3,
  },
  {
    slug: 'finding-the-formula',
    title: 'Finding the Formula',
    shortTitle: 'Finding the Formula',
    description:
      'Which family of curves fits the data? Fit five families to real measurements, read what the misses say, rerun two famous forecasts, and draw data of your own',
    demoCount: 4,
  },
];

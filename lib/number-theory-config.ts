import type { LessonInfo } from './lesson-navigation';

/** The lessons of the Number Theory module, in the order they are shown. */
export const NUMBER_THEORY_PAGES: LessonInfo[] = [
  { slug: 'divisibility', title: 'Divisibility and Primes', shortTitle: 'Primes', description: 'Fly over the first forty million numbers on a spiral, sift out the primes and see the divisors of a number as a crystal.', demoCount: 3 },
  { slug: 'unique-factorisation', title: 'Unique Factorisation', shortTitle: 'Factorisation', description: 'Split any number in any order and reach the same primes. Then visit numbers where that fails, and find out why.', demoCount: 3 },
  { slug: 'euclidean', title: 'The Euclidean Algorithm', shortTitle: 'Euclid', description: 'Tile a rectangle with squares, measure with two jugs, turn a pair of gears and look out from the corner of an endless orchard.', demoCount: 4 },
  { slug: 'modular-arithmetic', title: 'Modular Arithmetic', shortTitle: 'Clocks', description: 'Count on clocks of any size. Draw string art by multiplying, weave cloth from a formula and prove equations impossible.', demoCount: 3 },
  { slug: 'chinese-remainders', title: 'The Chinese Remainder Theorem', shortTitle: 'Remainders', description: 'Wind a thread round a doughnut, turn three wheels to find a year and lock a secret that takes several people to open.', demoCount: 3 },
  { slug: 'powers-and-primitive-roots', title: 'Powers and Primitive Roots', shortTitle: 'Powers', description: 'Watch powers run in loops, count necklaces to prove Fermat’s little theorem, and find out why decimals repeat.', demoCount: 4 },
  { slug: 'testing-and-factoring', title: 'Primality and Factoring', shortTitle: 'Testing', description: 'Cross-examine a number of up to sixty digits, find hidden factors with a path shaped like ρ or a square built from pieces, and prove a prime with a tree.', demoCount: 4 },
  { slug: 'multiplicative', title: 'Multiplicative Functions', shortTitle: 'Multiplicative', description: 'Count, add and weigh divisors. See why knowing a function at prime powers is enough, and undo a sum with Möbius.', demoCount: 3 },
  { slug: 'perfect-and-friendly-numbers', title: 'Perfect and Friendly Numbers', shortTitle: 'Perfect Numbers', description: 'Follow numbers as they turn into the sum of their divisors, build perfect numbers from primes and map amicable pairs.', demoCount: 3 },
  { slug: 'prime-distribution', title: 'The Distribution of Primes', shortTitle: 'Distribution', description: 'Count primes against the curves that predict them, ride the gaps between them and see why a prime lies between n and 2n.', demoCount: 3 },
  { slug: 'primes-in-progressions', title: 'Primes in Progressions', shortTitle: 'Progressions', description: 'Sort primes onto the spokes of a wheel, race the spokes against each other and hunt for primes in even steps.', demoCount: 3 },
  { slug: 'zeta-function', title: 'The Zeta Function', shortTitle: 'Zeta', description: 'Explore Riemann’s function in colour, build it from primes, walk up its critical line and rebuild the primes from its zeros.', demoCount: 4 },
  { slug: 'quadratic-residues', title: 'Quadratic Reciprocity', shortTitle: 'Reciprocity', description: 'Find the squares on a clock, then see Gauss’s golden theorem in a table of primes, a grid of points and three deals of cards.', demoCount: 4 },
  { slug: 'gaussian-integers', title: 'Gaussian Integers', shortTitle: 'Gaussian', description: 'Do arithmetic on a grid of complex numbers. Divide, factor, and try to walk to infinity stepping only on primes.', demoCount: 3 },
  { slug: 'sums-of-squares', title: 'Sums of Squares', shortTitle: 'Squares', description: 'Grow a circle through whole points, write any number as four squares and turn windmills to prove a theorem of Fermat.', demoCount: 4 },
  { slug: 'pythagorean-triples', title: 'Pythagorean Triples', shortTitle: 'Triples', description: 'Find every right triangle with whole sides by swinging a line, climbing a tree and plotting thousands of them at once.', demoCount: 3 },
  { slug: 'continued-fractions', title: 'Continued Fractions and Pell’s Equation', shortTitle: 'Fractions', description: 'Unfold numbers into nested fractions, design a calendar, solve Pell’s equation and count the cattle of the Sun.', demoCount: 4 },
];

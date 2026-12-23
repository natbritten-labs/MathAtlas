/**
 * The Skolem Problem Module Configuration
 *
 * Does an integer linear recurrence ever hit zero? Published methods
 * answer up to order 4; a Lean proof of December 2026, not yet refereed, covers every order. The
 * module computes everything live, in exact BigInt arithmetic: running recurrences and searching for
 * zeros, characteristic roots and closed forms, the Skolem–Mahler–Lech theorem and degenerate
 * sequences, the p-adic proof with Strassmann’s theorem, dominant roots, Baker’s theorem and the
 * orders up to four, the order-five wall, counting zeros, positivity, matrix powers and the orbit
 * problem, loop termination, certificates in the style of “Skolem meets Schanuel”, the continuous
 * problem and its cousins, and where the problem stands.
 */
import type { LessonInfo } from './lesson-navigation';

export const SKOLEM_PAGES: LessonInfo[] = [
  {
    slug: 'does-it-ever-hit-zero',
    title: 'Does It Ever Hit Zero?',
    shortTitle: 'Hit Zero?',
    description:
      'Build a recurrence, run it in exact arithmetic, and search millions of terms for a zero. A search can prove there is no zero up to n, but never that there is none at all',
    demoCount: 3,
  },
  {
    slug: 'linear-recurrences',
    title: 'Linear Recurrences',
    shortTitle: 'Recurrences',
    description:
      'The characteristic polynomial, its roots in the complex plane, the closed form that generalises Binet’s formula, companion matrix powers and rational generating functions',
    demoCount: 3,
  },
  {
    slug: 'zeros-in-progressions',
    title: 'Zeros in Progressions',
    shortTitle: 'Skolem–Mahler–Lech',
    description:
      'The zeros of a recurrence are a finite set plus finitely many arithmetic progressions. Detect root-of-unity ratios exactly, split a sequence into non-degenerate pieces, and see the theorem fail in characteristic p',
    demoCount: 3,
  },
  {
    slug: 'the-p-adic-proof',
    title: 'The p-adic Proof',
    shortTitle: 'p-adic Proof',
    description:
      'On each residue class the sequence becomes a p-adic analytic function. Count its zeros with Strassmann’s theorem, read p-adic zeros digit by digit, and see why the count cannot say where they are',
    demoCount: 3,
  },
  {
    slug: 'dominant-roots',
    title: 'Dominant Roots',
    shortTitle: 'Dominant Roots',
    description:
      'When one root outgrows the others, the sequence is eventually nonzero and you can compute from when. Watch the smaller terms decay and the threshold appear',
    demoCount: 3,
  },
  {
    slug: 'orders-up-to-four',
    title: 'Orders Up to Four',
    shortTitle: 'Orders ≤ 4',
    description:
      'A complex pair of dominant roots ties, and a zero needs an angle to land near a target. Baker’s theorem on linear forms in logarithms bounds how close it can land, which decides orders 3 and 4',
    demoCount: 3,
  },
  {
    slug: 'the-order-five-wall',
    title: 'The Order-Five Wall',
    shortTitle: 'Order Five',
    description:
      'Two conjugate pairs on one circle and a smaller root: the dominant part is a sum of two cosines, and no known method decides whether the small term can cancel it',
    demoCount: 3,
  },
  {
    slug: 'counting-zeros',
    title: 'Counting Zeros',
    shortTitle: 'Counting Zeros',
    description:
      'How many zeros can a non-degenerate recurrence have? Berstel’s six, a search through every small order-3 recurrence, and bounds that depend only on the order',
    demoCount: 3,
  },
  {
    slug: 'positivity',
    title: 'Positivity',
    shortTitle: 'Positivity',
    description:
      'Is u(n) ≥ 0 for every n? Decidable up to order 5, and at order 6 a decision procedure would compute Diophantine constants of transcendental numbers that nobody can compute',
    demoCount: 3,
  },
  {
    slug: 'matrix-powers-and-orbits',
    title: 'Matrix Powers and Orbits',
    shortTitle: 'Matrix Orbits',
    description:
      'Does Mⁿv ever hit a hyperplane? A point? Is some product of matrices zero? Skolem, the orbit problem that Kannan and Lipton solved, and matrix mortality, which is undecidable',
    demoCount: 3,
  },
  {
    slug: 'will-this-loop-terminate',
    title: 'Will This Loop Terminate?',
    shortTitle: 'Loop Termination',
    description:
      'Step the loop while (c·x > 0) x = Ax, map which starting points escape, and apply Tiwari’s eigenvalue test: why program verification needs the Skolem and positivity problems',
    demoCount: 3,
  },
  {
    slug: 'skolem-meets-schanuel',
    title: 'Skolem Meets Schanuel',
    shortTitle: 'Certificates',
    description:
      'Build a certificate that a list of zeros is complete: p-adic bounds on each class, refined until every stray p-adic zero is ruled out by a congruence. The 2022 conditional algorithm in miniature',
    demoCount: 3,
  },
  {
    slug: 'continuous-and-other-cousins',
    title: 'The Continuous Problem and Other Cousins',
    shortTitle: 'Cousins',
    description:
      'Zeros of exponential polynomials in continuous time, sampling a continuous system at whole-number times, and the probability of a Markov chain hitting an exact value',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: what is decidable, what is open, and the Lean proof of decidability at every order, checked independently and not yet refereed',
    demoCount: 3,
  },
];

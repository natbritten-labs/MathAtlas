/**
 * Algorithms module configuration.
 *
 * What is an algorithm, how do we know it is correct, and how do we measure how fast it is? Every
 * algorithm in the first fifteen lessons runs step by step on input the reader controls, with its
 * operations counted live by the instrumented implementations in lib/algorithms/core/. The six
 * lessons after them (algebraic foundations to advanced trees) cover data structures.
 */
import { lessonNavigation, type LessonInfo } from './lesson-navigation';

export const ALGORITHMS_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-an-algorithm',
    title: 'What Is an Algorithm?',
    shortTitle: 'What Is an Algorithm?',
    description:
      'Run Euclid’s algorithm on any two numbers and watch the invariant that makes it correct, multiply by doubling and halving, and map how many steps Euclid takes across a whole grid of inputs',
    demoCount: 3,
  },
  {
    slug: 'measuring-speed',
    title: 'Measuring Speed',
    shortTitle: 'Measuring Speed',
    description:
      'Count how often each line of a program runs, race growth rates on a log scale, and read big-O off measured counts by finding the growth rate that makes them flat',
    demoCount: 3,
  },
  {
    slug: 'searching',
    title: 'Searching',
    shortTitle: 'Searching',
    description:
      'Binary search against linear search on a list you choose, the classic off-by-one bugs caught live on every possible target, and interpolation search that guesses where to look',
    demoCount: 3,
  },
  {
    slug: 'simple-sorts',
    title: 'Simple Sorts',
    shortTitle: 'Simple Sorts',
    description:
      'Insertion, selection and bubble sort stepped and counted on arrays you shape by dragging, their best and worst inputs, and inversions: the exact cost of insertion sort',
    demoCount: 3,
  },
  {
    slug: 'merge-sort-and-quicksort',
    title: 'Merge Sort and Quicksort',
    shortTitle: 'Merge and Quick',
    description:
      'Divide and conquer: merge sort level by level, quicksort’s partition with four pivot rules and two schemes, and a race in which sorted input turns quicksort quadratic',
    demoCount: 3,
  },
  {
    slug: 'recurrences',
    title: 'Recurrences and the Master Theorem',
    shortTitle: 'Recurrences',
    description:
      'Draw the recursion tree of any divide-and-conquer recurrence, check the master theorem against exact solutions and measured counts, and split unevenly to see why quicksort survives bad pivots',
    demoCount: 3,
  },
  {
    slug: 'information-theory',
    title: 'The Sorting Lower Bound',
    shortTitle: 'Lower Bound',
    description:
      'Build the decision tree of a real sort on every ordering, play against an adversary who answers to keep you guessing, and escape the n log n bound with counting sort and radix sort',
    demoCount: 3,
  },
  {
    slug: 'graph-search',
    title: 'Graph Search',
    shortTitle: 'Graph Search',
    description:
      'Breadth-first and depth-first search spreading through mazes you draw, connected components and percolation on random grids, and topological sorting of a dependency graph you edit',
    demoCount: 3,
  },
  {
    slug: 'shortest-paths',
    title: 'Shortest Paths',
    shortTitle: 'Shortest Paths',
    description:
      'Dijkstra’s algorithm and A* on a terrain map you paint, Bellman–Ford rescuing negative edges and catching negative cycles, and Floyd–Warshall filling its table of all pairs',
    demoCount: 3,
  },
  {
    slug: 'minimum-spanning-trees',
    title: 'Minimum Spanning Trees',
    shortTitle: 'Spanning Trees',
    description:
      'Kruskal and Prim building the same tree on points you drag, the cut property tested on any cut you choose, and clusters found by cutting the longest tree edges',
    demoCount: 3,
  },
  {
    slug: 'greedy-algorithms',
    title: 'Greedy Algorithms',
    shortTitle: 'Greedy',
    description:
      'Four greedy rules for scheduling and the one that is always right, Huffman codes built from the letters of Alice in Wonderland, and coin systems where greedy change fails',
    demoCount: 3,
  },
  {
    slug: 'dynamic-programming',
    title: 'Dynamic Programming',
    shortTitle: 'Dynamic Programming',
    description:
      'Fibonacci’s call tree collapsing under memoisation, edit distance and longest common subsequence tables filling cell by cell, and the 0/1 knapsack against brute force',
    demoCount: 3,
  },
  {
    slug: 'string-matching',
    title: 'String Matching',
    shortTitle: 'String Matching',
    description:
      'The naive search, Knuth–Morris–Pratt and its failure function, Rabin–Karp’s rolling hash and its false alarms, and all of them raced through a chapter of Alice in Wonderland',
    demoCount: 3,
  },
  {
    slug: 'fft',
    title: 'Fast Multiplication and the FFT',
    shortTitle: 'FFT',
    description:
      'Multiply huge numbers the schoolbook way, by Karatsuba’s trick and by the fast Fourier transform, evaluate polynomials at roots of unity, and step through the butterflies',
    demoCount: 3,
  },
  {
    slug: 'hard-problems',
    title: 'Hard Problems',
    shortTitle: 'Hard Problems',
    description:
      'Solve the travelling salesman problem exactly by brute force and Held–Karp, measure how close fast heuristics come, and meet subset sum, whose clever algorithm is still exponential in the digits',
    demoCount: 3,
  },
  {
    slug: 'algebraic-foundations',
    title: 'Algebraic Foundations of Data Structures',
    shortTitle: 'Algebra',
    description:
      'Discover the hidden algebraic structures in algorithms: monoids, semigroups, and how they power segment trees and parallel computation',
    demoCount: 4,
  },
  {
    slug: 'tree-combinatorics',
    title: 'Combinatorics of Trees',
    shortTitle: 'Catalan',
    description:
      'Explore Catalan numbers, generating functions, and the surprising connections between binary trees, Dyck paths, and parenthesizations',
    demoCount: 4,
  },
  {
    slug: 'probabilistic-structures',
    title: 'Probabilistic Data Structures',
    shortTitle: 'Probabilistic',
    description:
      'Explore skip lists, Bloom filters, and HyperLogLog—structures that trade exactness for remarkable efficiency using probability',
    demoCount: 5,
  },
  {
    slug: 'amortized-analysis',
    title: 'Amortized Analysis',
    shortTitle: 'Amortized',
    description:
      'Learn to analyze sequences of operations using potential functions, proving that expensive operations are rare enough to be efficient',
    demoCount: 4,
  },
  {
    slug: 'union-find',
    title: 'Union-Find & Inverse Ackermann',
    shortTitle: 'Union-Find',
    description:
      'Discover Union-Find with path compression and union by rank, achieving the almost-impossible O(α(n)) bound',
    demoCount: 4,
  },
  {
    slug: 'advanced-trees',
    title: 'Advanced Tree Structures',
    shortTitle: 'Trees',
    description:
      'Study B-trees for disk optimization, persistent trees for version control, and van Emde Boas trees for integer keys',
    demoCount: 4,
  },
];

export const algorithmsNavigation = lessonNavigation(ALGORITHMS_PAGES);

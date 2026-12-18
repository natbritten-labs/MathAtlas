/**
 * Data Structures module configuration.
 *
 * How do you organise data so the operations you need are fast? Every structure is built live in
 * lib/data-structures/ (dynamic arrays, linked lists, ring buffers, hash tables, plain, AVL and
 * red–black trees, skip lists, B-trees, heaps, tries, suffix arrays, union–find, Bloom filters,
 * count–min sketches, HyperLogLog and segment trees), with its operations counted so the demos can
 * plot what each one costs.
 */
import { lessonNavigation, type LessonInfo } from './lesson-navigation';

export const DATA_STRUCTURES_PAGES: LessonInfo[] = [
  {
    slug: 'arrays-and-memory',
    title: 'Arrays and Memory',
    shortTitle: 'Arrays',
    description:
      'Find any element of an array by arithmetic on its index, sweep the stride and watch cache misses climb, and lay records out by row or by field to see which reads less memory',
    demoCount: 3,
  },
  {
    slug: 'dynamic-arrays',
    title: 'Dynamic Arrays and Amortised Cost',
    shortTitle: 'Dynamic Arrays',
    description:
      'Push onto an array that doubles when full and count every copy, prove the average cost is constant three ways (aggregate, a bank account, a potential function), and make a shrinking array thrash',
    demoCount: 3,
  },
  {
    slug: 'linked-lists',
    title: 'Linked Lists',
    shortTitle: 'Linked Lists',
    description:
      'Insert and delete by rewriting pointers in nodes scattered through memory, see why arrays still win in practice once caches are counted, and catch a cycle with Floyd’s tortoise and hare',
    demoCount: 3,
  },
  {
    slug: 'stacks-and-queues',
    title: 'Stacks and Queues',
    shortTitle: 'Stacks and Queues',
    description:
      'Check brackets with a stack, run a queue in a ring buffer whose ends wrap round, and undo and redo with two stacks',
    demoCount: 3,
  },
  {
    slug: 'hash-tables',
    title: 'Hash Tables',
    shortTitle: 'Hash Tables',
    description:
      'Hash keys into slots, chain or probe when they collide, watch linear probing’s clusters grow with the load factor, meet the birthday bound, and break a weak hash with keys built to collide',
    demoCount: 3,
  },
  {
    slug: 'binary-search-trees',
    title: 'Binary Search Trees',
    shortTitle: 'Search Trees',
    description:
      'Insert, search and delete in a tree you grow, see insertion order decide the height, and read the keys back in order with an in-order walk',
    demoCount: 3,
  },
  {
    slug: 'balanced-trees',
    title: 'Balanced Trees',
    shortTitle: 'Balanced Trees',
    description:
      'AVL and red–black trees rotating step by step to stay balanced, B-trees that hold many keys per disk block, and skip lists that balance themselves with coin flips',
    demoCount: 3,
  },
  {
    slug: 'heaps-and-priority-queues',
    title: 'Heaps and Priority Queues',
    shortTitle: 'Heaps',
    description:
      'A binary heap drawn as a tree and as the array it really is, building a heap in linear time, and heapsort stepped on bars',
    demoCount: 3,
  },
  {
    slug: 'tries-and-strings',
    title: 'Tries and Suffix Arrays',
    shortTitle: 'Tries',
    description:
      'Grow a trie from words you type, autocomplete the words of Alice in Wonderland by frequency, and find any substring with a suffix array and binary search',
    demoCount: 3,
  },
  {
    slug: 'counting-trees',
    title: 'Counting Trees',
    shortTitle: 'Counting Trees',
    description:
      'Every shape of binary tree counted by the Catalan numbers, how many insertion orders build each shape, and the exact depth and height of a random binary search tree',
    demoCount: 3,
  },
  {
    slug: 'union-find',
    title: 'Union–Find',
    shortTitle: 'Union–Find',
    description:
      'Merge sets of parent-pointer trees by clicking, race union by rank and path compression against the naive way, and carve a maze with Kruskal’s algorithm',
    demoCount: 3,
  },
  {
    slug: 'probabilistic-structures',
    title: 'Probabilistic Structures',
    shortTitle: 'Probabilistic',
    description:
      'Bloom filters with their false positive rate measured against theory, a count–min sketch counting the words of Alice, and HyperLogLog counting a million distinct items in a few kilobytes',
    demoCount: 4,
  },
  {
    slug: 'graphs-as-data',
    title: 'Graphs as Data',
    shortTitle: 'Graphs',
    description:
      'An adjacency matrix and adjacency lists side by side for a graph you edit, the memory each needs as density changes, and breadth-first search counted on the word graph of Alice',
    demoCount: 3,
  },
  {
    slug: 'choosing-a-structure',
    title: 'Choosing a Structure',
    shortTitle: 'Choosing',
    description:
      'Run a workload you design on six structures and compare the measured costs, check implementations against an abstract type’s contract, and answer range queries with a segment tree',
    demoCount: 3,
  },
];

export const dataStructuresNavigation = lessonNavigation(DATA_STRUCTURES_PAGES);

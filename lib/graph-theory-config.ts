/**
 * Graph Theory Module Configuration
 *
 * What can be known about a thing from its connections alone. Everything is computed in the browser from
 * lib/graph-theory/: planarity with a Kuratowski subgraph as proof, circle packing, flows and cuts, matchings,
 * exact colourings, genus, minors and treewidth, spectra, random graphs at a hundred thousand vertices, and
 * openly licensed networks of airports, a city's streets and a worm's nerves.
 */
import type { LessonInfo } from './lesson-navigation';

export const GRAPH_THEORY_PAGES: LessonInfo[] = [
  {
    slug: 'foundations',
    title: 'Dots and Lines',
    shortTitle: 'Dots and Lines',
    description: 'Draw any graph and have it measured exactly as you go, let thousands of links find their own shape, and read the same graph as a picture and as a table',
    demoCount: 3,
  },
  {
    slug: 'properties',
    title: 'Degrees and Connections',
    shortTitle: 'Degrees',
    description: 'Which lists of numbers can be the degrees of a graph, how much you must cut before a network falls apart, and why your friends have more friends than you do',
    demoCount: 3,
  },
  {
    slug: 'trees',
    title: 'Trees',
    shortTitle: 'Trees',
    description: 'Write a tree as a list of numbers and back, grow a maze in which every maze is equally likely, and count all the spanning trees of a graph with one determinant',
    demoCount: 3,
  },
  {
    slug: 'paths-cycles',
    title: 'Paths and Cycles',
    shortTitle: 'Paths and Cycles',
    description: 'Walk the bridges of Königsberg as they were and as they are, plan a round that covers every street, and find the way through Venice with the fewest bridges',
    demoCount: 3,
  },
  {
    slug: 'tours',
    title: 'Tours',
    shortTitle: 'Tours',
    description: 'Race a computer round a set of cities and see how far from perfect you both are, ride a knight over the whole board, and play Hamilton’s game on a dodecahedron',
    demoCount: 3,
  },
  {
    slug: 'matchings',
    title: 'Matchings',
    shortTitle: 'Matchings',
    description: 'Pair people with jobs until Hall’s condition stops you, shrink odd rings into blossoms, and count the ways to cover a board with dominoes',
    demoCount: 3,
  },
  {
    slug: 'flow',
    title: 'Flows and Cuts',
    shortTitle: 'Flows and Cuts',
    description: 'Push water through pipes and meet the cut that stops you, cut a picture out of its background with a few strokes, and prove a baseball team is out of the race',
    demoCount: 3,
  },
  {
    slug: 'planar',
    title: 'Planar Graphs',
    shortTitle: 'Planar Graphs',
    description: 'Untangle a graph by hand or by springs, find the culprit when it cannot be done, count faces, and turn a graph into a sheet of touching coins',
    demoCount: 5,
  },
  {
    slug: 'graphs-on-surfaces',
    title: 'Graphs on Surfaces',
    shortTitle: 'On Surfaces',
    description: 'Draw on a torus what no plane can hold, count the handles that a graph needs, and colour a map on which seven countries all touch',
    demoCount: 3,
  },
  {
    slug: 'coloring',
    title: 'Coloring',
    shortTitle: 'Coloring',
    description: 'Colour a graph with as few colours as possible and see the proof that fewer will not do, fool a greedy method, count colourings with a polynomial, and solve sudoku as a graph',
    demoCount: 4,
  },
  {
    slug: 'minors-and-structure',
    title: 'Minors and Structure',
    shortTitle: 'Minors',
    description: 'Shrink one graph until another appears, corner a robber with as few cops as you can, and cut a graph into a tree of small bags',
    demoCount: 3,
  },
  {
    slug: 'when-are-two-graphs-the-same',
    title: 'When Are Two Graphs the Same?',
    shortTitle: 'The Same Graph?',
    description: 'Drag one drawing onto another, let colours spread until they tell two graphs apart or fail to, and turn a graph through all its symmetries',
    demoCount: 3,
  },
  {
    slug: 'spectral',
    title: 'The Spectrum of a Graph',
    shortTitle: 'Spectrum',
    description: 'Pluck a graph and hear its notes, let its slowest vibrations draw it, and measure the resistance between any two points of a net of wires',
    demoCount: 3,
  },
  {
    slug: 'expanders-and-random-walks',
    title: 'Expanders and Random Walks',
    shortTitle: 'Expanders',
    description: 'See how fast a random walk forgets where it began, find the bottleneck that holds it up, and look at sparse graphs that have none',
    demoCount: 3,
  },
  {
    slug: 'random-graphs',
    title: 'Random Graphs',
    shortTitle: 'Random Graphs',
    description: 'Join a hundred thousand vertices at random until a giant appears, and watch properties switch on at a sharp threshold',
    demoCount: 3,
  },
  {
    slug: 'random-networks',
    title: 'Small Worlds and Hubs',
    shortTitle: 'Small Worlds',
    description: 'Rewire a few links and shrink the world, grow a network in which the rich get richer, and pass a letter to a stranger through friends of friends',
    demoCount: 3,
  },
  {
    slug: 'real-networks',
    title: 'Real Networks',
    shortTitle: 'Real Networks',
    description: 'Close airports until the map falls to pieces, sort the nerve cells of a worm into communities, and find the bridges that Venice leans on',
    demoCount: 3,
  },
  {
    slug: 'spreading',
    title: 'Spreading',
    shortTitle: 'Spreading',
    description: 'Follow a simple model of an outbreak through a network, protect a few well-chosen vertices, and find the point at which small outbreaks stop dying out',
    demoCount: 3,
  },
];

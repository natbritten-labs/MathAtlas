import type { EconomicsLesson } from '../lessons';

export const ECONOMIC_GEOGRAPHY_PAGES: EconomicsLesson[] = [
  {
    slug: 'von-thunen',
    title: 'Rings Around the City',
    shortTitle: 'Von Thünen',
    description: 'Farmers paying to haul crops to market sort the countryside into rings, from dairy near town to ranching far away',
    demoCount: 3,
  },
  {
    slug: 'hotelling',
    title: 'Ice Cream on the Beach',
    shortTitle: 'Hotelling',
    description: 'Ice-cream vendors choosing where to stand crowd into the middle of the beach, unless they compete on price too, when they flee to the ends',
    demoCount: 3,
  },
  {
    slug: 'central-places',
    title: 'Christaller’s Hexagons',
    shortTitle: 'Hexagons',
    description: 'Market areas of towns and cities meet in straight borders, relax into honeycombs and nest in hierarchies of hexagons',
    demoCount: 3,
  },
  {
    slug: 'core-and-periphery',
    title: 'Core and Periphery',
    shortTitle: 'Core–Periphery',
    description: 'Lower the cost of shipping goods and watch industry suddenly crowd into one region, leaving the other behind',
    demoCount: 3,
  },
  {
    slug: 'zipfs-law',
    title: 'Zipf’s Law of Cities',
    shortTitle: 'Zipf',
    description: 'The second-largest city is about half the size of the largest, the third a third: a power law that growth at random reproduces',
    demoCount: 3,
  },
  {
    slug: 'gravity-of-trade',
    title: 'The Gravity of Trade',
    shortTitle: 'Gravity',
    description: 'Trade between two countries grows with their size and falls with distance, almost exactly like gravity',
    demoCount: 3,
  },
];

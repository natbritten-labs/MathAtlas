import type { LessonInfo } from './lesson-navigation';

/**
 * Economic Growth: why some countries are rich and others poor, and why the
 * whole world was poor until about 1800. Every lesson runs its models live
 * and is built on long-run data from the Maddison Project, the Penn World
 * Table and the World Bank.
 */
export const ECONOMIC_GROWTH_PAGES: LessonInfo[] = [
  {
    slug: 'the-hockey-stick',
    title: 'The Hockey Stick',
    shortTitle: 'Hockey Stick',
    description: 'Two thousand years of income per person: almost flat for most of history, then a sharp upward turn after 1800 that only some countries took',
    demoCount: 3,
  },
  {
    slug: 'compound-growth',
    title: 'The Arithmetic of Compounding',
    shortTitle: 'Compounding',
    description: 'The rule of 70, races between economies growing at different rates, and how one percentage point a year separates rich from poor',
    demoCount: 3,
  },
  {
    slug: 'malthusian-trap',
    title: 'The Malthusian Trap',
    shortTitle: 'Malthus',
    description: 'Before 1800, every gain in productivity became more people rather than richer people. Run the model, send a plague, and compare it with England after the Black Death',
    demoCount: 3,
  },
  {
    slug: 'solow-model',
    title: 'The Solow Model',
    shortTitle: 'Solow',
    description: 'Capital, saving and depreciation meet in a steady state. Drive the live phase diagram, raise saving and watch growth spurt and fade, then test the model on real countries',
    demoCount: 3,
  },
  {
    slug: 'convergence',
    title: 'Do Poor Countries Catch Up?',
    shortTitle: 'Convergence',
    description: 'Baumol’s rich club, De Long’s rebuttal, and regressions on real data that you can condition, showing convergence that appears only once each country’s own steady state is allowed for',
    demoCount: 3,
  },
  {
    slug: 'growth-accounting',
    title: 'Growth Accounting',
    shortTitle: 'Accounting',
    description: 'Split any country’s growth into capital, schooling and the Solow residual, and find that most of the gap between rich and poor is productivity',
    demoCount: 3,
  },
  {
    slug: 'ideas-and-nonrivalry',
    title: 'Ideas Are Different',
    shortTitle: 'Ideas',
    description: 'An idea can be used by everyone at once. Romer’s insight turns constant returns into increasing returns and makes the size of the market matter',
    demoCount: 3,
  },
  {
    slug: 'endogenous-growth',
    title: 'Where Ideas Come From',
    shortTitle: 'Endogenous Growth',
    description: 'Romer’s researchers, Jones’s ideas that get harder to find, and Aghion and Howitt’s creative destruction, each simulated live',
    demoCount: 3,
  },
  {
    slug: 'industrial-revolution',
    title: 'The Industrial Revolution and the Great Divergence',
    shortTitle: 'Great Divergence',
    description: 'When Britain pulled away from Italy, the Netherlands, China and India, how slowly growth actually accelerated, and why machines paid first where wages were high',
    demoCount: 3,
  },
  {
    slug: 'institutions',
    title: 'Institutions',
    shortTitle: 'Institutions',
    description: 'The two Koreas, Acemoglu, Johnson and Robinson’s settler-mortality instrument with Albouy’s critique switched on and off, and why elites block innovation',
    demoCount: 3,
  },
  {
    slug: 'geography-and-culture',
    title: 'Geography, Disease and Culture',
    shortTitle: 'Geography',
    description: 'Latitude, malaria and coastlines against institutions in a live horse race, Diamond’s continental axes, and the reversal of fortune',
    demoCount: 3,
  },
  {
    slug: 'demographic-transition',
    title: 'The Demographic Transition',
    shortTitle: 'Demography',
    description: 'Death rates fall, birth rates follow a generation later, and families trade numbers of children for their education',
    demoCount: 3,
  },
  {
    slug: 'miracles-and-disasters',
    title: 'Miracles and Disasters',
    shortTitle: 'Miracles',
    description: 'South Korea, Taiwan, China and Botswana against Argentina, Venezuela and DR Congo: growth that is far less persistent than the countries themselves',
    demoCount: 3,
  },
  {
    slug: 'limits-and-the-future',
    title: 'Limits and the Future',
    shortTitle: 'The Future',
    description: 'Two centuries of steady American growth, the argument that it is slowing, the argument that AI could make it explode, and what climate damages do to the arithmetic',
    demoCount: 3,
  },
];

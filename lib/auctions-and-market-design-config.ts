import type { LessonInfo } from './lesson-navigation';

/**
 * Auctions and Market Design: how to write the rules of a market so that
 * people pursuing their own interests produce a good outcome. Auction
 * theory (Vickrey; Milgrom and Wilson, Nobel 2020), matching markets
 * (Gale and Shapley; Roth and Shapley, Nobel 2012) and mechanism design
 * (Hurwicz, Maskin and Myerson, Nobel 2007). Every demo runs the real
 * auction, algorithm or simulation in the browser.
 */
export const AUCTIONS_AND_MARKET_DESIGN_PAGES: LessonInfo[] = [
  {
    slug: 'four-classic-auctions',
    title: 'Four Classic Auctions',
    shortTitle: 'Four Auctions',
    description:
      'Bid against simulated rivals in English, Dutch, first-price and second-price auctions, and find out which formats are secretly the same game',
    demoCount: 3,
  },
  {
    slug: 'vickrey-auction',
    title: 'Vickrey’s Second-Price Auction',
    shortTitle: 'Vickrey Auction',
    description:
      'Why bidding exactly what the item is worth to you beats every other bid, whatever the others do, and how eBay’s proxy bidding uses the same idea',
    demoCount: 3,
  },
  {
    slug: 'first-price-bidding',
    title: 'Bidding in a First-Price Auction',
    shortTitle: 'First-Price Bidding',
    description:
      'Shade your bid or overpay: play round after round against equilibrium bidders, climb the expected-profit hill, and derive the equilibrium bid',
    demoCount: 3,
  },
  {
    slug: 'revenue-equivalence',
    title: 'Revenue Equivalence',
    shortTitle: 'Revenue Equivalence',
    description:
      'Thousands of simulated auctions show four formats earning the same on average, until bidders fear risk or one bidder is stronger than the other',
    demoCount: 3,
  },
  {
    slug: 'winners-curse',
    title: 'The Winner’s Curse',
    shortTitle: 'Winner’s Curse',
    description:
      'When the prize is worth the same to everyone, winning is bad news: auction a jar of coins, bid on oil leases, and find how far to shade',
    demoCount: 3,
  },
  {
    slug: 'reserve-prices',
    title: 'Reserve Prices and the Optimal Auction',
    shortTitle: 'Optimal Auction',
    description:
      'Myerson’s virtual values: set a reserve to earn more, see what it destroys, and find out why one extra bidder is worth more than the cleverest design',
    demoCount: 3,
  },
  {
    slug: 'multi-unit-auctions',
    title: 'Selling Many Units',
    shortTitle: 'Multi-Unit Auctions',
    description:
      'Uniform-price, pay-as-bid and Vickrey auctions for identical units, why big bidders hold back demand, and a German spectrum auction that ended in two rounds',
    demoCount: 3,
  },
  {
    slug: 'spectrum-auctions',
    title: 'Spectrum Auctions',
    shortTitle: 'Spectrum Auctions',
    description:
      'The simultaneous ascending auction the FCC first ran in 1994, the exposure problem it creates, and the 2016–17 incentive auction’s reverse clock that repacked TV stations',
    demoCount: 4,
  },
  {
    slug: 'combinatorial-auctions',
    title: 'Combinatorial Auctions and VCG',
    shortTitle: 'VCG',
    description:
      'Bid on packages, compute the Vickrey–Clarke–Groves prices, and watch the lovely mechanism earn nothing, punish new bidders and reward fake ones',
    demoCount: 3,
  },
  {
    slug: 'ad-auctions',
    title: 'Ad Auctions',
    shortTitle: 'Ad Auctions',
    description:
      'The generalised second-price auction behind every search results page: why truthful bidding fails, the envy-free equilibrium, and the saw-tooth bidding wars it replaced',
    demoCount: 3,
  },
  {
    slug: 'stable-matching',
    title: 'Stable Matching',
    shortTitle: 'Stable Matching',
    description:
      'Deferred acceptance proposal by proposal, the whole lattice of stable matchings, and who can gain by lying about their preferences',
    demoCount: 3,
  },
  {
    slug: 'school-choice',
    title: 'School Choice',
    shortTitle: 'School Choice',
    description:
      'The Boston mechanism against deferred acceptance: play a family ranking schools, see honesty punished, and simulate the reforms Boston and New York made',
    demoCount: 3,
  },
  {
    slug: 'kidney-exchange',
    title: 'Kidney Exchange',
    shortTitle: 'Kidney Exchange',
    description:
      'Swap donors between incompatible pairs: a solver finds the most transplants from cycles and chains, and simulations show what longer cycles and altruistic donors add',
    demoCount: 3,
  },
  {
    slug: 'mechanism-design',
    title: 'Mechanism Design',
    shortTitle: 'Mechanism Design',
    description:
      'The revelation principle, and what no mechanism can do: Myerson and Satterthwaite’s proof that some gains from trade must always be lost',
    demoCount: 3,
  },
];

/**
 * Finance Module Configuration
 *
 * What is money tomorrow worth today, and what is risk worth? Everything is computed live by the
 * functions in lib/finance/: compounding and loans, bond prices and the Treasury yield curve, share
 * valuation, portfolios, options and the Kelly criterion. The data is from US government sources
 * and listed file by file in lib/finance/data/.
 */
import type { LessonInfo } from './lesson-navigation';

export const FINANCE_PAGES: LessonInfo[] = [
  {
    slug: 'compound-interest',
    title: 'Compound Interest',
    shortTitle: 'Compounding',
    description: 'Grow money with simple and compound interest, compound ever more often until e appears, and test the rule of 72 against the exact answer',
    demoCount: 3,
  },
  {
    slug: 'present-value',
    title: 'Present Value',
    shortTitle: 'Present Value',
    description: 'Discount a future payment back to today, find the rates at which a project breaks even, and weigh a lump sum against years of payments',
    demoCount: 3,
  },
  {
    slug: 'loans-and-mortgages',
    title: 'Loans and Mortgages',
    shortTitle: 'Loans',
    description: 'Split every payment on a loan into interest and principal, see what overpaying saves, and compare terms, rates and fees',
    demoCount: 3,
  },
  {
    slug: 'inflation-and-real-returns',
    title: 'Inflation and Real Returns',
    shortTitle: 'Real Returns',
    description: 'Follow a dollar’s buying power since 1913, work out real interest with the Fisher relation, and see what cash, bills, bonds and stocks kept after inflation',
    demoCount: 3,
  },
  {
    slug: 'bonds',
    title: 'Bonds',
    shortTitle: 'Bonds',
    description: 'Move a bond’s yield and watch its price, balance its payments to find the duration, hold it through a rate rise, and play the US yield curve since 1990',
    demoCount: 4,
  },
  {
    slug: 'stocks',
    title: 'Stocks',
    shortTitle: 'Stocks',
    description: 'Value a share from its dividends, see how much rests on growth decades away, and pay out cash as a dividend or a buyback',
    demoCount: 3,
  },
  {
    slug: 'risk-and-return',
    title: 'Risk and Return',
    shortTitle: 'Risk and Return',
    description: 'Find out why averages mislead when returns compound, watch the range of outcomes spread with time, and reorder real returns under a retiree',
    demoCount: 3,
  },
  {
    slug: 'diversification',
    title: 'Diversification',
    shortTitle: 'Diversification',
    description: 'Mix two assets at any correlation, find the risk that no number of shares removes, build portfolios against the efficient frontier, and watch correlations change',
    demoCount: 4,
  },
  {
    slug: 'the-market-portfolio',
    title: 'The Market Portfolio',
    shortTitle: 'The Market',
    description: 'Measure beta on real funds, add a risk-free asset to the frontier, hold the CAPM up against eighty-six years of evidence, and do the arithmetic of index funds',
    demoCount: 4,
  },
  {
    slug: 'efficient-markets',
    title: 'Efficient Markets',
    shortTitle: 'Efficient Markets',
    description: 'Set real prices beside shuffled ones and coin tosses, look for patterns in daily returns, count lucky managers, and rerun Shiller’s test of excess volatility',
    demoCount: 4,
  },
  {
    slug: 'options',
    title: 'Options',
    shortTitle: 'Options',
    description: 'Draw the payoff of any call or put, prove put–call parity by building the same thing twice, and assemble new payoffs from pieces',
    demoCount: 3,
  },
  {
    slug: 'pricing-options',
    title: 'Pricing Options',
    shortTitle: 'Pricing Options',
    description: 'Copy an option with shares and a loan, grow the binomial tree until it meets Black–Scholes, and hedge a sold call day by day',
    demoCount: 4,
  },
  {
    slug: 'fat-tails-and-leverage',
    title: 'Fat Tails and Leverage',
    shortTitle: 'Tails and Leverage',
    description: 'Compare real daily returns with a bell curve, buy with borrowed money through 2008, and take apart the balance sheet of Long-Term Capital Management',
    demoCount: 3,
  },
  {
    slug: 'how-much-to-bet',
    title: 'How Much to Bet',
    shortTitle: 'How Much to Bet',
    description: 'Find the stake that grows money fastest, race careful and reckless bettors through the same luck, and see why many stop at half of Kelly',
    demoCount: 3,
  },
];

'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { AuctionSimulator } from '@/components/GameTheory/AuctionSimulator';

export default function AuctionsPage() {
  return (
    <GameTheoryPageLayout slug="auctions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Auctions as Games
        </h2>
        <p className="text-foreground/80">
          Four ways to sell an item, four different ways to bid. Yet on average the seller takes
          home the same amount.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Revenue Equivalence
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the number of bidders and trials, then press Run Auctions. Watch the revenue
          distributions of all four formats converge on the same average.
        </p>
        <AuctionSimulator />
        <DeepDive title="Auctions as Games" accentColor="emerald">
          <p>
            An auction is a game where bidders compete to buy an item. Each bidder
            has a private valuation — the most they&apos;re willing to pay — and must
            decide how much to bid. Different auction formats produce different
            strategic incentives.
          </p>
          <p>
            The four standard formats are: <strong>English</strong> (ascending price),
            <strong> Dutch</strong> (descending price), <strong>first-price sealed-bid</strong>
            (highest bid wins, pays their bid), and <strong>Vickrey</strong> (highest bid
            wins, pays the <em>second</em>-highest bid).
          </p>
          <p>
            One of the most surprising results in auction theory: under standard
            assumptions (risk-neutral bidders, independent private values), all four
            formats generate the <strong>same expected revenue</strong> for the seller.
          </p>
        </DeepDive>
        <DeepDive title="Strategic Differences" accentColor="emerald">
          <ul className="space-y-3 text-sm">
            <li>
              <strong>Vickrey (second-price):</strong> Truth-telling is a dominant strategy.
              You should always bid your true valuation, because you only pay the
              second-highest bid if you win.
            </li>
            <li>
              <strong>First-price:</strong> Bidders shade their bids below their valuations.
              When valuations are drawn independently and uniformly, as in this simulator,
              the optimal bid in a Bayesian Nash equilibrium is (n-1)/n of your valuation
              with n bidders.
            </li>
            <li>
              <strong>English:</strong> Strategically equivalent to Vickrey — the winner
              pays just above the second-highest valuation.
            </li>
            <li>
              <strong>Dutch:</strong> Strategically equivalent to first-price — you must
              decide when to stop the clock, just like choosing a sealed bid.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Revenue equivalence</strong> — all standard auctions yield the same expected revenue</li>
          <li><strong>Vickrey insight</strong> — second-price auctions make honesty the best policy</li>
          <li><strong>Bid shading</strong> — in first-price auctions, rational bidders bid below their valuation</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}

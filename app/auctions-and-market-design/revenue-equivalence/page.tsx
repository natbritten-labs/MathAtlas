import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RevenueRace } from '@/components/AuctionsAndMarketDesign/RevenueEquivalence/RevenueRace';
import { BrokenEquivalence } from '@/components/AuctionsAndMarketDesign/RevenueEquivalence/BrokenEquivalence';
import { AsymmetricBids } from '@/components/AuctionsAndMarketDesign/RevenueEquivalence/AsymmetricBids';

export const metadata: Metadata = {
  title: 'Revenue Equivalence | Auctions and Market Design | MathAtlas',
  description:
    'Monte Carlo verification that English, Dutch, first-price and second-price auctions earn the same on average, and how risk aversion and asymmetric bidders break the theorem.',
};

export default function RevenueEquivalencePage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="revenue-equivalence">
      <PageHeader title="Revenue Equivalence" theme="amber">
        <p>
          A seller choosing between auction formats wants to know which earns most. Under a clean set of assumptions the answer is startling:
          it makes no difference. Every standard auction earns the same on average. The theorem is most useful for what it says when its
          assumptions fail, because that is where the choice of format starts to matter.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Race"
          theme="amber"
          description={
            <p>
              Press Play. Each format sells to its own stream of fresh bidders, and each line is that format’s running average revenue. Watch them
              settle on the dashed white line, then compare the two histograms below.
            </p>
          }
        />
        <RevenueRace />
        <DeepDive title="The Theorem" accentColor="amber">
          <p>
            Suppose bidders are risk neutral, their values are independent draws from one continuous distribution, the item goes to the highest
            value, and a bidder with the lowest possible value expects to pay nothing. Then every auction format has the same expected revenue,
            and every bidder of a given value expects the same payment in all of them. Vickrey noticed it for the four classic formats in 1961;
            Roger Myerson (1981) and, independently, John Riley and William Samuelson (1981) proved the general version.
          </p>
          <p>
            The reason is that a bidder’s expected payment is pinned down by her probability of winning at each value. If you win with
            probability P(v) when your value is v, incentive compatibility forces your expected payment to be v·P(v) − ∫₀ᵛ P(x) dx. Every auction
            that gives the item to the highest value has the same P(v) = F(v)<sup>n−1</sup>, so the same payments. With uniform values the
            common revenue is the expected second-highest value, (n−1)/(n+1).
          </p>
          <p>
            Equal means do not mean equal risks. First-price revenue is the winner’s shaded bid, which varies much less than the second-highest
            value, so a risk-averse seller would prefer it. The auctions lesson in{' '}
            <Link href="/game-theory/auctions" className="text-module hover:underline">
              Game Theory
            </Link>{' '}
            shows the four averages on a single run; here each format draws its own bidders, and the next two demos break the theorem.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Breaking It"
          theme="amber"
          description={
            <p>
              Pick an assumption to break. Slide ρ down to make bidders risk averse, or ω up to make one bidder stronger, and press Simulate to drop
              dots from 5,000 real auctions onto the exact curves.
            </p>
          }
        />
        <BrokenEquivalence />
        <DeepDive title="Risk Aversion and Asymmetry" accentColor="amber">
          <p>
            <strong>Risk aversion.</strong> In a second-price auction bidding your value is dominant whatever your attitude to risk, so
            risk-averse bidders bid the same as risk-neutral ones. In a first-price auction, shading is a gamble: shade more and you keep more if
            you win but win less often. A risk-averse bidder gives up some expected profit to win more reliably, and bids higher. With utility
            x<sup>ρ</sup> and uniform values the equilibrium bid rises from (n−1)/n to (n−1)/(n−1+ρ) of value, so the first-price auction earns
            more. Charles Holt (1980), writing about procurement contracts, and Riley and Samuelson (1981) derived this ranking.
          </p>
          <p>
            <strong>Asymmetry.</strong> When bidders’ values come from different distributions, no general ranking exists. Depending on the
            distributions, either format can earn more. Eric Maskin and John Riley worked out the general theory in “Asymmetric Auctions”
            (Review of Economic Studies, 2000). With uniform distributions on [0, ω] and [0, 1], the case shown here, the first-price auction
            earns more.
          </p>
          <p>
            Other assumptions matter too. When values are correlated, or the item has a common value, Paul Milgrom and Robert Weber (1982)
            showed that the English auction earns more than the second-price auction, which earns more than the first-price: the more a format
            reveals about others’ information, the less the winner fears overpaying. See{' '}
            <Link href="/auctions-and-market-design/winners-curse" className="text-module hover:underline">
              The Winner’s Curse
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Strong Bidder and a Weak One"
          theme="amber"
          description={
            <p>
              On the left, the two bidders’ equilibrium bids; on the right, random pairs of values coloured by who wins the first-price auction.
              Raise ω and watch the rose region, where the item goes to the bidder who values it less, grow.
            </p>
          }
        />
        <AsymmetricBids />
        <DeepDive title="An Exact Equilibrium" accentColor="amber">
          <p>
            Asymmetric first-price auctions rarely have closed-form equilibria. The uniform case is an exception, found by James Griesmer,
            Richard Levitan and Martin Shubik in 1967 and set out in Vijay Krishna’s Auction Theory (2002, §4.3). Its inverse bid functions are
            φ<sub>strong</sub>(b) = 2b/(1 − kb²) and φ<sub>weak</sub>(b) = 2b/(1 + kb²) with k = 1 − 1/ω². Both bidders bid at most ω/(1 + ω).
          </p>
          <p>
            The weak bidder bids more at every value. She faces a rival who usually values the item more, so she has to bid hard to have any
            chance. The strong bidder, knowing she will usually win, can afford to shade. Different bid functions mean the highest bid need not
            come from the highest value: the first-price auction becomes <em>inefficient</em>, while the second-price auction still gives the
            item to the higher value every time. A seller who wants revenue and a government that wants the licence in the right hands can
            disagree about the format.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>With risk-neutral, symmetric bidders and independent private values, all standard auctions earn the same on average.</li>
          <li>The mean is the same but the spread is not: first-price revenue is far less risky for the seller.</li>
          <li>Risk-averse bidders bid more in first-price auctions, so first price then earns more.</li>
          <li>With asymmetric bidders the formats differ, and the first-price auction can give the item to the wrong bidder.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

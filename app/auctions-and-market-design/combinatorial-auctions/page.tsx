import React from 'react';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { VcgCalculator } from '@/components/AuctionsAndMarketDesign/Combinatorial/VcgCalculator';
import { VcgFailures } from '@/components/AuctionsAndMarketDesign/Combinatorial/VcgFailures';
import { WinnerDetermination } from '@/components/AuctionsAndMarketDesign/Combinatorial/WinnerDetermination';

export const metadata: Metadata = {
  title: 'Combinatorial Auctions and VCG | Auctions and Market Design | MathAtlas',
  description:
    'Bid on packages of items, compute Vickrey–Clarke–Groves prices live, and see why the elegant mechanism is rarely used: it can earn nothing, punish new bidders and reward fake ones, and finding the winners is NP-hard.',
};

export default function CombinatorialAuctionsPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="combinatorial-auctions">
      <PageHeader title="Combinatorial Auctions and VCG" theme="amber">
        <p>
          When items are worth more together than apart, bidders want to bid on packages: a delivery firm wants a whole network of
          routes, a mobile carrier adjacent spectrum blocks, an airline matching take-off and landing slots. There is a mechanism
          that makes honest package bidding the best strategy for everyone. It is beautiful, it is almost never used, and this
          lesson computes why.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A VCG Calculator"
          theme="amber"
          description={
            <p>
              Five bidders each bid on a package of items A, B and C. Toggle the items each wants and drag the bids. The squares
              show who wins what; outlines are bids and filled bars what each winner pays.
            </p>
          }
        />
        <VcgCalculator />
        <DeepDive title="Paying for the Harm You Do" accentColor="amber">
          <p>
            The Vickrey–Clarke–Groves mechanism generalises William Vickrey’s second-price auction (1961), using ideas Edward Clarke
            (“Multipart Pricing of Public Goods”, Public Choice, 1971) and Theodore Groves (“Incentives in Teams”, Econometrica,
            1973) developed for public projects. It has two steps. First, choose the allocation that maximises the total of the
            accepted bids. Second, charge each winner the externality she imposes: the best total the others could have achieved
            without her, minus what they actually get.
          </p>
          <p>
            Her bid changes which allocation is chosen, but not the first term of her price, the best the others could do without
            her. So her payoff is (her true value) + (others’ total) − (a constant she cannot affect). She therefore wants the allocation that maximises
            the true total, and the mechanism picks it when she bids truthfully. Truth-telling is a dominant strategy and the
            outcome is efficient. With one item it is exactly the second-price auction: the winner’s removal lets the runner-up win,
            so she pays the runner-up’s bid.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Lovely but Lonely"
          theme="amber"
          description={
            <p>
              Pick one of the three stories and drag its slider. Every point of every curve is a fresh VCG computation on three bids.
            </p>
          }
        />
        <VcgFailures />
        <DeepDive title="Why VCG Is Rarely Used" accentColor="amber">
          <p>
            Lawrence Ausubel and Paul Milgrom catalogued the problems in “The Lovely but Lonely Vickrey Auction” (in Combinatorial
            Auctions, edited by Cramton, Shoham and Steinberg, MIT Press, 2006). When items are complements, VCG revenue can be very
            low or zero even with healthy competition. Revenue can fall when a bidder is added, which also means losing bidders can
            collude profitably by raising their bids. And a single bidder can gain by bidding under several names, a shill strategy
            that no seller can easily police. Earlier, Michael Rothkopf, Thomas Teisberg and Edward Kahn had asked “Why Are Vickrey
            Auctions Rare?” (Journal of Political Economy, 1990), pointing also to bidders’ reluctance to reveal their true values to
            an auctioneer who might cheat or to rivals in later negotiations.
          </p>
          <p>
            All these failures share a cause: VCG prices can lie outside the <em>core</em>. An outcome is in the core if no group of
            bidders could offer the seller a deal she prefers. Robert Day and Paul Milgrom proposed core-selecting auctions
            (“Core-selecting package auctions”, International Journal of Game Theory, 2008): pick the efficient allocation, then
            the core prices closest to VCG. They give up exact truthfulness in exchange for prices nobody can undercut, and versions
            have been used to price the final round of combinatorial clock auctions for spectrum in several countries.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finding the Winners"
          theme="amber"
          description={
            <p>
              The exact search runs live on random package bids for one to seven bidders. Add items and bids and compare the amber
              count of work done with the violet count of possible allocations.
            </p>
          }
        />
        <WinnerDetermination />
        <DeepDive title="An NP-Hard Problem" accentColor="amber">
          <p>
            Choosing the winning package bids is a weighted set-packing problem: pick disjoint sets with the largest total weight.
            Michael Rothkopf, Aleksandar Pekeč and Ronald Harstad showed in 1998 that it is NP-hard in general (“Computationally
            Manageable Combinational Auctions”, Management Science), and identified special package structures that can be solved
            fast. VCG makes things worse, because each winner’s price needs another full optimisation without her.
          </p>
          <p>
            In practice, integer-programming solvers handle real auctions with thousands of package bids, because real bids have
            structure that random worst cases lack. Designers also limit which packages may be bid on, or, as in the clock phase of
            a combinatorial clock auction, let prices do most of the work before any optimisation is needed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>VCG picks the allocation with the greatest total value and charges each winner the value the others lose because of her.</li>
          <li>Truthful bidding is then a dominant strategy, and with one item VCG is the second-price auction.</li>
          <li>
            With complements VCG can earn nothing, can earn less when bidders are added, and rewards bidding under fake names: its
            prices can lie outside the core.
          </li>
          <li>Core-selecting auctions trade a little truthfulness for prices no group of losers would undercut.</li>
          <li>Finding the winning package bids is NP-hard in general.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

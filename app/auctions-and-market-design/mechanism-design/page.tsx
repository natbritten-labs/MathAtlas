import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RevelationPrinciple } from '@/components/AuctionsAndMarketDesign/Mechanism/RevelationPrinciple';
import { BilateralTrade } from '@/components/AuctionsAndMarketDesign/Mechanism/BilateralTrade';
import { DoubleAuctionBuyer } from '@/components/AuctionsAndMarketDesign/Mechanism/DoubleAuctionBuyer';

export const metadata: Metadata = {
  title: 'Mechanism Design | Auctions and Market Design | MathAtlas',
  description:
    'The revelation principle, and what no mechanism can do: the Myerson–Satterthwaite theorem that some gains from trade between a buyer and a seller must always be lost, computed for posted prices, double auctions and VCG.',
};

export default function MechanismDesignPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="mechanism-design">
      <PageHeader title="Mechanism Design" theme="amber">
        <p>
          Game theory takes the rules as given and asks how people will play. Mechanism design runs the other way: decide the
          outcome you want, then find rules under which self-interested people, each holding private information, will produce it.
          Every auction and matching procedure in this module is a mechanism. This lesson is about the general theory, its most
          useful simplification, and its most famous impossibility.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Revelation Principle"
          theme="amber"
          description={
            <p>
              Two ways to run a first-price auction by asking for your value. Slide the report away from your true value and
              watch your expected profit in each: green, where the mechanism bids for you, and rose, where you pay what you
              report.
            </p>
          }
        />
        <RevelationPrinciple />
        <DeepDive title="Why Designers Only Need Truthful Mechanisms" accentColor="amber">
          <p>
            A mechanism can be anything: sealed bids, ascending clocks, rounds of haggling. The revelation principle says that for
            any of them, and any equilibrium people play in it, there is a direct mechanism with the same outcomes in which each
            person simply reports her private information and telling the truth is an equilibrium. The direct mechanism just
            computes what each person would have done and does it for her. If lying paid in the direct version, the same lie
            would have paid in the original game, contradicting equilibrium.
          </p>
          <p>
            Versions of the idea appear in Allan Gibbard (1973) for dominant strategies, and in Partha Dasgupta, Peter Hammond and
            Eric Maskin (1979), Bengt Holmström (1977) and Roger Myerson (1979) for Bayesian equilibrium. Its power is that the
            search for the best mechanism becomes a search over truthful direct mechanisms, which is an optimisation problem.
            Myerson’s optimal auction is the result of exactly such a search.
          </p>
          <p>
            Leonid Hurwicz, who framed the field in the 1960s and 1970s and introduced incentive compatibility, Maskin and Myerson
            shared the 2007 Nobel Prize “for having laid the foundations of mechanism design theory”. Hurwicz was 90, the oldest
            Nobel laureate in any field at the time.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Myerson and Satterthwaite: Gains That Must Be Lost"
          theme="amber"
          description={
            <p>
              A seller with a private cost meets a buyer with a private value. Choose a mechanism, add meetings, and watch which
              ones trade: green dots trade, rose dots would have gained from trade but did not. Then pick VCG and read its
              subsidy.
            </p>
          }
        />
        <BilateralTrade />
        <DeepDive title="The Impossibility Theorem" accentColor="amber">
          <p>
            Roger Myerson and Mark Satterthwaite, “Efficient Mechanisms for Bilateral Trading” (Journal of Economic Theory, 1983):
            when a buyer’s value and a seller’s cost are private and their ranges overlap, no mechanism is at once efficient
            (trade exactly when the value exceeds the cost), incentive compatible (truth-telling is an equilibrium), individually
            rational (both sides join voluntarily) and budget balanced (no money comes in from outside or is thrown away).
          </p>
          <p>
            The proof runs through the revelation principle and the same payment identity behind revenue equivalence. Any
            efficient, truthful mechanism must pay each side, in expectation, as if it were VCG, which hands each trader the whole
            gains from trade. With both values uniform on $0–$100 that costs an expected $16.67 per meeting more than it collects:
            exactly the expected gains. Something has to give, and with balance and voluntary participation required, efficiency
            gives.
          </p>
          <p>
            Myerson and Satterthwaite also found the best that can be done. In this uniform case the optimal mechanism trades
            exactly when the value exceeds the cost by at least a quarter of the range, for expected gains of 9/64 of the range
            against the efficient 1/6, about 84%. Kalyan Chatterjee and William Samuelson (1983) had shown that the
            split-the-difference double auction has an equilibrium with exactly this outcome. The lost value is a real cost of
            private information, related to the market failures in{' '}
            <Link href="/lemons-and-signals" className="text-module hover:underline">
              Lemons and Signals
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Haggle as the Buyer"
          theme="amber"
          description={
            <p>
              You bid, the seller asks, and if your bid covers the ask you trade at the midpoint. Set your value and your bid, read
              the green expected-gain curve, and trade with twenty sellers at a time.
            </p>
          }
        />
        <DoubleAuctionBuyer />
        <DeepDive title="What a Designer Can and Cannot Do" accentColor="amber">
          <p>
            In the double auction each side shades: the buyer bids less than her value and the seller asks more than his cost,
            because each one’s report moves the price. The shading is what loses the rose trades in the bilateral-trade demo. A
            designer can remove the incentive to shade with VCG, but only by paying a subsidy, or keep the budget balanced and
            accept the loss. The theorem says there is no third way.
          </p>
          <p>
            The same tension runs through the rest of this module. Vickrey’s auction makes truth dominant because the seller is a
            residual claimant who absorbs the difference; VCG’s problems in combinatorial auctions come from the same payments; and
            in voting, where no money changes hands at all, the{' '}
            <Link href="/social-choice" className="text-module hover:underline">
              Gibbard–Satterthwaite theorem
            </Link>{' '}
            (Satterthwaite again) says every reasonable rule with three or more candidates can be manipulated. Market design lives
            in the space these theorems leave open: in large markets, with the right side proposing, or with a little money from
            outside, the losses can be made small.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The revelation principle: any equilibrium outcome of any mechanism is reached by a direct mechanism in which telling the truth is optimal.</li>
          <li>Myerson–Satterthwaite: with private values, no voluntary, truthful, budget-balanced mechanism trades efficiently between a buyer and a seller.</li>
          <li>VCG trades efficiently and truthfully but needs a subsidy equal to the gains from trade; the best balanced mechanism captures 9/64 out of 1/6.</li>
          <li>Hurwicz, Maskin and Myerson shared the 2007 Nobel Prize for founding mechanism design.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RoundsVsBots } from '@/components/AuctionsAndMarketDesign/FirstPrice/RoundsVsBots';
import { ProfitHill } from '@/components/AuctionsAndMarketDesign/FirstPrice/ProfitHill';
import { BidFunctions } from '@/components/AuctionsAndMarketDesign/FirstPrice/BidFunctions';

export const metadata: Metadata = {
  title: 'Bidding in a First-Price Auction | Auctions and Market Design | MathAtlas',
  description:
    'How much to shade your bid when you pay what you bid: play rounds against equilibrium bidders, climb the expected-profit hill, and see equilibrium bid functions for any number of bidders.',
};

export default function FirstPriceBiddingPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="first-price-bidding">
      <PageHeader title="Bidding in a First-Price Auction" theme="amber">
        <p>
          When the winner pays her own bid, bidding what the item is worth to you guarantees you nothing: win, and you have paid exactly its
          value. So everyone shades. Shade too little and you overpay; shade too much and you lose to someone who wanted it less. Government
          procurement, most sealed tenders, and the Dutch flower clocks all work this way.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Against the Bots"
          theme="amber"
          description={
            <p>
              Each round you get a new value. Bid by hand and submit, or give the computer a rule, such as bidding 90% of your value, and play 500
              rounds. The amber line is your running profit, the emerald line what the equilibrium bid would have made on the same draws.
            </p>
          }
        />
        <RoundsVsBots />
        <DeepDive title="What the Rivals Are Doing" accentColor="amber">
          <p>
            The bots play the symmetric Bayesian Nash equilibrium. Each has a value drawn uniformly between $0 and $100 and bids (n−1)/n of it:
            half with one rival, two thirds with two, nine tenths with nine. Against them your best bid is the same fraction of your own value,
            which is what makes it an equilibrium: nobody can gain by changing her rule while the others keep theirs.
          </p>
          <p>
            In equilibrium a bidder with value v expects to earn v<sup>n</sup>/n per auction: she wins with probability v<sup>n−1</sup> and
            keeps v/n when she does. Averaged over values that is 1/(n(n+1)) of the value scale, about $8.33 per auction with three bidders. It
            falls fast as bidders are added, which is why sellers like competition.
          </p>
          <p>
            Real people bid more than this. In laboratory first-price auctions bids are consistently above the risk-neutral equilibrium; the
            usual explanation is risk aversion, which the{' '}
            <ModuleLink href="/auctions-and-market-design/revenue-equivalence">
              Revenue Equivalence
            </ModuleLink>{' '}
            lesson explores.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Expected-Profit Hill"
          theme="amber"
          description={
            <p>
              Your expected profit is the chance of winning times what you keep if you win. Drag your bid along the amber hill and watch the two
              dashed curves pull against each other; then change your value and the number of bidders.
            </p>
          }
        />
        <ProfitHill />
        <DeepDive title="Deriving the Equilibrium Bid" accentColor="amber">
          <p>
            Suppose every rival bids β(x) = c·x for some c. A bid b beats one rival when her value is below b/c, which happens with probability
            b/c, and beats all n − 1 of them with probability (b/c)<sup>n−1</sup>. Your expected profit is (v − b)(b/c)<sup>n−1</sup>. Setting
            the derivative to zero gives −(b/c)<sup>n−1</sup> + (v − b)(n − 1)b<sup>n−2</sup>/c<sup>n−1</sup> = 0, so b = (n−1)v/n. Your best
            response is (n−1)/n of your value whatever c is, and if everyone uses it, c = (n−1)/n is consistent.
          </p>
          <p>
            At the summit the marginal trade-off balances: a slightly higher bid wins a few more auctions, each worth v − b, and costs that extra
            amount on every auction you would have won anyway. Above the summit the second effect dominates; below it, the first.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bid Functions"
          theme="amber"
          description={
            <p>
              Each curve is the equilibrium bid for every value, for a different number of bidders; the amber one is yours. Slide the number of
              bidders and how values are spread, and check the closed form against the white dots from the general integral.
            </p>
          }
        />
        <BidFunctions />
        <DeepDive title="Bid What You Expect to Beat" accentColor="amber">
          <p>
            For any distribution F of values, the symmetric equilibrium is β(v) = v − ∫₀ᵛ F(x)<sup>n−1</sup> dx / F(v)<sup>n−1</sup>, which equals
            the expected value of the highest rival’s value, given that it is below yours. In words: imagine you have won, and bid what you
            expect the strongest of the others to have been worth. That is exactly what you would pay in a second-price auction, which is one
            way to see why the two formats earn the same on average.
          </p>
          <p>
            Vickrey worked out the uniform case in 1961. The general characterisation is due to Roger Myerson (1981) and to John Riley and
            William Samuelson (1981), who reached it independently. The amount of shading shrinks as competition grows and as strong rivals
            become more likely; with ten uniform bidders you bid 90% of your value.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a first-price auction bidding your value earns nothing; you must shade.</li>
          <li>Expected profit is chance of winning × margin, a hill with its top at (n−1)/n of your value for uniform values.</li>
          <li>The equilibrium bid is the expected highest rival value given that you win, so more competition means less shading.</li>
          <li>Unlike the second-price auction, the right bid depends on who you are bidding against.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

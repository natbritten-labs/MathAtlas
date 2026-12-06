import React from 'react';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SearchPage } from '@/components/AuctionsAndMarketDesign/Ads/SearchPage';
import { EnvyFree } from '@/components/AuctionsAndMarketDesign/Ads/EnvyFree';
import { Sawtooth } from '@/components/AuctionsAndMarketDesign/Ads/Sawtooth';

export const metadata: Metadata = {
  title: 'Ad Auctions | Auctions and Market Design | MathAtlas',
  description:
    'The generalised second-price auction behind search ads: bid as an advertiser, see why truthful bidding is not optimal, find the envy-free equilibrium that matches VCG, and watch first-price bids cycle in a saw-tooth.',
};

export default function AdAuctionsPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="ad-auctions">
      <PageHeader title="Ad Auctions" theme="amber">
        <p>
          Every time someone searches the web, an auction decides which ads appear above the results and in what order, in a
          fraction of a second. Hundreds of billions of dollars a year flow through these auctions. Their design was not taken from
          a textbook: it evolved by trial and error, and economists caught up afterwards.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Buying a Slot"
          theme="amber"
          description={
            <p>
              You are the amber advertiser. Set what a click is worth to you, press Bid my value, then Best bid, and compare your
              profit. Try raising your quality score too.
            </p>
          }
        />
        <SearchPage />
        <DeepDive title="The Generalised Second-Price Auction" accentColor="amber">
          <p>
            A search page has several ad positions, and higher ones get more clicks. Advertisers bid a price per click. In the
            generalised second-price auction (GSP) the ads are ranked by bid, or by bid times a quality score that estimates how
            likely the ad is to be clicked, and each ad pays per click the minimum it would have needed to keep its position: the
            score of the ad below it divided by its own quality. With one slot this is exactly Vickrey’s second-price auction.
          </p>
          <p>
            With several slots it is not. Paying the next bid makes your price depend on others, not on your bid, as in Vickrey’s
            auction, but your bid still chooses which slot you get, and a lower slot may be worth more to you once its lower price is
            counted. So bidding your value is not a dominant strategy, as the profit curve shows. Google introduced pay-per-click
            pricing with its AdWords Select system in February 2002, and the second-price rule spread across the industry.
          </p>
          <p>
            Quality scores matter as much as bids. Ranking by bid × predicted click rate maximises the platform’s expected revenue per
            search for given bids, and it rewards relevant ads: a higher quality score lets an advertiser win a better slot for a
            lower price per click.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Envy-Free Equilibrium"
          theme="amber"
          description={
            <p>
              Five advertisers, three slots. Switch between truthful bids and the equilibrium bids and watch the red deviation gains
              vanish and the gold GSP prices meet the violet VCG prices. Press New advertisers to try other values.
            </p>
          }
        />
        <EnvyFree />
        <DeepDive title="Edelman, Ostrovsky and Schwarz" accentColor="amber">
          <p>
            In 2007 two papers analysed GSP: Benjamin Edelman, Michael Ostrovsky and Michael Schwarz, “Internet Advertising and the
            Generalized Second-Price Auction: Selling Billions of Dollars Worth of Keywords” (American Economic Review), and Hal
            Varian, “Position Auctions” (International Journal of Industrial Organization). Both noticed that advertisers can change
            their bids at any time and observe each other, so a natural prediction is an outcome where no advertiser would want to
            swap positions and prices with another: a <em>locally envy-free</em> equilibrium, which Varian called symmetric.
          </p>
          <p>
            EOS showed that GSP has such an equilibrium in which every advertiser’s position and payment are exactly the same as in
            the VCG auction for positions, where each pays for the value of the clicks she takes away from those below. In it, the advertiser in slot
            k bids b<sub>k</sub> = (α<sub>k</sub>/α<sub>k−1</sub>) b<sub>k+1</sub> + (1 − α<sub>k</sub>/α<sub>k−1</sub>) v<sub>k</sub>: the bid at which she would be exactly indifferent between her own slot at its price
            and moving up to slot k − 1 at the price paid there. The equilibrium is efficient, and among envy-free equilibria it gives the seller the least revenue. GSP and
            VCG differ in the rules, but in this equilibrium not in the outcome.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Saw-Tooth"
          theme="amber"
          description={
            <p>
              Before GSP, ads were sold at first price. Watch two advertisers outbid each other a step at a time and then collapse;
              bring their values together and apart, and change the bid increment.
            </p>
          }
        />
        <Sawtooth />
        <DeepDive title="Overture’s Bidding Wars" accentColor="amber">
          <p>
            In February 1998 GoTo.com, later renamed Overture and bought by Yahoo!, introduced the idea of selling search ads by auction, at a
            price per click. The first design was a generalised first-price auction: each advertiser paid its own bid. Bids could be
            changed at any time, and an advertiser who held the top slot could always save money by lowering its bid to just above
            the next one. Edelman and Ostrovsky found the consequence in Overture’s data: bids rose by small increments as advertisers
            leapfrogged each other, then crashed when one gave up, then rose again (“Strategic bidder behavior in sponsored search
            auctions”, Decision Support Systems, 2007). The first-price auction has no pure-strategy equilibrium in this setting.
          </p>
          <p>
            The cycles wasted the advertisers’ effort, kept prices unstable, and invited robots that rebid constantly. Paying the next
            bid instead removed the gain from lowering a winning bid, which is why the second-price rule took over. Overture itself
            moved to second pricing as well.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Search ads are sold by ranking bid × quality and charging each ad the least bid that keeps its position: GSP.</li>
          <li>With one slot GSP is the Vickrey auction; with several, bidding your value is not a dominant strategy.</li>
          <li>GSP has a locally envy-free equilibrium with exactly VCG’s positions and payments (Edelman, Ostrovsky and Schwarz; Varian).</li>
          <li>The first-price rule it replaced produced saw-tooth bidding cycles with no stable outcome.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

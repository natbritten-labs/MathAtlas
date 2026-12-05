import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { JarOfCoins } from '@/components/AuctionsAndMarketDesign/WinnersCurse/JarOfCoins';
import { OilLeases } from '@/components/AuctionsAndMarketDesign/WinnersCurse/OilLeases';
import { ShadingCurves } from '@/components/AuctionsAndMarketDesign/WinnersCurse/ShadingCurves';

export const metadata: Metadata = {
  title: 'The Winner’s Curse | Auctions and Market Design | MathAtlas',
  description:
    'Why winning a common-value auction is bad news: auction a jar of coins, bid on simulated oil leases, and compute how far below your estimate to bid as competition grows.',
};

export default function WinnersCursePage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="winners-curse">
      <PageHeader title="The Winner’s Curse" theme="amber">
        <p>
          Some prizes are worth the same to everyone, but nobody knows exactly how much: the oil under a tract of seabed, the coins in a jar,
          the audience a film rights deal will bring. Each bidder has an estimate. Even if every estimate is honest, the auction picks out the
          most optimistic one, and winning is the news that you were probably too optimistic.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Jar of Coins"
          theme="amber"
          description={
            <p>
              A jar holding $80 goes to the highest bidder, and every bidder bids an honest guess. Auction one jar, then a hundred, and compare the
              sky histogram of all guesses with the amber histogram of the winning ones.
            </p>
          }
        />
        <JarOfCoins />
        <DeepDive title="Selection, Not Stupidity" accentColor="amber">
          <p>
            No bidder in the demo is biased; each guess is the true value plus a symmetric error. The bias comes from conditioning on winning.
            The winner is the bidder with the largest error, and the expected largest of n errors spread uniformly over ±e is e(n−1)/(n+1). With
            eight bidders guessing within ±$20, the winning guess is $15.56 too high on average.
          </p>
          <p>
            Max Bazerman and William Samuelson ran the experiment with real jars of coins in MBA classes and published it as “I Won the Auction
            But Don’t Want the Prize” (Journal of Conflict Resolution, 1983). Every jar was worth $8.00. The students’ average estimate was only $5.13, yet across 48 auctions
            the average winning bid was $10.01, a loss of $2.01 to the winner: the auction had selected the overestimates. Experiments by John
            Kagel and Dan Levin (American Economic Review, 1986) found that experienced bidders came close to the theory in groups of three or
            four, but in groups of six or seven they bid too aggressively and lost money.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bidding for Oil"
          theme="amber"
          description={
            <p>
              You run an oil company bidding for offshore leases. Your geologists give an honest estimate; choose how far below it to bid, then bid on
              one lease at a time or on 200, and compare your amber profit line with the rose line of bidding your estimate.
            </p>
          }
        />
        <OilLeases />
        <DeepDive title="The Gulf of Mexico Leases" accentColor="amber">
          <p>
            The name comes from the oil industry. Ed Capen of Atlantic Richfield and his colleagues Bob Clapp and Bill Campbell argued in “Competitive
            Bidding in High-Risk Situations” (Journal of Petroleum Technology, 1971) that companies bidding for US offshore leases in the Gulf of
            Mexico had earned unexpectedly low returns, and that the reason was structural. A company wins the tracts its geologists happen to
            overestimate. Their advice was to bid well below estimated value, and further below the more rivals there were.
          </p>
          <p>
            Robert Wilson had built the first formal model of such a <em>common-value</em> auction in 1969 (“Competitive Bidding with Disparate
            Information”, Management Science), and in 1977 showed that the equilibrium price can aggregate the bidders’ scattered information.
            Paul Milgrom and Robert Weber’s “A Theory of Auctions and Competitive Bidding” (Econometrica, 1982) combined private and common values
            in one framework. That work was cited when Milgrom and Wilson shared the 2020 Nobel prize.
          </p>
          <p>
            In equilibrium nobody is cursed: rational bidders shade by just enough. The curse is what happens to bidders who forget that winning is
            itself information.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Far to Shade"
          theme="amber"
          description={
            <p>
              Each line is the winner’s average profit when every bidder bids the same amount below her estimate; the amber one is for your number of
              bidders. Find the break-even point, add bidders, switch formats, and simulate to check the lines.
            </p>
          }
        />
        <ShadingCurves />
        <DeepDive title="More Competition, Lower Bids" accentColor="amber">
          <p>
            In a private-value auction more rivals mean you should bid more aggressively. In a common-value auction the opposite pressure appears:
            the more rivals, the more extreme the winning estimate, so the more you must discount your own estimate if you win. With everyone
            bidding estimate − d in a first-price auction, the winner breaks even at d = e(n−1)/(n+1), which rises towards e as n grows.
          </p>
          <p>
            The format matters too. In a second-price auction the winner pays the second-highest estimate, which overshoots by only e(n−3)/(n+1), so
            less shading is needed. An English auction reveals still more: each drop-out tells the remaining bidders something about the value.
            Milgrom and Weber showed that with affiliated values this makes bidders less afraid of the curse, so the English auction raises the most
            revenue, an argument the FCC weighed when it chose open, ascending auctions for spectrum (see{' '}
            <Link href="/auctions-and-market-design/spectrum-auctions" className="text-module hover:underline">
              Spectrum Auctions
            </Link>
            ).
          </p>
          <p>
            The same selection effect turns up beyond auctions: in{' '}
            <Link href="/lemons-and-signals" className="text-module hover:underline">
              Lemons and Signals
            </Link>
            , a buyer who gets a used car at a low price should ask why the seller accepted.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>When the prize is worth the same to all, honest estimates still produce a winner who overestimated.</li>
          <li>The winning estimate overshoots by e(n−1)/(n+1) on average, so it grows with the number of bidders.</li>
          <li>Rational bidders shade below their estimate, and shade more when there are more rivals.</li>
          <li>Formats that reveal more information, like the English auction, soften the curse.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

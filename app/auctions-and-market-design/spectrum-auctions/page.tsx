import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ExposureAuction } from '@/components/AuctionsAndMarketDesign/Spectrum/ExposureAuction';
import { ExposureMap } from '@/components/AuctionsAndMarketDesign/Spectrum/ExposureMap';
import { IncentiveClock } from '@/components/AuctionsAndMarketDesign/Spectrum/IncentiveClock';
import { FccRevenues } from '@/components/AuctionsAndMarketDesign/Spectrum/FccRevenues';

export const metadata: Metadata = {
  title: 'Spectrum Auctions | Auctions and Market Design | MathAtlas',
  description:
    'The simultaneous ascending auction the FCC first ran in 1994, the exposure problem it creates for bidders who need packages, the 2016–17 incentive auction’s reverse clock that repacked TV stations, and real FCC auction results.',
};

export default function SpectrumAuctionsPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="spectrum-auctions">
      <PageHeader title="Spectrum Auctions" theme="amber">
        <p>
          Until 1994 the US government gave radio licences away, first by hearings and then by lottery. Congress then allowed the
          Federal Communications Commission to sell them, and the FCC asked economists how. Licences are worth more in some
          combinations than others, and thousands of them must be sold at once. The answer, designed largely by Paul Milgrom and
          Robert Wilson, has been copied around the world, and the six FCC auctions charted below raised more than $170 billion between them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Exposure Problem"
          theme="amber"
          description={
            <p>
              A national bidder needs both licences; two local bidders want one each. Press Play with the starting values and watch
              the national bidder end up stuck with a single licence. Then move her limit and the locals’ values.
            </p>
          }
        />
        <ExposureAuction />
        <DeepDive title="The Simultaneous Ascending Auction" accentColor="amber">
          <p>
            Selling licences one at a time fails when they are complements: a bidder cannot know what to pay for Boston until she
            knows whether she will get New York. Milgrom and Wilson, with Preston McAfee, proposed selling them all at once in rounds.
            In each round anyone may raise the price on any licence; the standing high bids are posted; and the auction ends only
            when a round passes with no new bid on any licence. Prices rise together, so bidders learn what combinations will cost
            and can switch between substitutes as they go. Activity rules force bidders to bid early rather than wait and snipe. The
            FCC first used it for nationwide narrowband licences in July 1994.
          </p>
          <p>
            The design has a known weakness. A bidder who needs a package must bid on its parts, and if she wins some parts but not
            others she is left holding licences that are worth little on their own: the <em>exposure problem</em>. Anticipating it,
            she bids cautiously, and licences can go to bidders who value them less. In the demo the pair is worth $160 million to
            the national bidder but each licence alone only $30 million, so any price above $30 million on one licence is a bet on
            winning the other.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bidding Scared"
          theme="amber"
          description={
            <p>
              The same auction run on 400 random draws of the locals’ values. Slide the national bidder’s limit and compare the
              amber profit curve with the dashed package-bidding line; then make the locals stronger.
            </p>
          }
        />
        <ExposureMap />
        <DeepDive title="Package Bids and the Clock" accentColor="amber">
          <p>
            Letting bidders bid on packages, “A and B or nothing”, removes exposure. It creates other problems: deciding which
            package bids win is a hard optimisation problem, prices for packages are harder to explain, and small bidders face a{' '}
            <em>threshold problem</em>, each hoping the other will raise its bid enough to beat the package. See{' '}
            <Link href="/auctions-and-market-design/combinatorial-auctions" className="text-module hover:underline">
              Combinatorial Auctions and VCG
            </Link>
            .
          </p>
          <p>
            The <em>combinatorial clock auction</em> of Lawrence Ausubel, Peter Cramton and Paul Milgrom (2006) combines a clock
            phase, where an auctioneer raises prices on products with excess demand and bidders name the packages they want, with a
            final sealed round of package bids. Versions have been used for spectrum in the United Kingdom, Canada, Australia and
            elsewhere. Clock auctions also make collusion through coded bids, like the German example in{' '}
            <Link href="/auctions-and-market-design/multi-unit-auctions" className="text-module hover:underline">
              Selling Many Units
            </Link>
            , much
            harder, because bidders only say what they want at the posted prices.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Incentive Auction’s Reverse Clock"
          theme="amber"
          description={
            <p>
              Choose how many channels are left for television, press Play and watch the offers fall. Grey stations are still being
              offered money, numbered ones are back on air on that channel, and amber ones have been bought.
            </p>
          }
        />
        <IncentiveClock />
        <DeepDive title="Buying Back the Airwaves" accentColor="amber">
          <p>
            By 2012 mobile data needed more low-frequency spectrum, and the best of it was occupied by television stations, many with
            few viewers. Congress authorised a two-sided “incentive auction”: a reverse auction to buy broadcasters out, and a forward
            auction to sell the freed spectrum to mobile carriers. Paul Milgrom and Ilya Segal led the design. The reverse auction was
            a descending clock. Each station was offered a price proportional to its “volume”, a measure of its population and how
            many other stations it interferes with. As prices fell a station could drop out and keep broadcasting, but only if the
            stations staying on air could still be fitted into the remaining channels without interference.
          </p>
          <p>
            That check is a graph-colouring problem: stations are vertices, interference is an edge, channels are colours. See{' '}
            <Link href="/graph-theory" className="text-module hover:underline">
              Graph Theory
            </Link>{' '}
            for colouring. Deciding whether a graph can be coloured with k colours is NP-complete, and the real problem covered
            thousands of stations with interference rules that vary from pair to pair and channel to channel. Every price change
            needed a fresh feasibility check, one after another. Kevin Leyton-Brown, Milgrom and Segal describe the purpose-built
            SAT solver, SATFC, that answered them (“Economics and computer science of a radio spectrum reallocation”, PNAS, 2017).
            Each check had at most a minute; a problem left unsolved was treated as infeasible, which slightly raises costs but
            keeps the incentives intact. A station whose dropping out could not be shown feasible had its price frozen, and was
            bought.
          </p>
          <p>
            The FCC started with a clearing target of 126 MHz. When the forward auction did not raise enough to cover the reverse
            auction’s cost, the target was lowered stage by stage, and the fourth stage succeeded at 84 MHz. Bidding closed on March
            30, 2017: the forward auction raised $19.8 billion, $10.05 billion went to 175 winning stations, and more than $7 billion
            went to the US Treasury for deficit reduction (FCC, 2017).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Auctions Raised"
          theme="amber"
          description={
            <p>
              Real FCC results. Tap the bars, and switch to Auction 1 to see the ten licences sold in the very first spectrum auction.
            </p>
          }
        />
        <FccRevenues />
        <DeepDive title="A Nobel, and a Knock on the Door" accentColor="amber">
          <p>
            Milgrom and Wilson shared the 2020 Nobel Memorial Prize in Economic Sciences “for improvements to auction theory and
            inventions of new auction formats”. Wilson had been Milgrom’s doctoral adviser at Stanford, and they live across the
            street from each other. When the Nobel committee called in the early hours, Milgrom had turned his phone off for the
            night, so Wilson walked over and knocked on his door. Milgrom recalled in his Nobel interview: “My doorbell rang, and Bob
            Wilson … was knocking at my front door, because nobody was able to reach me.”
          </p>
          <p>
            The FCC figures here are gross winning bids; net figures subtract bidding credits given to small businesses and other
            adjustments. They are nominal dollars, not adjusted for inflation, and auctions sell very different amounts of spectrum,
            so totals are not prices per megahertz.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The simultaneous ascending auction sells many licences at once, letting prices and information develop together.</li>
          <li>
            A bidder who needs a package faces the exposure problem: winning only part of it can leave her with a loss, so she bids
            cautiously and value is lost.
          </li>
          <li>Package bids remove exposure but bring hard winner determination and the threshold problem.</li>
          <li>
            The 2016–17 incentive auction bought TV stations off the air with a descending clock that checked, by solving colouring
            problems, that the remaining stations could be repacked.
          </li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

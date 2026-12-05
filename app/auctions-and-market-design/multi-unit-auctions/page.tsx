import React from 'react';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BidBook } from '@/components/AuctionsAndMarketDesign/MultiUnit/BidBook';
import { DemandReduction } from '@/components/AuctionsAndMarketDesign/MultiUnit/DemandReduction';
import { GermanGsm } from '@/components/AuctionsAndMarketDesign/MultiUnit/GermanGsm';

export const metadata: Metadata = {
  title: 'Selling Many Units | Auctions and Market Design | MathAtlas',
  description:
    'Uniform-price, pay-as-bid and Vickrey auctions for identical units, why large bidders shade their bids on later units, and the 1999 German spectrum auction that ended in two rounds.',
};

export default function MultiUnitAuctionsPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="multi-unit-auctions">
      <PageHeader title="Selling Many Units" theme="amber">
        <p>
          Governments sell billions of dollars of bonds a week, electricity grids buy power every few minutes, and regulators sell
          blocks of radio spectrum by the dozen. These auctions sell many identical units at once, and a bidder who wants more than
          one unit faces a temptation that single-item auctions never create: her own bid can set the price she pays.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Bid Book"
          theme="amber"
          description={
            <p>
              Your two bids are amber, the rivals’ sky blue, and the units go to the bids left of the orange line. Switch between
              the three pricing rules, then lower your second bid and watch what happens to the price of your first unit.
            </p>
          }
        />
        <BidBook />
        <DeepDive title="Three Ways to Price Many Units" accentColor="amber">
          <p>
            Lay all the bids out from highest to lowest and the k highest win: the rules differ only in what winners pay. In a{' '}
            <em>pay-as-bid</em> (discriminatory) auction each winning bid pays itself, so bidders shade every bid as in a
            first-price auction. In a <em>uniform-price</em> auction everyone pays one market-clearing price, the highest losing
            bid. In the <em>Vickrey</em> auction, proposed in William Vickrey’s 1961 paper, a bidder who wins j units pays the j
            highest bids of other people that her bids displaced, which is exactly the harm she does to them.
          </p>
          <p>
            The uniform price looks like the multi-unit version of a second-price auction, and Milton Friedman proposed it for US
            Treasury bills on those grounds around 1959 to 1960, arguing that it would make bidders less afraid to bid aggressively. It is not. A bidder who wins one unit and loses another may find that her
            losing bid is the highest one, so it sets the price on the unit she won. Only the Vickrey rule makes truthful bidding
            dominant for bidders who want several units.
          </p>
          <p>
            The US Treasury experimented with uniform pricing for two- and five-year notes from September 1992 and, from November
            2, 1998, moved all its marketable securities auctions to a single price, citing broader distribution of awards and more
            aggressive bidding (Treasury press release RR-2782, October 1998). Most electricity markets also pay a uniform
            clearing price.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Demand Reduction"
          theme="amber"
          description={
            <p>
              You want two units and rivals want one each. Slide your bid on the second unit from your full value down to zero and
              follow the amber curve; then add rivals and see the temptation fade.
            </p>
          }
        />
        <DemandReduction />
        <DeepDive title="Why Big Bidders Hold Back" accentColor="amber">
          <p>
            Under a uniform price, the bid on a bidder’s second unit matters in two ways. It might win that unit, which is good if
            the price is below its value. But if it loses, and it is the highest losing bid, it sets the price paid on her first
            unit. Lowering it trades a smaller chance of the second unit for a lower price on the first. For a large bidder the
            second effect usually wins, so she reduces her demand. Lawrence Ausubel and Peter Cramton showed in “Demand Reduction
            and Inefficiency in Multi-Unit Auctions” (working paper, 1996; revised 2002) that this incentive is general when
            bidders want several units, so the uniform-price auction’s equilibria are typically inefficient: units go to small
            bidders who value them less.
          </p>
          <p>
            With two units and m rivals the exact calculation splits on where your second bid x falls among the two highest rival
            values R₁ ≥ R₂. Above R₁, you win both and pay R₁ twice. Between them, you win one and pay x yourself. Below R₂, you win
            one and pay R₂. The demo averages this over thousands of draws and checks one point by integrating over the joint density
            m(m − 1) R₂<sup>m−2</sup> of the two highest values. The more rivals there are, the less often x is the price-setting bid, and
            the closer the uniform price comes to being truthful.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Rounds in Germany"
          theme="amber"
          description={
            <p>
              Replay the 1999 German auction of ten spectrum blocks. Choose T-Mobil’s move in round 2, press Play, then try the other
              choice and compare the surpluses.
            </p>
          }
        />
        <GermanGsm />
        <DeepDive title="A Message in a Bid" accentColor="amber">
          <p>
            In October 1999 Germany auctioned ten blocks of GSM-1800 spectrum in a simultaneous ascending auction with a minimum
            increment of 10%. Paul Klemperer tells the story in “What Really Matters in Auction Design” (Journal of Economic
            Perspectives, 2002), citing the Frankfurter Allgemeine Zeitung. Mannesmann’s first bids were DM 18.18 million per MHz on
            blocks 1–5 and DM 20 million per MHz on blocks 6–10. As Klemperer notes, 18.18 plus a 10% raise is 19.998, roughly 20,
            which is exactly what T-Mobil bid on blocks 1–5 in round 2. No further bids were made. The auction closed after two
            rounds, with each firm holding half the blocks at the same low price.
          </p>
          <p>
            Nobody broke a rule. Mannesmann’s odd number simply told T-Mobil how to split the market, and both did better than in a
            bidding war. Veronika Grimm, Frank Riedel and Elmar Wolfstetter showed that this low-price outcome is an equilibrium of
            the auction game (“Low Price Equilibrium in Multi-Unit Auctions: The GSM Spectrum Auction in Germany”, International
            Journal of Industrial Organization, 2003). The lesson for designers is that ascending multi-unit auctions with few
            bidders invite tacit collusion; remedies include hiding bidders’ identities, restricting bid amounts to a menu of
            increments so that bids cannot carry codes, and selling with sealed bids.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>With many identical units the highest k bids win; pay-as-bid, uniform-price and Vickrey rules differ in what winners pay.</li>
          <li>
            Under a uniform price a bidder’s own losing bid can set the price on the units she wins, so large bidders shade later
            units: demand reduction, which is inefficient.
          </li>
          <li>The Vickrey rule charges each bidder for the bids she displaces and makes truthful bidding dominant.</li>
          <li>Few bidders in an ascending auction can split a market with a signal, as in Germany in 1999.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

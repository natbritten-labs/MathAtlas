import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AuctionHouse } from '@/components/AuctionsAndMarketDesign/ClassicAuctions/AuctionHouse';
import { TwinClocks } from '@/components/AuctionsAndMarketDesign/ClassicAuctions/TwinClocks';
import { FormatTally } from '@/components/AuctionsAndMarketDesign/ClassicAuctions/FormatTally';

export const metadata: Metadata = {
  title: 'Four Classic Auctions | Auctions and Market Design | MathAtlas',
  description:
    'Bid against simulated rivals in English, Dutch, first-price and second-price auctions, watch the English and Dutch clocks run on the same bidders, and tally prices and efficiency over thousands of auctions.',
};

export default function FourClassicAuctionsPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="four-classic-auctions">
      <PageHeader title="Four Classic Auctions" theme="amber">
        <p>
          There are four classic ways to sell one thing to the highest bidder. Raise the price until one bidder is left, the English
          auction of Sotheby’s and Christie’s. Lower it until someone shouts, the Dutch auction of the Aalsmeer flower market. Or collect
          sealed bids and give the item to the highest, charging either that bid or the second-highest one. They look like four different
          games. Two pairs of them turn out to be the same game.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Auction House"
          theme="amber"
          description={
            <p>
              Each round you get a private value for the lot, shown in amber. Pick a format, bid against simulated rivals in sky blue, and keep
              an eye on the tally: it compares your profit with what the equilibrium strategy would have made on exactly the same draws.
            </p>
          }
        />
        <AuctionHouse />
        <DeepDive title="Private Values and Equilibrium Bidding" accentColor="amber">
          <p>
            These auctions assume <em>independent private values</em>: each bidder knows what the item is worth to her, those values are
            independent draws from a distribution everyone knows, and nobody learns anything about her own value from the others. A collector
            bidding for a painting she wants to hang is the textbook case. When the item is worth the same to everyone but nobody knows how
            much, as with an oil field, the analysis changes completely; see{' '}
            <Link href="/auctions-and-market-design/winners-curse" className="text-module hover:underline">
              The Winner’s Curse
            </Link>
            .
          </p>
          <p>
            A strategy is a rule from your value to your bid. In a <em>Bayesian Nash equilibrium</em> each bidder’s rule is a best response to
            the others’ rules, averaged over what their values might be. In the English and second-price auctions the equilibrium is to bid
            your value (stay in the English clock up to it). In the first-price and Dutch auctions with n bidders whose values are uniform it
            is to bid (n−1)/n of your value: with three rivals, three quarters of it.{' '}
            <Link href="/auctions-and-market-design/first-price-bidding" className="text-module hover:underline">
              Bidding in a First-Price Auction
            </Link>{' '}
            derives that number.
          </p>
          <p>
            William Vickrey set out all four formats in “Counterspeculation, Auctions, and Competitive Sealed Tenders” (Journal of Finance,
            1961), the paper that founded auction theory and was cited when he shared the 1996 Nobel prize with James Mirrlees. Vickrey died
            days after the prize was announced.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Twin Clocks"
          theme="amber"
          description={
            <p>
              The same bidders, two clocks. Press Run both clocks and compare where each stops with the two sealed-bid prices underneath. Then
              deal new bidders and try again.
            </p>
          }
        />
        <TwinClocks />
        <DeepDive title="Strategic Equivalence" accentColor="amber">
          <p>
            The Dutch auction and the first-price sealed-bid auction are <em>strategically equivalent</em> in every setting, not just this one.
            In both, a bidder’s only decision is a single number, the price at which she would claim the item, and if she wins she pays it.
            Watching a Dutch clock fall tells her nothing she can use, because the only event it could reveal, someone else claiming the
            item, ends the auction.
          </p>
          <p>
            The English auction and the second-price auction are equivalent only with private values. In both, the winner pays what the
            runner-up was willing to pay, and in both the dominant strategy is to bid (or stay in) to your value. With common values the
            English auction lets bidders see others drop out and revise their estimates, and the two formats come apart.
          </p>
          <p>
            Dutch clocks are still how cut flowers are sold. Royal FloraHolland’s market at Aalsmeer in the Netherlands runs many clocks at
            once, because a falling clock settles each lot in seconds.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Thousand Auctions of Each"
          theme="amber"
          description={
            <p>
              Run thousands of auctions with every bidder playing equilibrium, then make some bidders naive, so that they bid their values in
              every format, and see which columns move.
            </p>
          }
        />
        <FormatTally />
        <DeepDive title="Efficiency, and Why Simplicity Matters" accentColor="amber">
          <p>
            An auction is <em>efficient</em> if the item ends up with whoever values it most. In the symmetric equilibrium all four formats are
            efficient, because every bidder uses the same increasing rule, so the highest value makes the highest bid. That the average prices
            also match is the revenue equivalence theorem, the subject of{' '}
            <Link href="/auctions-and-market-design/revenue-equivalence" className="text-module hover:underline">
              Revenue Equivalence
            </Link>
            .
          </p>
          <p>
            Real bidders are not all equilibrium players. The second-price and English auctions are forgiving: the best strategy is simple and
            does not depend on what anyone else does, so a naive bidder loses nothing. In the first-price and Dutch auctions the right amount
            of shading depends on how many rivals there are and how they bid, and mistakes cost efficiency. Laboratory studies, summarised by
            John Kagel in the Handbook of Experimental Economics (1995), find that people bid above the risk-neutral equilibrium in first-price
            auctions, and frequently overbid in second-price auctions too, even though bidding one’s value is dominant there.
          </p>
          <p>
            For the auction as a game in its own right, alongside other games, see the auctions lesson in{' '}
            <Link href="/game-theory/auctions" className="text-module hover:underline">
              Game Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>English (rising), Dutch (falling), first-price and second-price sealed bids are the four classic single-item auctions.</li>
          <li>Dutch and first-price are the same game; with private values, so are English and second-price.</li>
          <li>In equilibrium, bid your value in English and second-price auctions, and shade it in Dutch and first-price auctions.</li>
          <li>In equilibrium all four give the item to the highest value; naive bidding only costs efficiency in the formats that need shading.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

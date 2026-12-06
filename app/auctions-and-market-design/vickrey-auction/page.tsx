import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DominanceChart } from '@/components/AuctionsAndMarketDesign/Vickrey/DominanceChart';
import { ProfitCurve } from '@/components/AuctionsAndMarketDesign/Vickrey/ProfitCurve';
import { ProxyBidding } from '@/components/AuctionsAndMarketDesign/Vickrey/ProxyBidding';

export const metadata: Metadata = {
  title: 'Vickrey’s Second-Price Auction | Auctions and Market Design | MathAtlas',
  description:
    'Why bidding your true value is a dominant strategy in a second-price auction: payoff charts against every rival bid, expected profit against any kind of rival, and eBay-style proxy bidding run live.',
};

export default function VickreyAuctionPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="vickrey-auction">
      <PageHeader title="Vickrey’s Second-Price Auction" theme="amber">
        <p>
          Collect sealed bids, give the item to the highest, and charge the winner the second-highest bid. It sounds like the seller is
          throwing money away. In fact it is the rule that makes honesty the best policy: bid exactly what the item is worth to you, and
          no cleverness about the other bidders can do better.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Never Better, Sometimes Worse"
          theme="amber"
          description={
            <p>
              The emerald line is your payoff from bidding your value, for every possible highest rival bid; the dashed amber line is your payoff
              from the bid you choose. Move your bid off your value and watch where the rose strip opens, then draw random rival bids to keep score.
            </p>
          }
        />
        <DominanceChart />
        <DeepDive title="A Dominant Strategy" accentColor="amber">
          <p>
            Let r be the highest bid among your rivals. If you win you pay r, whatever you bid; your bid only decides <em>whether</em> you win.
            Winning is worth v − r to you, which is positive exactly when r is below your value v. Bidding v wins in exactly those cases. Any
            bid above v adds wins where r lies between v and the bid, each at a loss; any bid below v gives up wins where r lies between the bid
            and v, each of which was profitable. In every other case nothing changes.
          </p>
          <p>
            That argument never used anything about the rivals: not how many there are, not how they bid, not whether they are rational. Bidding
            your value is a <em>weakly dominant strategy</em>: at least as good as any other bid against every possible behaviour of the others,
            and strictly better against some. That is far stronger than a Nash equilibrium, which only promises a best response when everyone
            else plays their part.
          </p>
          <p>
            William Vickrey proved it in “Counterspeculation, Auctions, and Competitive Sealed Tenders” (Journal of Finance, 1961). The idea had
            a long prehistory: stamp collectors were running second-price mail auctions in the nineteenth century, as David Lucking-Reiley
            documented in 2000. Vickrey shared the 1996 Nobel prize with James Mirrlees for their work on incentives under asymmetric
            information.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Peak Does Not Move"
          theme="amber"
          description={
            <p>
              The bold curve is your expected profit from each bid against the rivals you pick. Switch between rivals who bid honestly, overbid and
              shade, and change the number of bidders. The curves change height; the peak stays over your value.
            </p>
          }
        />
        <ProfitCurve />
        <DeepDive title="Why the Peak Sits at Your Value" accentColor="amber">
          <p>
            If G is the distribution of the highest rival bid, the expected profit of bidding b is π(b) = ∫₀ᵇ (v − y) dG(y). Its derivative is
            (v − b) g(b): positive below v and negative above it, whatever the shape of g. So π always peaks at b = v. The rivals’ behaviour
            changes g, and with it how much profit there is to be had, but never where the maximum is.
          </p>
          <p>
            Compare a first-price auction, where you pay your own bid. There π(b) = (v − b) G(b), the best bid depends on G, and you have to
            guess how the others bid. See{' '}
            <Link href="/auctions-and-market-design/first-price-bidding" className="text-module hover:underline">
              Bidding in a First-Price Auction
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Proxy Bidding"
          theme="amber"
          description={
            <p>
              An online listing. Set your maximum and press Play, then switch to bidding by hand whenever you are outbid, and compare the winner and
              the final price.
            </p>
          }
        />
        <ProxyBidding />
        <DeepDive title="eBay and the Second-Price Logic" accentColor="amber">
          <p>
            eBay’s proxy bidding asks each bidder for the most she is willing to pay and bids on her behalf, one increment above the next-highest
            maximum. The price shown is the lower of the leader’s maximum and the runner-up’s maximum plus an increment, so the winner pays about
            what the second-highest bidder was willing to pay: an ascending auction that settles like Vickrey’s. The sensible instruction to a
            bidder is the Vickrey one: enter the most you are willing to pay.
          </p>
          <p>
            The analogy is not perfect. eBay auctions end at a fixed time, so many bidders wait and bid in the last seconds (“sniping”). Alvin
            Roth and Axel Ockenfels (American Economic Review, 2002) compared eBay with Amazon’s old auctions, which extended whenever a late bid
            arrived, and found far more last-minute bidding on eBay. Late bids can make sense when some rivals bid by hand and react to being
            outbid, or when bidders learn about the item’s value from others’ bids.
          </p>
          <p>
            The second-price idea runs well beyond eBay. The Vickrey–Clarke–Groves mechanism extends it to many items; see{' '}
            <Link href="/auctions-and-market-design/combinatorial-auctions" className="text-module hover:underline">
              Combinatorial Auctions and VCG
            </Link>
            . Search advertising adapted it, imperfectly, to ranked ad slots; see{' '}
            <Link href="/auctions-and-market-design/ad-auctions" className="text-module hover:underline">
              Ad Auctions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a second-price auction your bid decides whether you win, never what you pay.</li>
          <li>Bidding your value is weakly dominant: never worse than any other bid, whatever the other bidders do.</li>
          <li>Overbidding wins auctions at a loss; underbidding loses auctions you would have won at a profit.</li>
          <li>Proxy bidding turns an ascending online auction into something close to a second-price auction.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

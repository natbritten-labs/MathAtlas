import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ReserveDial } from '@/components/AuctionsAndMarketDesign/Reserve/ReserveDial';
import { VirtualValues } from '@/components/AuctionsAndMarketDesign/Reserve/VirtualValues';
import { ExtraBidder } from '@/components/AuctionsAndMarketDesign/Reserve/ExtraBidder';

export const metadata: Metadata = {
  title: 'Reserve Prices and the Optimal Auction | Auctions and Market Design | MathAtlas',
  description:
    'Myerson’s optimal auction: set a reserve price to earn more, see the sales and value it destroys, meet virtual values, and find out why one extra bidder beats the cleverest design.',
};

export default function ReservePricesPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="reserve-prices">
      <PageHeader title="Reserve Prices and the Optimal Auction" theme="amber">
        <p>
          A seller who wants as much money as possible faces a strange trade-off. Refusing to sell below some price sometimes
          leaves the item unsold, which looks like throwing money away, yet on average it earns more. Roger Myerson worked out
          exactly how far to push this in 1981, and in doing so found the best of all possible auctions.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Seller’s Dial"
          theme="amber"
          description={
            <p>
              Drag the reserve price up from zero and watch the amber revenue curve rise and then fall. Change the number of bidders
              and notice that the best reserve does not move. Then run 2,000 auctions to check the curve.
            </p>
          }
        />
        <ReserveDial />
        <DeepDive title="Why a Reserve Pays" accentColor="amber">
          <p>
            Take two bidders with values uniform between $0 and $100 in a second-price auction. With no reserve the winner pays the
            lower value, on average $33.33. Now add a reserve of $50. Three things can happen. Both values are below $50 (a quarter
            of the time): no sale, and the seller loses the small price she would have got. Both are above $50: the reserve changes
            nothing. Exactly one is above $50 (half the time): the winner now pays $50 instead of the other value, which was below
            $50. The gain in the third case outweighs the loss in the first, and revenue rises to $41.67.
          </p>
          <p>
            The reserve is a price set against a bidder the seller cannot see. It works because the seller does not know the
            values: if she did, she would simply charge the highest one. Its cost is real. Every time the item goes unsold, a buyer
            who valued it above the seller’s own use (here, zero) goes without, and the violet curve of value created falls from the
            first cent of reserve. Revenue and efficiency pull apart.
          </p>
          <p>
            Reserve prices are not only theory. Michael Ostrovsky and Michael Schwarz ran a field experiment on Yahoo!’s search-ad
            auctions, setting reserves for a treatment group of keywords by optimal-auction theory, and found that revenue rose
            substantially, as the theory predicted (“Reserve Prices in Internet Advertising Auctions: A Field Experiment”, working
            paper 2009; Journal of Political Economy, 2023).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Virtual Values"
          theme="amber"
          description={
            <p>
              Stretch the big buyer’s range of values, then press Draw values a few times. The item goes to the higher virtual value:
              watch for the draws where it goes to the buyer who values it less.
            </p>
          }
        />
        <VirtualValues />
        <DeepDive title="Myerson’s Theorem" accentColor="amber">
          <p>
            Myerson’s “Optimal Auction Design” (Mathematics of Operations Research, 1981) starts from a bidder whose value v has
            distribution F and density f, and defines her <em>virtual value</em> φ(v) = v − (1 − F(v))/f(v). It is her value minus
            an information rent: the amount the seller has to leave her so that higher types do not pretend to be lower ones. The
            key identity says that, in any auction where truthful bidding is an equilibrium, the seller’s expected revenue equals the
            expected virtual value of whoever wins.
          </p>
          <p>
            Revenue is therefore maximised by giving the item to the bidder with the highest virtual value, provided it is positive,
            and keeping it otherwise. When bidders are alike and φ rises with v, the highest virtual value belongs to the highest
            value, and the optimal auction is just a second-price auction with the reserve r* where φ(r*) = 0. For uniform values
            on $0–$100 that is $50, whatever the number of bidders.
          </p>
          <p>
            When bidders differ, the optimal auction discriminates. A bidder known to have high values gets a handicap, because
            letting her win cheaply costs more. This is the logic behind bid preferences for small firms in procurement, and behind
            the result in the demo that the optimal auction sometimes sells to the lower value. Myerson shared the 2007 Nobel
            Memorial Prize with Leonid Hurwicz and Eric Maskin “for having laid the foundations of mechanism design theory”.
            See{' '}
            <Link href="/auctions-and-market-design/mechanism-design" className="text-module hover:underline">
              Mechanism Design
            </Link>{' '}
            for the revelation principle that his proof rests on.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One More Bidder"
          theme="amber"
          description={
            <p>
              Compare each amber bar, the best auction for n bidders, with the sky bar beside it, a plain auction with one more
              bidder. Change the distribution and press Race to simulate both.
            </p>
          }
        />
        <ExtraBidder />
        <DeepDive title="Bulow and Klemperer: Competition Beats Design" accentColor="amber">
          <p>
            Jeremy Bulow and Paul Klemperer proved in “Auctions Versus Negotiations” (American Economic Review, 1996) that, for
            bidders with independent values from a regular distribution, a plain English auction with n + 1 bidders earns more in
            expectation than any mechanism at all with n bidders, including Myerson’s optimal one with its carefully tuned reserve.
            Their message for practice: a seller should spend her effort attracting another serious bidder rather than negotiating
            or fine-tuning the rules.
          </p>
          <p>
            The proof is short. With n + 1 bidders, the English auction is the optimal auction among n + 1 bidders that must always
            sell. One such mechanism is: run Myerson’s optimal auction on the first n, and if it fails to sell, give the item to the
            extra bidder for free. That mechanism earns what Myerson earns with n bidders, so the English auction with n + 1, which
            is the best of all mechanisms that always sell, earns at least as much. Klemperer later applied the same lesson to the
            European 3G spectrum auctions of 2000, arguing that in several of them too few entrants, more than the rules, kept
            revenue low (“What Really Matters in Auction Design”, Journal of Economic Perspectives, 2002).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A reserve price raises expected revenue by making a lone high bidder pay more, at the cost of sometimes not selling.</li>
          <li>
            Revenue equals the winner’s expected virtual value φ(v) = v − (1 − F)/f, so the optimal auction sells to the highest
            positive virtual value.
          </li>
          <li>With identical bidders that is a second-price auction with the reserve where φ = 0, independent of their number.</li>
          <li>With unequal bidders the optimal auction handicaps the strong and sometimes sells to the lower value.</li>
          <li>
            One more bidder is worth more than any reserve (Bulow and Klemperer). See also{' '}
            <Link href="/game-theory/auctions" className="text-module hover:underline">
              Auctions as Games
            </Link>{' '}
            in Game Theory.
          </li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}

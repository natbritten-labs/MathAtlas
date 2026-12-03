import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MonopolistQuantity } from '@/components/Economics/FirmsAndMarkets/Monopoly/MonopolistQuantity';
import { MarketPowerCost } from '@/components/Economics/FirmsAndMarkets/Monopoly/MarketPowerCost';
import { PriceDiscrimination } from '@/components/Economics/FirmsAndMarkets/Monopoly/PriceDiscrimination';

export const metadata: Metadata = {
  title: 'Monopoly | Firms and Markets | Economics Atlas',
  description:
    'Be the only seller: see why marginal revenue falls below price, find the profit-maximising quantity where MR = MC, measure the deadweight loss of market power, and price-discriminate like an airline.',
};

export default function MonopolyPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="monopoly">
      <PageHeader title="Monopoly" theme="emerald">
        <p>
          A competitive bakery takes the price as given. A <em>monopoly</em>, the only seller of a product with no close
          substitutes, faces the whole market’s downward-sloping demand curve: it can charge more, but then it sells less.
          Choosing a quantity is the same as choosing a price, and that changes the arithmetic of every extra sale.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Only Seller in Town"
          theme="emerald"
          description={
            <p>
              Drag the quantity on either chart. Watch the price fall along the demand curve, and the revenue curve on the right
              rise and then fall. Turn on “Why MR is below price” to see what selling a few more units really earns, then press
              “Find the best quantity”.
            </p>
          }
        />
        <MonopolistQuantity />
        <DeepDive title="Marginal Revenue and MR = MC" accentColor="emerald">
          <p>
            To sell one more unit a monopolist must lower its price, and not just for the new buyer but for every unit it sells.
            So <em>marginal revenue</em> has two parts: the price of the extra unit (a gain) minus the price cut on all the
            previous units (a loss). That makes MR less than the price. With linear demand P = a − bQ, total revenue is
            aQ − bQ² and MR = a − 2bQ: same intercept as demand, twice the slope.
          </p>
          <p>
            Profit is highest where <strong>MR = MC</strong>: below that output another unit adds more revenue than cost; above
            it, less. The monopolist then charges the highest price demand allows at that quantity. With demand P = 100 − Q and a
            marginal cost of $20, that is 40 units at $60, for a profit of $1,600.
          </p>
          <p>
            Revenue is largest where MR = 0, where demand is <em>unit elastic</em> (a 1% price rise loses 1% of sales). A
            monopolist with positive marginal cost always stops short of that, on the elastic part of demand. The markup obeys
            the <em>Lerner rule</em>: (P − MC)/P = 1/elasticity, so the less price-sensitive the buyers, the bigger the markup.
            Augustin Cournot worked out this analysis in 1838, decades before supply-and-demand diagrams were standard.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Market Power Costs"
          theme="emerald"
          description={
            <p>
              Switch between many competing firms and one monopolist serving the same buyers with the same costs. Watch the blue
              consumer surplus, the orange profit, and the rose triangle that appears under monopoly.
            </p>
          }
        />
        <MarketPowerCost />
        <DeepDive title="Deadweight Loss and Where Monopolies Come From" accentColor="emerald">
          <p>
            <em>Consumer surplus</em> is what buyers would have paid minus what they do pay; <em>producer surplus</em> is
            revenue minus variable cost. Under competition the market produces until price equals marginal cost, which maximises
            their total. A monopolist cuts output and raises price. Part of the consumer surplus becomes profit (a transfer), but
            a triangle of trades disappears entirely: units that buyers value above their cost of production that never get
            made. That lost value is the <em>deadweight loss</em> of monopoly. In the default market it is $800.
          </p>
          <p>
            Monopolies arise from <em>barriers to entry</em>: control of a key resource (De Beers and diamonds for much of the
            twentieth century), legal protection (patents, copyrights, licences), and <em>natural monopoly</em>, where one firm
            can serve the whole market more cheaply than two because fixed costs are huge, as with water pipes or electricity
            grids. Network effects can tip a market toward one platform.
          </p>
          <p>
            Governments respond with antitrust law (the US Sherman Act of 1890 broke up Standard Oil in 1911), regulation of
            natural monopolies’ prices, and sometimes public ownership. Patents are a deliberate trade: a temporary monopoly and
            its deadweight loss in exchange for the incentive to invent.
          </p>
          <p>
            See also: <Link href="/economics/supply-and-demand" className="text-module hover:underline">Supply and Demand</Link>{' '}
            for consumer and producer surplus in competitive markets.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Price Discrimination"
          theme="emerald"
          description={
            <p>
              Twelve travellers want a seat on one flight, each willing to pay a different amount. Find the best single fare, then
              try separate business and leisure fares, then charge each passenger their maximum. Track the profit and the lost
              trades.
            </p>
          }
        />
        <PriceDiscrimination />
        <DeepDive title="Charging Different Prices for the Same Thing" accentColor="emerald">
          <p>
            <em>Price discrimination</em> means charging different customers different prices for the same good, for reasons
            unrelated to cost. It needs market power, a way to tell customers apart, and a way to stop resale. Arthur Pigou
            classified it in 1920. <em>First-degree</em> (perfect) discrimination charges every buyer their maximum.{' '}
            <em>Second-degree</em> lets buyers sort themselves with a menu: bulk discounts, or basic and premium versions.{' '}
            <em>Third-degree</em> charges different groups different prices: student and senior discounts, cheaper tickets that
            require a Saturday-night stay (which business travellers rarely want).
          </p>
          <p>
            Perfect discrimination has a surprising consequence: it eliminates deadweight loss, since every buyer who values the
            good above its cost gets served. But all the gains go to the seller. Group pricing usually lies in between: more
            output than a single monopoly price, some surplus left with buyers.
          </p>
          <p>
            Airlines, with their dozens of fare classes, are the textbook example; so are textbook prices that differ by country,
            and software sold at a discount to students. Online retailers that set prices from your browsing history are the
            closest thing yet to first-degree discrimination.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A monopolist faces the market demand curve, so selling more means lowering its price on every unit.</li>
          <li>Marginal revenue lies below price; with linear demand it falls twice as fast.</li>
          <li>The monopolist produces where MR = MC and charges the price on the demand curve at that quantity.</li>
          <li>Compared with competition, output is lower and price higher; the lost trades are the deadweight loss.</li>
          <li>Price discrimination raises profit; perfect discrimination removes deadweight loss but leaves buyers no surplus.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

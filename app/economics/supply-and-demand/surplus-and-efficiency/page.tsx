import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BuyersAndSellers } from '@/components/Economics/SupplyAndDemand/Surplus/BuyersAndSellers';
import { SurplusAreas } from '@/components/Economics/SupplyAndDemand/Surplus/SurplusAreas';
import { TradingPit } from '@/components/Economics/SupplyAndDemand/Surplus/TradingPit';

export const metadata: Metadata = {
  title: 'Surplus and Efficiency | Supply and Demand | Economics Atlas',
  description:
    'Consumer and producer surplus as gains from trade, why the market quantity maximizes total surplus, and a trading pit of simple traders that finds the equilibrium anyway.',
};

export default function SurplusAndEfficiencyPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="surplus-and-efficiency">
      <PageHeader title="Surplus and Efficiency" theme="amber">
        <p>
          When you pay $3 for a coffee you would have paid $5 for, you walk away $2 better off. The café, which spent $1
          making it, is $2 better off too. Trade creates value out of nothing but a change of hands. This lesson measures
          that value and asks when a market creates as much of it as possible.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Gains From Each Trade"
          theme="amber"
          description={
            <p>
              Ten buyers and ten sellers of concert tickets. Move the price and watch each deal’s gains: blue for the buyer,
              orange for the seller, rose for deals that should happen but don’t. Drag any step to change one person’s value
              or cost.
            </p>
          }
        />
        <BuyersAndSellers />
        <DeepDive title="Consumer and Producer Surplus" accentColor="amber">
          <p>
            A buyer’s <em>consumer surplus</em> is her willingness to pay minus the price she actually pays. A seller’s{' '}
            <em>producer surplus</em> is the price he receives minus his cost (or the least he would have accepted). Added
            over everyone who trades, they make <em>total surplus</em>, the market’s gains from trade, measured in money.
          </p>
          <p>
            Total surplus does not depend on the price at which a deal happens: if a ticket worth $8 to the buyer and costing
            the seller $3 sells for $5 or for $6, the pair gains $5 either way. The price only divides the gain. What matters
            for the total is <em>which</em> deals happen. At a market-clearing price every buyer who values a ticket above
            the price is matched with a seller whose cost is below it, so every deal worth more than it costs happens, and
            no other does.
          </p>
          <p>
            At a price that is too low, sellers with costs above the price drop out, and the deals they would have made with
            keen buyers are lost. At a price that is too high, buyers drop out instead. Either way, the rose bars measure
            value that could have been created and wasn’t.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Size of the Pie and How It Is Sliced"
          theme="amber"
          description={
            <p>
              Now with smooth curves. Choose the quantity traded and the price. The quantity sets the total area between the
              curves; the price only moves the line between blue and orange. Try to make the total bigger than the market does.
            </p>
          }
        />
        <SurplusAreas />
        <DeepDive title="Efficiency and Deadweight Loss" accentColor="amber">
          <p>
            With smooth curves, consumer surplus is the area below the demand curve and above the price, out to the quantity
            sold; producer surplus is the area above the supply curve and below the price. Total surplus is the area between
            the curves, out to the quantity traded. For linear demand P = a − bQ, consumer surplus at price P and quantity Q is
            (a − P)Q − bQ²/2, which is the familiar triangle, half of base times height, when Q is the quantity demanded.
          </p>
          <p>
            Every unit to the left of the equilibrium adds to the total, because the demand curve (what the marginal buyer
            would pay) is above the supply curve (what the marginal unit costs). Every unit to the right subtracts, because
            it costs more than anyone values it. Total surplus is therefore largest at exactly the equilibrium quantity. An
            outcome that maximizes total surplus is called <em>efficient</em>, and the surplus lost at any other quantity,
            the rose triangle, is the <em>deadweight loss</em>.
          </p>
          <p>
            This is the precise sense of Adam Smith’s “invisible hand” (1776): under the right conditions, self-interested
            buyers and sellers end up at the quantity a benevolent planner who knew everyone’s values and costs would choose.
            The conditions matter: no one with market power, no effects on third parties (externalities), and buyers who know
            what they are buying. When they fail, so can this result; monopoly is taken up in{' '}
            <Link href="/economics/firms-and-markets" className="text-module hover:underline">
              Firms and Markets
            </Link>
            .
          </p>
          <p>
            Efficiency is not fairness. A market can maximize the total while dividing it very unequally, and economists
            treat the size of the pie and its division as separate questions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Trading Pit"
          theme="amber"
          description={
            <p>
              Twenty buyers and twenty sellers who know nothing about curves shout random bids and asks, never at a loss to
              themselves. Open the market and watch where prices land and how much of the possible surplus they capture.
            </p>
          }
        />
        <TradingPit />
        <DeepDive title="Experiments and Zero Intelligence" accentColor="amber">
          <p>
            In 1956 Vernon Smith gave his students at Purdue cards marked with private values and costs and let them trade
            by calling out bids and offers, a <em>double auction</em> like a stock exchange pit. Nobody knew anyone else’s
            card, yet prices quickly converged on the equilibrium of the hidden curves and nearly all the possible surplus
            was realised. Smith’s 1962 paper founded experimental economics, and he shared the 2002 Nobel prize for it.
          </p>
          <p>
            How much of that is the traders’ intelligence and how much the market’s rules? In 1993 Dhananjay Gode and Shyam
            Sunder replaced the students with “zero-intelligence” computer traders who bid and ask at random, subject only to
            never trading at a loss, exactly as in this demo. Efficiency stayed high, typically above 90%, which suggests that
            much of a market’s efficiency comes from its institution, not from the cleverness of the people in it.
          </p>
          <p>
            Where the zero-intelligence traders fall short is in the prices: individual trades scatter more widely than with
            human traders, who learn from earlier rounds. See{' '}
            <Link href="/game-theory" className="text-module hover:underline">
              Game Theory
            </Link>{' '}
            for how strategic bidding is analysed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Consumer surplus is value minus price; producer surplus is price minus cost; together they are the gains from trade.</li>
          <li>The price divides the gains; which trades happen decides how big they are.</li>
          <li>Total surplus is the area between the curves and is largest at the equilibrium quantity.</li>
          <li>Trading too little or too much creates a deadweight loss.</li>
          <li>Even traders with no strategy reach nearly efficient outcomes in a double auction.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

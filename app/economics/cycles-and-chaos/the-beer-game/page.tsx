import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BeerBoard } from '@/components/Economics/CyclesAndChaos/BeerGame/BeerBoard';
import { Bullwhip } from '@/components/Economics/CyclesAndChaos/BeerGame/Bullwhip';
import { SupplyLineBlindness } from '@/components/Economics/CyclesAndChaos/BeerGame/SupplyLineBlindness';

export const metadata: Metadata = {
  title: 'The Beer Game | Cycles and Chaos | Economics Atlas',
  description:
    'Play one stage of the MIT beer game, watch a single step in customer demand swell into wild swings up the supply chain, and see how sharing information and shorter delays tame the bullwhip.',
};

export default function BeerGamePage() {
  return (
    <EconomicsPageLayout moduleId="cycles-and-chaos" slug="the-beer-game">
      <PageHeader title="The Beer Game" theme="fuchsia">
        <p>
          Four players run a supply chain for beer: a retailer, a wholesaler, a distributor and a factory. Each week every
          player fills the orders that reach them and orders more from the stage above. Orders take time to travel up and beer
          takes time to come down. Customer demand changes exactly once, and modestly. Yet in game after game, played by
          students and seasoned managers alike, the factory ends up lurching between frantic production and mountains of
          unsold beer. Nobody is foolish; the structure does it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Run a Stage"
          theme="fuchsia"
          description={
            <p>
              Pick a stage and play the game week by week against three computer players. Watch the crates roll down and the
              order slips travel up, and try to keep your stock near 12 cases without running out. When the game ends, look at
              the ridges below the board.
            </p>
          }
        />
        <BeerBoard />
        <DeepDive title="Forrester, Sterman and a Board Game" accentColor="fuchsia">
          <p>
            The beer game grew out of <em>system dynamics</em>, the field Jay Forrester founded at MIT’s Sloan School of
            Management in the late 1950s. Forrester had been an electrical engineer, a builder of the Whirlwind computer and an
            inventor of magnetic-core memory, and he looked at companies as feedback systems with delays. In his 1958 Harvard
            Business Review article “Industrial Dynamics” and his 1961 book of the same name he simulated a
            production–distribution chain and showed how a small rise in retail sales could set off much larger swings in
            factory output. The beer game, first played in the 1960s, turned that insight into something people could feel.
          </p>
          <p>
            The classroom version uses the numbers in this demo: customers buy four cases a week, then eight from week 5 on;
            every stage starts with 12 cases; every link has a two-week order delay and a two-week shipping delay; holding a case
            costs $0.50 a week and owing one costs $1.00. Players may not talk to each other, and only the retailer sees what
            customers buy.
          </p>
          <p>
            In 1989 John Sterman analysed dozens of games played at MIT. Team costs were many times higher than a simple
            benchmark, and the same pattern of oscillation, amplification and phase lag appeared almost every time. Asked
            afterwards what customer demand had been, many players were sure it must have swung wildly. It had stepped up once.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Bullwhip"
          theme="fuchsia"
          description={
            <p>
              Now let four computer players run the chain while the ridges fill in. Compare the bars on the right: each
              stage’s order variance against the customers’. Then switch on “Share sales data”, or shorten the delays, or try
              a random wobble in demand instead of one step.
            </p>
          }
        />
        <Bullwhip />
        <DeepDive title="From Diapers to Microchips" accentColor="fuchsia">
          <p>
            Logistics managers at Procter &amp; Gamble noticed something odd about Pampers. Babies use
            diapers at a steady rate, and sales in stores were fairly smooth, but the orders distributors placed with P&amp;G
            swung much more, and P&amp;G’s own orders to its suppliers swung more still. Hau Lee, V. Padmanabhan and Seungjin
            Whang named the pattern the <em>bullwhip effect</em> in 1997: a flick of the wrist becomes a crack at the tip.
          </p>
          <p>
            They listed four causes: forecasting from the orders you receive rather than from final demand, ordering in large
            batches, price promotions that make buyers stock up, and rationing that makes buyers inflate their orders during
            shortages. The beer game isolates the first and shows it is enough on its own. The remedies in this demo are the
            ones industry adopted: retailers sharing point-of-sale data with suppliers (Walmart and P&amp;G were early
            examples), and shorter lead times.
          </p>
          <p>
            The bullwhip is easy to recognise in recent history. During the pandemic, swings in demand for everything from
            bicycles to semiconductors to shipping containers were amplified as they passed upstream, producing shortages and
            then gluts. It is the same structure the beer game teaches, at the scale of the world economy.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Forgetting the Supply Line"
          theme="fuchsia"
          description={
            <p>
              The map colours the chain’s cost for every combination of two habits: how hard players chase their stock gap,
              and how much of the beer already on order they remember. Drag the point around the map, starting from the white
              circle that marks real players, and watch the inventory swings on the right grow and shrink.
            </p>
          }
        />
        <SupplyLineBlindness />
        <DeepDive title="Anchoring and Adjustment" accentColor="fuchsia">
          <p>
            Sterman modelled each player’s decision as <em>anchoring and adjustment</em>, a heuristic the psychologists Amos
            Tversky and Daniel Kahneman had described in 1974. Start from an anchor, your forecast of demand, and adjust it:
            order more if your stock is below target, and less if plenty of beer is already on its way. Fitted to the MIT
            games, the typical player updated the forecast with weight θ ≈ 0.36, closed about a quarter of the stock gap each
            week (αS ≈ 0.26), and gave the supply line only about a third of the weight of the stock gap (β ≈ 0.34).
          </p>
          <p>
            That last number is the trouble. Beer you ordered two weeks ago is invisible on your shelves, so it is easy to order
            it again. The result is the cycle in the demo: stock falls, everyone orders, the orders arrive all at once, and
            everyone stops ordering at the same moment. Sterman called this a <em>misperception of feedback</em>: people treat
            a system with delays as if it had none.
          </p>
          <p>
            The lesson travels well beyond beer. Hiring, building office space, drilling for oil, adding shipping capacity:
            wherever there is a long pipeline between decision and result, ignoring what is already in the pipeline produces
            booms and busts. See also: <Link href="/diff-equations/stability" className="text-module hover:underline">Stability</Link>{' '}
            in the Differential Equations module, for why delayed feedback makes systems oscillate.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A single, permanent step in customer demand produces large, lasting oscillations up a supply chain.</li>
          <li>The swings grow at each stage: the factory’s orders can vary a hundred times as much as what customers buy.</li>
          <li>The cause is structural: delays between ordering and receiving, combined with forgetting what is already on order.</li>
          <li>Sharing final-demand data and shortening delays tame the bullwhip without anyone becoming smarter.</li>
          <li>Players experience the chaos as coming from outside, even when demand barely changed.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

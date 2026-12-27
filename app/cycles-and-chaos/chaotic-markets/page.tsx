import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { CyclesAndChaosPageLayout } from '@/components/CyclesAndChaos/CyclesAndChaosPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CurvedCobweb } from '@/components/CyclesAndChaos/ChaoticMarkets/CurvedCobweb';
import { ScrubBifurcation } from '@/components/CyclesAndChaos/ChaoticMarkets/ScrubBifurcation';
import { TwinMarkets } from '@/components/CyclesAndChaos/ChaoticMarkets/TwinMarkets';

export const metadata: Metadata = {
  title: 'Chaotic Markets | Cycles and Chaos | MathAtlas',
  description:
    'A cobweb market with an S-shaped supply curve and adaptive expectations: watch prices settle, cycle, double their period and turn chaotic. Scrub the bifurcation diagram and watch two nearly identical markets drift apart.',
};

export default function ChaoticMarketsPage() {
  return (
    <CyclesAndChaosPageLayout slug="chaotic-markets">
      <PageHeader title="Chaotic Markets" theme="fuchsia">
        <p>
          Farmers decide how much to plant before they know the price their harvest will fetch. If they plant for a high price
          they flood the market and the price falls; plant less next year and the price shoots up. With a straight supply
          curve this cobweb either settles down or spirals out of control. Real supply curves bend, and that bend changes
          everything: a market with completely fixed rules and no randomness at all can produce prices that never repeat.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Cobweb with a Bend"
          theme="fuchsia"
          description={
            <p>
              Follow the dot: each year farmers plant for the price they expect (on the orange supply curve), and the harvest
              sells at the price on the blue demand curve. Start with a gentle supply response, then steepen it step by step
              with the presets and watch the web and the price bars change character.
            </p>
          }
        />
        <CurvedCobweb />
        <DeepDive title="From Hog Cycles to Hommes" accentColor="fuchsia">
          <p>
            Economists noticed regular cycles in farm markets in the 1920s: German and American hog prices rose and fell over
            three or four years as farmers expanded and cut their herds. In 1938 Mordecai Ezekiel gave the explanation its name,
            the cobweb theorem. With linear supply and demand and farmers expecting last year’s price, the outcome depends only
            on the slopes: the cycles shrink if supply is less responsive than demand, and grow without limit if it is more.
          </p>
          <p>
            In 1958 Marc Nerlove proposed <em>adaptive expectations</em>: farmers move their forecast only part of the way
            toward each new price, which damps the linear cobweb. Supply curves also bend in reality: there is a minimum
            worth planting and a maximum the land can grow, so supply flattens at both ends into an S shape.
          </p>
          <p>
            In 1994 the Dutch economist Cars Hommes put the two together and showed that a cobweb market with adaptive
            expectations and S-shaped supply can be chaotic. The model here is in that spirit: supply 1 + tanh(λ(pᵉ − 3)),
            demand 2.05 − 0.25p, and farmers moving their expectation 20% of the way to each price, in illustrative units. See
            also: <ModuleLink href="/supply-and-demand/equilibrium">Equilibrium</ModuleLink>{' '}
            in Supply and Demand, for the straight-line cobweb.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Road to Chaos"
          theme="fuchsia"
          description={
            <p>
              The diagram shows every expected price the market visits in the long run, for each steepness of supply. Drag the
              cursor slowly from left to right and watch one branch split into two, four, eight, then dissolve. Find the window
              where order returns, and watch the cobweb on the right at each stop.
            </p>
          }
        />
        <ScrubBifurcation />
        <DeepDive title="Period Doubling and Universality" accentColor="fuchsia">
          <p>
            The cobweb on the right is drawn on the market’s rule itself: next year’s expected price as a function of this
            year’s. Where the curve crosses the diagonal, expectations come true. As λ grows, the curve’s fold steepens; when
            its slope at the crossing passes −1 the steady price becomes unstable and a two-year cycle takes over. That cycle
            then loses stability in the same way, giving four years, then eight, each split coming sooner than the last.
          </p>
          <p>
            In 1976 the ecologist Robert May showed the same cascade in the logistic map, a model of animal populations, and
            urged scientists to teach simple equations with complicated behaviour. Mitchell Feigenbaum then found that the
            splits come closer by a ratio approaching 4.669… in a whole class of maps with a single fold, a universal number.
            And in 1975 Tien-Yien Li and James Yorke proved that a map with a cycle of period three has cycles of every period:
            “period three implies chaos.” The window in this diagram near λ = 8.4 is such a cycle.
          </p>
          <p>
            The strip below the diagram is the <em>Lyapunov exponent</em>, the average rate at which nearby paths separate.
            Negative means the market forgets small disturbances; positive is the signature of chaos. See also:{' '}
            <ModuleLink href="/fractals/bifurcation">Bifurcation</ModuleLink> in the Fractals module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Twin Markets"
          theme="fuchsia"
          description={
            <p>
              Two markets follow identical rules, and their farmers start with expectations that differ in the eighth decimal
              place. Watch when the two price paths part, and how the gap grows on the log chart below. Then switch to the
              cycling market, and make the starting difference larger or smaller.
            </p>
          }
        />
        <TwinMarkets />
        <DeepDive title="Can We Find Chaos in Real Prices?" accentColor="fuchsia">
          <p>
            Sensitive dependence on initial conditions is what makes weather forecasts fail after a week or two, as Edward
            Lorenz discovered in 1963. In a chaotic market each extra digit of accuracy in today’s data buys only a fixed number
            of extra years of forecast, so long-range prediction is impossible even if the rules are known exactly.
          </p>
          <p>
            That raised a tantalising possibility in the 1980s: perhaps some of the irregularity in economic data was not
            random shocks at all but deterministic chaos. William Brock, Davis Dechert and José Scheinkman developed a
            statistical test for hidden structure, the BDS test, and economists applied it to stock returns, exchange rates and
            commodity prices. They found plenty of nonlinearity but little convincing evidence of simple, low-dimensional chaos;
            real data are dominated by noise.
          </p>
          <p>
            The theoretical idea flourished instead. In 1997 Brock and Hommes showed in “A Rational Route to Randomness” that
            chaos can arise when producers switch between cheap, naive forecasts and costly sophisticated ones according to
            which has recently paid off. Markets full of people learning from each other can generate their own turbulence.
            See also: <ModuleLink href="/diff-equations/lorenz">The Lorenz Equations</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A bend in the supply curve keeps cobweb prices bounded, where a straight line would let them explode.</li>
          <li>As supply grows more responsive, the steady price gives way to cycles of period 2, 4, 8 and then chaos.</li>
          <li>Chaos here is deterministic: fixed rules, no randomness, yet prices never repeat.</li>
          <li>A positive Lyapunov exponent means tiny differences grow exponentially, so long-range forecasts fail.</li>
          <li>Real price data look noisy rather than simply chaotic, but learning and expectations can generate turbulence on their own.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/chaos/hidden-in-the-data">Hidden in the Data</ModuleLink> for ways to tell chaos from noise.
        </p>
      </SummaryCard>
    </CyclesAndChaosPageLayout>
  );
}

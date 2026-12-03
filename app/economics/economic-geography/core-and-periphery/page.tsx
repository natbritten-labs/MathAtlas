import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwoRegions } from '@/components/Economics/EconomicGeography/CorePeriphery/TwoRegions';
import { WageGapCurve } from '@/components/Economics/EconomicGeography/CorePeriphery/WageGapCurve';
import { Tomahawk } from '@/components/Economics/EconomicGeography/CorePeriphery/Tomahawk';

export const metadata: Metadata = {
  title: 'Core and Periphery | Economic Geography | Economics Atlas',
  description:
    'Krugman’s core–periphery model: two regions whose industry suddenly agglomerates as transport costs fall, the real-wage curve, and the tomahawk bifurcation diagram with its hysteresis.',
};

export default function CoreAndPeripheryPage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="core-and-periphery">
      <PageHeader title="Core and Periphery" theme="teal">
        <p>
          Two regions, identical in every way. Yet in the model on this page, as the cost of shipping goods between them falls,
          there comes a moment when the balance tips and industry floods into one of them, leaving the other to its farms. Which
          region wins is an accident. That the economy splits into a core and a periphery is not.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Regions"
          theme="teal"
          description={
            <p>
              Factory workers move toward the region with the higher real wage; farmers stay put. Start with shipping dear and
              nudge some workers across: they drift back. Then lower the transport cost slowly, and watch what a tiny imbalance
              does.
            </p>
          }
        />
        <TwoRegions />
        <DeepDive title="Krugman’s Model" accentColor="teal">
          <p>
            Paul Krugman’s <em>Increasing Returns and Economic Geography</em> (1991) built a complete general equilibrium model
            out of a few ingredients. Farmers are immobile and split evenly between two regions. Manufacturing workers can move.
            Manufactures come in many varieties, each made by one firm with economies of scale, and consumers like variety, a
            setup taken from Avinash Dixit and Joseph Stiglitz (1977). Shipping a manufactured good between regions uses up part
            of it on the way: send T units and one arrives, Paul Samuelson’s “iceberg” transport cost.
          </p>
          <p>
            Two forces pull industry together. Firms want to be near the larger market, to save on shipping their output (the
            home market effect). And workers want to be where more varieties are made locally, because they are cheaper there,
            which raises real wages. Each force feeds the other: more firms attract more workers, and more workers make a bigger
            market for firms. Against them, a firm in the crowded region competes with more rivals and is further from the
            farmers in the other region. When shipping is dear the dispersing force wins; when it is cheap, cumulative causation
            takes over.
          </p>
          <p>
            Krugman was awarded the 2008 Nobel Memorial Prize in Economic Sciences for his analysis of trade patterns and the
            location of economic activity. The model was soon generalised by Masahisa Fujita, Krugman and Anthony Venables in{' '}
            <em>The Spatial Economy</em> (1999), whose parameters (σ = 5, μ = 0.4) the demos here use.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Wage Gap Curve"
          theme="teal"
          description={
            <p>
              The whole story in one curve: the real-wage gap between West and East for every split of industry. Click the axis to
              drop a ball and watch it roll to an equilibrium. Then slide the transport cost and watch the curve twist through its
              three shapes.
            </p>
          }
        />
        <WageGapCurve />
        <DeepDive title="Short Run and Long Run" accentColor="teal">
          <p>
            For any split λ of manufacturing workers, the model’s short-run equilibrium is a set of equations for incomes, price
            indices and wages in both regions, solved numerically here. They give each region’s real wage, its nominal wage
            divided by the cost of living. Workers then migrate toward the higher real wage, so λ rises where the curve is above
            zero and falls where it is below.
          </p>
          <p>
            Long-run equilibria are where no one wants to move: a crossing of zero, or a corner where all industry is in one
            region and a worker in the empty one would earn less. A crossing where the curve falls is stable, since a small move
            either way is pushed back; one where it rises is a tipping point. At high transport costs the curve slopes down
            through the middle and the even split is the only stable outcome. At intermediate costs it wiggles, giving five
            equilibria, three of them stable. At low costs it slopes up and only the cores remain.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Tomahawk"
          theme="teal"
          description={
            <p>
              Every equilibrium for every transport cost, in one diagram shaped like a tomahawk. The glowing dot is an economy
              following the migration dynamics. Let transport costs fall and watch the even split collapse; then let them rise
              again, and notice that the core does not dissolve where it formed.
            </p>
          }
        />
        <Tomahawk />
        <DeepDive title="Bifurcations and History" accentColor="teal">
          <p>
            The diagram has two critical transport costs. At the <em>break point</em> the even split becomes unstable; Fujita,
            Krugman and Venables found it in closed form, T = [(ρ + μ)(1 + μ)/((ρ − μ)(1 − μ))]<sup>1/(σ−1)</sup> with ρ = (σ − 1)/σ,
            which is 7<sup>¼</sup> ≈ 1.63 for the parameters here. At the <em>sustain point</em>, about 1.81 here, a full core stops being
            an equilibrium. Between them both are stable. In the language of dynamical systems, the break point is a subcritical
            pitchfork bifurcation: the stable branch does not split smoothly into two, it jumps.
          </p>
          <p>
            The gap between the two points gives the model hysteresis. An economy that agglomerated as transport costs fell keeps
            its core even if costs rise again to the level at which it formed. Where industry ends up depends on history and
            accident, not just on fundamentals, which is one explanation for the persistence of places like the American
            manufacturing belt long after the reasons for its location had faded.
          </p>
          <p>
            See also:{' '}
            <Link href="/diff-equations/bifurcations" className="text-module hover:underline">
              Bifurcations
            </Link>{' '}
            in the Differential Equations module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Economies of scale, love of variety and transport costs together create forces that pull industry into one place.</li>
          <li>When shipping is dear, the even split of industry is stable; when it is cheap, any imbalance snowballs into a core and a periphery.</li>
          <li>Equilibria are where the real-wage gap is zero, stable where it falls through zero.</li>
          <li>The tomahawk diagram shows a break point and a sustain point; between them, both outcomes are stable.</li>
          <li>Hysteresis means that history and accident decide where the core forms, and keep it there.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

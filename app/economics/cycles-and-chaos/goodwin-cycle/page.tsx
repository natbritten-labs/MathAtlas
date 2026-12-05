import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GoodwinOrbits } from '@/components/Economics/CyclesAndChaos/Goodwin/GoodwinOrbits';
import { BargainingPower } from '@/components/Economics/CyclesAndChaos/Goodwin/BargainingPower';
import { FragileOrbits } from '@/components/Economics/CyclesAndChaos/Goodwin/FragileOrbits';

export const metadata: Metadata = {
  title: 'The Goodwin Cycle | Cycles and Chaos | Economics Atlas',
  description:
    'Richard Goodwin’s 1967 growth cycle: employment and the wage share chase each other like predator and prey. Start orbits in the phase plane, see what wage bargaining really controls, and watch the closed orbits break.',
};

export default function GoodwinCyclePage() {
  return (
    <EconomicsPageLayout moduleId="cycles-and-chaos" slug="goodwin-cycle">
      <PageHeader title="The Goodwin Cycle" theme="fuchsia">
        <p>
          When jobs are plentiful, workers can bargain for higher wages. Higher wages squeeze profits; with less profit to
          invest, growth slows and jobs are cut. With many people out of work, wages lag behind productivity, profits recover,
          investment revives, and jobs come back. Then the story starts again. In 1967 the economist Richard Goodwin noticed
          that this story has exactly the mathematics of foxes and rabbits.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Predator and Prey in the Labour Market"
          theme="fuchsia"
          description={
            <p>
              The plane shows the employment rate across and the share of output paid as wages up. Click anywhere to release
              an economy and follow it round. Read the four phases around the centre, and watch the two lines below rise and
              fall a quarter of a cycle apart.
            </p>
          }
        />
        <GoodwinOrbits />
        <DeepDive title="Marx, Volterra and Goodwin" accentColor="fuchsia">
          <p>
            Goodwin’s short paper “A Growth Cycle” appeared in 1967 in a volume of essays honouring the Cambridge economist
            Maurice Dobb. He presented it as a formal version of an idea from Marx: that unemployment, the “reserve army of
            labour”, disciplines wages, and that the struggle over the division of output drives capitalism’s booms and slumps.
          </p>
          <p>
            The mathematics came from biology. Alfred Lotka in 1925 and Vito Volterra in 1926 independently wrote down equations
            for a predator and its prey. Volterra was trying to explain why the share of predatory fish in Adriatic catches had
            risen while fishing was suspended during the First World War. In Goodwin’s version employment is the prey: it grows
            when profits, and so investment, are high. The wage share is the predator: it grows when employment is high, and
            by growing it eats the profits that employment lives on.
          </p>
          <p>
            Every orbit of these equations is closed, because a certain combination of the two variables, shown as H under
            the demo, never changes along a path. Another neat property follows: averaged over a full cycle, employment and the
            wage share equal their values at the centre. See also:{' '}
            <Link href="/diff-equations/nonlinear" className="text-module hover:underline">Nonlinear Systems</Link> in the
            Differential Equations module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Sets the Centre?"
          theme="fuchsia"
          description={
            <p>
              On the left is the wage Phillips curve: how fast wages rise at each employment rate. Raise it, as if workers
              bargained harder, and watch which way the cycle moves. Then change productivity growth and the capital–output
              ratio, and compare the averages below.
            </p>
          }
        />
        <BargainingPower />
        <DeepDive title="A Surprising Division of Labour" accentColor="fuchsia">
          <p>
            The centre of the cycle comes from two simple conditions. The wage share stops changing when wages grow exactly as
            fast as productivity, which pins down the employment rate. Employment stops changing when output grows as fast as
            productivity plus the labour force, which pins down the profit share: with all profits invested, the economy needs a
            profit share of <em>σ(α + β)</em>, so the wage share is <em>1 − σ(α + β)</em>.
          </p>
          <p>
            So in this model bargaining power cannot raise labour’s average share. Stronger unions only lower average
            employment, because the profit squeeze arrives sooner. What sets the average wage share is technology and growth.
            It is a stark, stylised result, and it depends on assumptions such as all wages being consumed and all profits
            invested, but it shows how a model can overturn a natural intuition.
          </p>
          <p>
            Do real economies trace Goodwin loops? Studies of the United States and other OECD countries, among them David
            Harvie’s in 2000, have found cycles of the predicted kind in employment and the wage share, though the estimated
            centres often sit far from where the simple model puts them, and the cycles are much less regular.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fragile Orbits"
          theme="fuchsia"
          description={
            <p>
              Three economies leave the same point. White is the exact model; rose is the same equations stepped crudely;
              green lets wages respond a little to the wage share itself. Watch the loops and the conserved quantity below. Then
              make the crude steps finer and the response weaker.
            </p>
          }
        />
        <FragileOrbits />
        <DeepDive title="Structural Instability" accentColor="fuchsia">
          <p>
            Closed orbits are a delicate property. They exist because the equations conserve H exactly, and almost any
            change to the model destroys that. Let wage growth respond to the wage share itself, or to the rate of change of
            employment, and the orbits become spirals into the centre. Mathematicians call such a system{' '}
            <em>structurally unstable</em>: its qualitative behaviour changes under arbitrarily small modifications.
          </p>
          <p>
            Economists have taken this as a starting point rather than a flaw. Meghnad Desai added expectations in 1973; later
            authors added finance, such as Steve Keen’s 1995 model that grafts Hyman Minsky’s ideas about debt onto Goodwin’s
            cycle and can produce a debt-fuelled collapse. Each variant tells a different story about what keeps real cycles
            going.
          </p>
          <p>
            The rose spiral is a cautionary tale of another kind. Euler’s method, which steps along the tangent, overshoots
            the curved orbit every time, so a computer can show growing cycles that the model does not contain. The fourth-order
            Runge–Kutta method used in these demos keeps H constant to many decimal places. See also:{' '}
            <Link href="/diff-equations/numerical" className="text-module hover:underline">Numerical Methods</Link>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Goodwin’s model is the Lotka–Volterra predator–prey system, with employment as prey and the wage share as predator.</li>
          <li>Every orbit is closed: the economy cycles forever, and the cycle’s size depends only on where it starts.</li>
          <li>Over a full cycle, average employment and the average wage share equal their values at the centre.</li>
          <li>Wage bargaining sets average employment; technology and growth set the average wage share.</li>
          <li>The closed orbits are structurally unstable: small changes to the model, or careless numerics, turn them into spirals.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

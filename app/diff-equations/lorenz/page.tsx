import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { ConvectionDemo } from '@/components/DiffEquations/Lorenz/ConvectionDemo';
import { SureBoxesDemo } from '@/components/DiffEquations/Lorenz/SureBoxesDemo';
import { WhichWayDemo } from '@/components/DiffEquations/Lorenz/WhichWayDemo';

export const metadata: Metadata = {
  title: 'The Lorenz Equations | Differential Equations | MathAtlas',
  description: 'See the warm air behind Lorenz’s three equations, watch the border between two steady states tangle, and follow boxes that let a rounding computer prove a theorem about chaos.',
};

export default function LorenzPage() {
  return (
    <DiffEquationsPageLayout slug="lorenz">
      <Opening title="The Lorenz Equations">
        In 1963 Edward Lorenz boiled the motion of warm air down to three short equations, and a computer drew a path that never settled. But computers round. How can anyone be sure that the famous butterfly is really there?
      </Opening>

      <Part title="Warm Air in Three Numbers" intro="Turn up the heat from nothing. Watch the air, the point and the record together." demo={<ConvectionDemo />} minHeight={1250}>
        <Prose>
          A layer of fluid is warm below and cold above. If the difference is small, heat creeps through and nothing moves. If it is larger, warm fluid rises, cold fluid sinks, and rolls form. Barry Saltzman had described this in 1962 with a handful of equations, and in some of his runs all but three of the numbers died away. Lorenz kept those three.
        </Prose>
        <Formula>x′ = σ(y − x), &nbsp; y′ = x(r − z) − y, &nbsp; z′ = xy − bz</Formula>
        <Prose>
          Here x is how fast the rolls turn, and in which sense. The number y is the difference in warmth between rising and sinking fluid, and z is how far the warmth is from an even slope. The setting r is the heating, measured by the value at which motion begins. Lorenz took σ = 10 and b = 8/3.
        </Prose>
        <Fact name="Points of rest">
          Let σ = 10 and b = 8/3. For 0 &lt; r &lt; 1 every solution tends to the origin. For r &gt; 1 the origin is unstable, and there are two more points of rest, with x = y = ±√(b(r − 1)) and z = r − 1. They are asymptotically stable for 1 &lt; r &lt; 470/19 = 24.7368… and unstable for larger r.
        </Fact>
        <Drawer title="Nothing escapes, and volumes vanish">
          <p>Two facts hold for every r. First, there is a large ball that every solution enters and never leaves again. Second, the divergence of the law is −σ − 1 − b = −41/3 everywhere, so any blob of starts loses volume like e<sup>−41t/3</sup>. After one unit of time about a millionth of it is left. Whatever remains in the end has no volume at all.</p>
        </Drawer>
      </Part>

      <Part title="Which Way Will It Turn?" intro="Raise r past 13.93 and see the clean border break into stripes. Then drag the start into them." demo={<WhichWayDemo />} minHeight={1150}>
        <Prose>
          For moderate heating the air always settles into one of two steady rolls. Colour each start by the winner. At first two smooth regions appear. At r = 13.926 a path that leaves the still state just manages to come back to it, and from there on the regions are folded into each other without end.
        </Prose>
        <Fact kind="Computed values" name="What happens on the way to 28">
          With σ = 10 and b = 8/3, numerical work puts the first returning path at r ≈ 13.926. From r ≈ 24.06 on, a set on which paths wander for ever attracts its neighbourhood, and up to r ≈ 24.74 the two steady rolls hold beside it. The last value has a formula, σ(σ + b + 3)/(σ − b − 1). The other two do not.
        </Fact>
        <Prose>
          Between 13.93 and 24.06 almost every path does settle, but it may wander for a very long time first. Nobody who watches such a path can tell from its looks whether it will ever stop. How small differences grow for r = 28, and what that means for forecasts, is in <ModuleLink href="/chaos/forecasting-the-weather">Forecasting the Weather</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Boxes That Cannot Lie" intro="Start with a smaller box, or a larger one. How long can the computer promise anything?" demo={<SureBoxesDemo />} minHeight={1050}>
        <Prose>
          A computed path is wrong after a while, because each rounding error grows. For a proof the computer must work with boxes in place of points. Each step returns a box that is certain to contain every possible result. The art is to keep the boxes small, and it helps a great deal to let them turn and stretch with the flow.
        </Prose>
        <Fact name="Tucker’s theorem (1999, published 2002)">
          For σ = 10, b = 8/3 and r = 28, the Lorenz equations have a robust strange attractor: a bounded set that attracts all nearby solutions, contains a dense orbit, and on which nearby solutions separate at an exponential rate. The same holds for all settings close enough to these.
        </Fact>
        <Prose>
          No box lasts long enough to follow the attractor for ever. Warwick Tucker did not need that. He covered a flat strip with small boxes and followed each one only until it came back, once. Every one came back inside the strip, squeezed in one direction, and the stretching in the other added up from trip to trip. Close to the still state at the origin, where paths take arbitrarily long, he used a formula in place of the computer. Together these facts give the theorem, which had been the fourteenth problem on Stephen Smale’s list for the new century.
        </Prose>
        <Drawer title="How to compute without lying">
          <p>In interval arithmetic each number is a pair, a lower and an upper bound. Sums and products are worked out with the lower bound rounded down and the upper one rounded up. So the true value is always caught between them, whatever the machine does with its last digit.</p>
          <p>For a step in time the computer first finds a rough box that no path can leave during the step, with the same argument that proves that solutions exist. Then it takes a Taylor polynomial from the small box and adds the error term, bounded over the rough one. An upright box around a slanted one is too large, and at the next step that waste is stretched again. Boxes that turn with the flow avoid most of it.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'Lorenz’s equations describe rolls of warm fluid by three numbers, and are close to real fluids only for weak heating.',
        'Two steady rolls can both hold while the border between their regions is infinitely folded.',
        'Computation can prove a theorem if every rounding error is caught in a box.',
      ]}>
        <ModuleLink href="/chaos">Chaos</ModuleLink> for what sensitive dependence means, <ModuleLink href="/fractals/lorenz">Fractals</ModuleLink> for the shape of the attractor, <Link href="/diff-equations/numerical" className={LINK}>Numerical Methods</Link> for ordinary solvers, and <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for proofs that a computer checks line by line.
      </Closing>
    </DiffEquationsPageLayout>
  );
}

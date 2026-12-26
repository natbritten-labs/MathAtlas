import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { FindTheLawDemo } from '@/components/PartialDifferentialEquations/Laws/FindTheLawDemo';
import { NeighbourAverageDemo } from '@/components/PartialDifferentialEquations/Laws/NeighbourAverageDemo';
import { OneShapeFourLawsDemo } from '@/components/PartialDifferentialEquations/Laws/OneShapeFourLawsDemo';

export const metadata: Metadata = {
  title: 'Laws About Neighbours | Partial Differential Equations | MathAtlas',
  description: 'Draw one shape and hand it to four laws at once, see what a point can know about its neighbours, and read a hidden law out of a film.',
};

export default function LawsAboutNeighboursPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="laws-about-neighbours">
      <Opening title="Laws About Neighbours">
        How does a drop of milk know how to spread? It does not. Each speck of it only feels what is right beside it. Yet out of such short-sighted rules come the weather, the sound of a violin and the stripes of a fish.
      </Opening>

      <Part title="One Shape, Four Laws" intro="Draw a shape, press play and compare. Then try the block, whose edges are as sharp as can be." demo={<OneShapeFourLawsDemo />} minHeight={1150}>
        <Prose>
          Each of these laws is a <strong>partial differential equation</strong>: a rule that ties how a quantity changes in time to how it changes from place to place. The height u depends on the place x and the time t. Write u<sub>t</sub> for how fast it is changing here, u<sub>x</sub> for the slope, and u<sub>xx</sub> for the bend. “Partial” means that only one of the two is varied while the other stands still.
        </Prose>
        <Formula>u<sub>t</sub> = −u<sub>x</sub> &nbsp;&nbsp; u<sub>t</sub> = u<sub>xx</sub> &nbsp;&nbsp; u<sub>tt</sub> = u<sub>xx</sub> &nbsp;&nbsp; u<sub>t</sub> = −u<sub>xxx</sub></Formula>
        <Prose>
          The four differ by one small sign or one more derivative, and the difference is enormous. The first carries a shape along. The second wipes it out. The third splits it, and the fourth combs it into ripples.
        </Prose>
      </Part>

      <Part title="How Far Am I from the Average?" intro="Put the ring on a hilltop, in a hollow and on a slope. Then shrink it." demo={<NeighbourAverageDemo />} minHeight={1350}>
        <Prose>
          In two dimensions there are two bends, one along each axis, and their sum has a name: the <strong>Laplacian</strong>. It is what a point feels when all directions count alike. The demo shows what it measures. Take the average height on a small ring, subtract the height in the middle, and scale by the size of the ring.
        </Prose>
        <Fact kind="Fact" name="What the Laplacian measures">
          If u has continuous second derivatives near a point p, then u<sub>xx</sub> + u<sub>yy</sub> at p is the limit, as r shrinks to 0, of 4/r<sup>2</sup> times (the average of u on the circle of radius r round p, minus u(p)).
        </Fact>
        <Drawer title="Why a ring gives the sum of two bends">
          <p>Close to p, the height is u(p) plus a tilt plus a bend. Going once round the ring, the tilt adds up to nothing: what rises on one side falls on the other. In the bend, x<sup>2</sup> and y<sup>2</sup> each average to r<sup>2</sup>/2 and the mixed part xy averages to 0. What is left is u(p) + (u<sub>xx</sub>/2)(r<sup>2</sup>/2) + (u<sub>yy</sub>/2)(r<sup>2</sup>/2), which is u(p) + (r<sup>2</sup>/4)(u<sub>xx</sub> + u<sub>yy</sub>). The rest is smaller than r<sup>2</sup>.</p>
        </Drawer>
      </Part>

      <Part title="Read the Law out of a Film" intro="Guess the law from the film before you look at the line below it. Then add noise." demo={<FindTheLawDemo />} minHeight={1050}>
        <Prose>
          Most of these equations were found by reasoning about heat, tension or flow. Today one can also go the other way. A computer watches, measures the slopes and bends everywhere, and looks for the shortest formula that explains the change.
        </Prose>
        <Prose>
          It works because the law is the same at every point and every moment. A film of 40 frames with 160 points each is thousands of examples of one short sentence. It fails when the film is noisy, or when so little happens in it that several laws would look alike.
        </Prose>
      </Part>

      <Closing points={[
        'A partial differential equation says how each point responds to what is right beside it.',
        'The Laplacian compares a point with the average of its surroundings.',
        'A small change in the law can decide whether a shape travels, fades, splits or unravels.',
      ]}>
        <Link href="/partial-differential-equations/heat" className={LINK}>Heat</Link> for the second law on a plate that you paint, <Link href="/partial-differential-equations/teaching-a-computer" className={LINK}>Teaching a Computer</Link> to run a law of your own, and <ModuleLink href="/fourier/heat-equation">the heat equation</ModuleLink> in Fourier Analysis for a view through waves.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}

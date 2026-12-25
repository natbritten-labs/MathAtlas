import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { TimeCurvatureDemo } from '@/components/Relativity/Curvature/TimeCurvatureDemo';
import { ParallelTransportCurved } from '@/components/Relativity/Curvature/ParallelTransportCurved';
import { MetricTensorVisualizer } from '@/components/Relativity/Curvature/MetricTensorVisualizer';

export const metadata: Metadata = {
  title: 'Curved Spacetime | Relativity | MathAtlas',
  description:
    'Switch off curved space and see that things still fall, carry an arrow round a loop you draw, and write a metric of your own to see its light cones, rulers and curvature.',
};

export default function CurvedSpacetimePage() {
  return (
    <RelativityPageLayout slug="curved-spacetime">
      <PageHeader title="Curved Spacetime" theme="amber">
        <p>
          Gravity is usually pictured as a heavy ball on a rubber sheet. The picture shows curved <em>space</em>, and leaves out curved <em>time</em>, which is what makes an apple fall.
        </p>
      </PageHeader>

      <DemoSection title="What the Rubber Sheet Leaves Out" try="The first view is the rubber sheet’s world: space is curved, time is not. Switch on curved time, then throw faster and faster things." demo={<TimeCurvatureDemo />} minHeight={1100}>
        <Prose>
          The sheet has a second fault. The small ball rolls into the dent because ordinary gravity pulls it down, so the picture uses gravity to explain gravity. The field of clocks above does better. Clocks run slower near the star, and a falling body
          takes the path along which its own clock counts the most time between two events. That compromise between height and speed is the familiar arc of a thrown ball.
        </Prose>
        <Formula>
          ds² ≈ −(1 − 2GM/rc²) c²dt² + (1 + 2GM/rc²)(dx² + dy² + dz²)
        </Formula>
        <Prose>
          Both brackets differ from 1 by the same small amount. But in one second a thrown ball covers a few metres of space and 300,000 kilometres of time (one second, times c). The curvature of time therefore counts far more, by the factor c²/v². Only light covers
          as much space as time, and for light the two halves are equal.
        </Prose>
      </DemoSection>

      <DemoSection title="An Arrow Carried Home" try="Draw a loop on the map. Then try to draw one on the bent paper that turns the arrow." demo={<ParallelTransportCurved />} minHeight={1000}>
        <TheoremProof
          kind="Theorem"
          name="Curvature is what a loop remembers"
          accent="amber"
          statement={<>On a surface, an arrow carried round a loop without being turned comes back turned by the total curvature inside: angle = ∫ K dA.</>}
        >
          <p>
            Cut the inside into small patches and carry the arrow round each. Neighbouring patches share an edge, walked once each way, so the turns along inner edges cancel and only the outer loop is left. The turns therefore add.
          </p>
          <p>
            Round one tiny patch the turn is proportional to its area. The constant of proportion is K, which is how curvature can be defined. On a ball of radius R it is 1/R². In spacetime the same definition works in every pair of directions, and
            the table of all the answers is Riemann’s curvature tensor.
          </p>
        </TheoremProof>
        <Prose>
          Nothing here needed a view from outside. Creatures living in the surface can carry the arrow, compare, and learn that their world is curved. Carl Friedrich Gauss proved this in 1827 and called it a remarkable theorem. We are in the same position inside
          spacetime, and the arrows we carry are spinning gyroscopes, as in{' '}
          <Link href="/relativity/tests-of-relativity" className={LINK}>
            Tests of Relativity
          </Link>
          .
        </Prose>
      </DemoSection>

      <DemoSection title="Write Your Own Geometry" try="Pick a start, then edit a formula. Drag the point and watch the straightest lines bend." demo={<MetricTensorVisualizer />} minHeight={1100}>
        <Prose>
          A <strong className="text-foreground">metric</strong> is a rule for turning steps on a map into real distances. It can change from place to place, and it is all there is to know about a geometry: straightest lines, areas, angles and curvature
          follow from it. If one direction counts as negative, the rule describes a spacetime, and the steps whose length is zero are the paths of light.
        </Prose>
        <DeepDive title="From the metric to curvature" accentColor="amber">
          <p>
            The Christoffel symbols say how the map’s own grid lines fail to be straight: Γ<sup>a</sup>
            <sub>bc</sub> = ½ g<sup>ad</sup>(∂<sub>b</sub>g<sub>dc</sub> + ∂<sub>c</sub>g<sub>db</sub> − ∂<sub>d</sub>g<sub>bc</sub>). They can be large in a perfectly flat place, for example in polar coordinates.
          </p>
          <p>
            Curvature needs one more derivative. At any single point you can choose coordinates that make all the Γ vanish. That is the falling cabin of{' '}
            <Link href="/relativity/equivalence-principle" className={LINK}>
              The Equivalence Principle
            </Link>
            . You cannot in general make their derivatives vanish as well, and what is left is the tide.
          </p>
          <p>
            The demo reads your formulas and differentiates them exactly, by carrying the first and second derivatives along with every number it computes. No small step sizes are involved.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Everyday gravity is curved time. Curved space matters only for things that move close to the speed of light.</li>
          <li>Curvature can be measured from within: carry an arrow round a loop and see whether it comes back turned.</li>
          <li>The metric turns coordinates into real times and distances, and determines everything else.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/geodesics" className={LINK}>
            Geodesics and Orbits
          </Link>{' '}
          for the straightest paths, <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for curved surfaces in general, and <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for the half-plane.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}

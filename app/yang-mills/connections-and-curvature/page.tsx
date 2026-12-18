import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DrawALoop } from '@/components/YangMills/Curvature/DrawALoop';
import { RollingBall } from '@/components/YangMills/Curvature/RollingBall';
import { ShrinkTheLoop } from '@/components/YangMills/Curvature/ShrinkTheLoop';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Connections and Curvature | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Parallel transport, holonomy and curvature computed live: drag a loop over a field, shrink a non-abelian square to a point, and roll a ball round a rectangle.',
};

export default function CurvaturePage() {
  return (
    <YangMillsPageLayout slug="connections-and-curvature">
      <PageHeader title="Connections and Curvature" theme="orange">
        <p>
          A connection is a rule for carrying something along a path: a direction, a phase, a colour. Carry it round a closed loop and it may come back changed. That change is called
          the holonomy of the loop, and the holonomy of very small loops, per unit of area, is the curvature. A Yang–Mills field is a connection, and its force on particles is the
          curvature.
        </p>
      </PageHeader>

      <Section
        title="Round the Loop, or Across the Inside"
        intro="Orange and blue show curvature. Drag the corners of the yellow loop. One number comes from walking round it, the other from adding up the colour inside."
        demo={<DrawALoop />}
        minHeight={900}
      >
        <Formula>
          ∮<sub>∂D</sub> A · dx = ∬<sub>D</sub> F, with F = ∂<sub>x</sub>A<sub>y</sub> − ∂<sub>y</sub>A<sub>x</sub>
        </Formula>
        <Prose>
          This is Stokes’s theorem, and it holds because phases simply add. In mathematics the connection lives on a bundle, a copy of the group attached to each point, and the
          picture of directions carried over a curved surface is in <ModuleLink href="/differential-geometry/parallel-transport">Differential Geometry: Parallel Transport</ModuleLink>.
          For matrices there is no such formula for a large loop, because the order of the factors matters.
        </Prose>
      </Section>

      <Section
        title="A Square Shrinking to a Point"
        intro="Now the transport is by SU(2) matrices. The loop estimate of the curvature is in orange and the exact value in green. Set the angle and the slope, then shrink the square."
        demo={<ShrinkTheLoop />}
        minHeight={800}
      >
        <TheoremProof
          accent="orange"
          name="curvature of a connection"
          statement={
            <>
              For a smooth connection, transport anticlockwise round a square of side ε is 1 − ε²F<sub>xy</sub> + O(ε³), where F<sub>xy</sub> = ∂<sub>x</sub>A<sub>y</sub> − ∂<sub>y</sub>A<sub>x</sub>{' '}
              + [A<sub>x</sub>, A<sub>y</sub>].
            </>
          }
        >
          <p>
            Transport along a short side multiplies by exp(−εA), with A taken at the middle of the side. Let A<sub>x</sub> and A<sub>y</sub> be the values at the centre of the
            square. The bottom and top sides contribute ∓ε(A<sub>x</sub> ∓ ½ε∂<sub>y</sub>A<sub>x</sub>), and the right and left sides ∓ε(A<sub>y</sub> ± ½ε∂<sub>x</sub>A<sub>y</sub>).
          </p>
          <p>
            Multiply the four exponentials in order. The terms of order ε cancel in pairs. At order ε² the derivative terms add to −ε²(∂<sub>x</sub>A<sub>y</sub> − ∂<sub>y</sub>A<sub>x</sub>),
            and by the identity e<sup>εX</sup>e<sup>εY</sup>e<sup>−εX</sup>e<sup>−εY</sup> = 1 + ε²[X, Y] + O(ε³), applied with X = A<sub>y</sub> and Y = A<sub>x</sub> because the
            later side stands on the left, the order of the factors leaves ε²[A<sub>y</sub>, A<sub>x</sub>] = −ε²[A<sub>x</sub>, A<sub>y</sub>].
          </p>
        </TheoremProof>
        <Prose>
          The bracket [A<sub>x</sub>, A<sub>y</sub>] is the new term in Yang–Mills theory. It makes the curvature quadratic in the field, so the field acts as a source for itself.{' '}
          <Lesson slug="non-abelian-fields" /> shows what that does to waves.
        </Prose>
      </Section>

      <Section
        title="A Connection You Can Hold"
        intro="Put a ball on a table and roll it round a rectangle, never slipping and never spinning on the spot. It comes home to the same place. Look at the paint."
        demo={<RollingBall />}
        minHeight={780}
      >
        <Prose>
          Here the group is the rotations SO(3), and rolling is the rule of transport. The curvature is constant: one radian of turn per unit of area, when length is measured in
          radii. Every orientation can be reached by some closed path, which is why a ball on a table can be brought to any orientation by rolling alone. For the double cover of the
          rotations by SU(2), see <ModuleLink href="/lie-groups/su2-quaternions">Lie Groups: SU(2) and Quaternions</ModuleLink>.
        </Prose>
        <DeepDive title="Holonomy knows everything about the connection" accentColor="orange">
          <p>
            Given the holonomy of every loop through one point, the connection can be rebuilt, up to a change of gauge. Carry the point’s frame out along some chosen path to every
            other point, and use that as the convention. Then the transport between any two neighbours is the holonomy of the loop that goes out along one path, across, and back
            along the other.
          </p>
          <p>
            This is why physicists take the traces of holonomies, called Wilson loops, as the observables of a gauge theory. For the groups SU(N) the traces for all loops determine
            the connection up to gauge, and <Lesson slug="confinement" /> reads the force between charges from them. The rigorous results in two dimensions, and several of those in
            higher dimensions, are stated directly in terms of the probability distribution of these loops.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A connection carries values along paths, and its holonomy is what a closed loop does.</li>
          <li>Curvature is the holonomy of small loops per unit of area.</li>
          <li>For phases, the angle round a loop equals the curvature added up inside it.</li>
          <li>For matrices the curvature has an extra term, the bracket [A<sub>x</sub>, A<sub>y</sub>].</li>
          <li>A constant non-abelian field can therefore have curvature, which is impossible in electromagnetism.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}

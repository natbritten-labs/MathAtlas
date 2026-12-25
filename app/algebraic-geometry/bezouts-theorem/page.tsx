import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { IntersectionCounter } from '@/components/AlgebraicGeometry/Bezout/IntersectionCounter';
import { PushTogether } from '@/components/AlgebraicGeometry/Bezout/PushTogether';
import { ComplexMeetings } from '@/components/AlgebraicGeometry/Bezout/ComplexMeetings';

export default function BezoutsTheoremPage() {
  return (
    <AlgebraicGeometryPageLayout slug="bezouts-theorem">
      <PageHeader title="Bézout’s Theorem" theme="violet">
        <p>
          Two ellipses can cross four times. They can also cross twice, or not at all. Yet there is a sense in which the answer is always four. To see it you have to count the meetings that the picture leaves out.
        </p>
      </PageHeader>

      <DemoSection title="All the Meetings" try="Drag the gold ellipse away until nothing meets, and watch the row of boxes." demo={<IntersectionCounter />} minHeight={980}>
        <TheoremProof kind="Theorem" name="Bézout" statement="In the projective plane over the complex numbers, two curves of degrees m and n with no common piece meet in exactly mn points, counted with multiplicity." accent="violet">
          <p>Here is the main idea. Choose coordinates so that no two meetings have the same x and none is at infinity. Write both equations as polynomials in y whose coefficients are polynomials in x. They have a common root y exactly when one determinant, the <strong>resultant</strong>, is zero.</p>
          <Formula>Res(x) = 0 ⟺ f(x, y) = g(x, y) = 0 for some y</Formula>
          <p>Its entries are arranged so that every term has degree mn in x. If the curves have no common piece, the resultant is not zero as a polynomial. So it has exactly mn complex roots, counted with multiplicity, and each is the x of a meeting.</p>
          <p>What takes more work is to show that the multiplicity of the root does not depend on the coordinates, and agrees with the local count in the next demo.</p>
        </TheoremProof>
        <Prose>
          This demo computes just that way, with whole-number arithmetic after a change of view that keeps everything in sight. Étienne Bézout published the general count in 1779. Isaac Newton and Colin Maclaurin had used the rule for curves long before, and proofs complete by modern standards had to wait for a careful definition of multiplicity.
        </Prose>
      </DemoSection>

      <DemoSection title="One Place, Several Meetings" try="Choose a pair, set the nudge to none, then move it both ways." demo={<PushTogether />} minHeight={920}>
        <Prose>
          Touching counts as meeting twice, because the smallest nudge gives two nearby meetings. How many times should an awkward meeting count? Algebra answers without moving anything. Take all power series in x and y, and treat two as equal when they differ by a combination of f and g. The number of independent ones left is the multiplicity.
        </Prose>
        <Formula>multiplicity at p = dim (power series at p) / (f, g)</Formula>
        <Prose>
          Each green tile is a monomial that cannot be rewritten in terms of smaller powers. For a parabola and its tangent, y = 0 and x<sup>2</sup> = 0 leave only 1 and x: two tiles, two meetings.
        </Prose>
      </DemoSection>

      <DemoSection title="Where the Missing Ones Go" try="Slide the line up through the top of the circle and keep going." demo={<ComplexMeetings />} minHeight={860}>
        <Prose>
          A line has two real dimensions when x is complex, so it cannot be drawn on paper together with the curve. But each meeting is known by its x, and that is a point of the complex plane. The second picture shows all of them. When the line moves away from the circle, the two meetings collide and turn off into the complex plane.
        </Prose>
        <DeepDive title="Why pairs, and why right angles?" accentColor="violet">
          <p>The curve and the line have real equations. Replacing i by −i throughout changes nothing in them, so it swaps solutions among themselves. Complex meetings come as mirror images.</p>
          <p>
            Near a tangency the equation for x looks like (x − a)<sup>2</sup> = k, where k is proportional to how far the line has moved. For k positive the solutions are a ± √k, on the real line. For k negative they are a ± i√|k|, at right angles to it. The square root also explains the sudden speed at the moment of collision.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Over the complex numbers, with points at infinity and multiplicities counted, curves of degrees m and n with no common piece meet mn times.</li>
          <li>Over the real numbers, mn is only an upper bound for the number of meeting points.</li>
          <li>The multiplicity is the dimension of a small algebra attached to the point, and the meeting splits into that many simple ones when nudged.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="cubic-curves-and-nine-points">Cubic Curves and Nine Points</LessonLink>, where the nine meetings of two cubics hold a surprise, and <ModuleLink href="/beautiful-varieties/amoebas-and-tropical-curves">Amoebas &amp; Tropical Curves</ModuleLink>, where the same count can be done with straight segments.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

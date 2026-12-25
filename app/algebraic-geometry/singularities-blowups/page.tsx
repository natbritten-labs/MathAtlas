import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { BlowupAnimator } from '@/components/AlgebraicGeometry/Blowups/BlowupAnimator';
import { SingularityBench } from '@/components/AlgebraicGeometry/Blowups/SingularityBench';
import { KnotAtThePoint } from '@/components/AlgebraicGeometry/Blowups/KnotAtThePoint';

export default function SingularitiesBlowupsPage() {
  return (
    <AlgebraicGeometryPageLayout slug="singularities-blowups">
      <PageHeader title="Singularities and Blow-ups" theme="violet">
        <p>
          Some curves cross themselves, or come to a sharp point. At such a place there is no single tangent line, and most tools stop working. The repair is to replace the one bad point by a whole line of directions, so that branches which arrive differently no longer meet.
        </p>
      </PageHeader>

      <DemoSection title="Lift It Off the Plane" try="Press “Lift off the plane”, then drag the picture to look from the side. Try “Two that touch” next." demo={<BlowupAnimator />} minHeight={980}>
        <Prose>
          Stand at the crossing and look out. Each line through the point has a direction. Raise that whole line to a height given by its direction, and the plane becomes a spiral ramp. The one point where all the lines met is now stretched into an upright line, with one point for each direction. This is the <strong>blow-up</strong> of the plane at a point.
        </Prose>
        <Prose>
          The vertical direction is reached from above and from below, so the top edge of the ramp has to be glued to the bottom edge. After the glue, the ramp is a Möbius band. The gold line closes up into a circle: it is a projective line, as in <LessonLink slug="projective-space">The Line at Infinity</LessonLink>.
        </Prose>
        <Formula>y = s·x, so y² − x² − x³ = x²(s² − 1 − x)</Formula>
        <Prose>
          In equations it is a substitution. Write y = s·x, where s is the slope. The factor x<sup>2</sup> stands for the new line, met twice because two branches passed through. Take it out, and the curve that remains is s<sup>2</sup> = 1 + x, a smooth parabola that meets the new line at the slopes 1 and −1.
        </Prose>
      </DemoSection>

      <DemoSection title="Repeat Until Smooth" try="Pick a curve and click down the steps. Then type one of your own." demo={<SingularityBench />} minHeight={1050}>
        <TheoremProof kind="Theorem" name="Resolution for plane curves" statement="Any plane curve over the complex numbers with no repeated factor becomes smooth after finitely many blow-ups at points." accent="violet">
          <p>Suppose m branches meet at a point, counted with multiplicity. Every curve has a genus budget, and a point of multiplicity m uses up m(m − 1)/2 of it. When m is at least 2 that is at least 1.</p>
          <Formula>(arithmetic genus after) = (arithmetic genus before) − m(m − 1)/2</Formula>
          <p>For a curve in one piece, the arithmetic genus of the lifted curve can never be negative. So the budget can be charged only finitely often, and the process stops. For several pieces, the same argument is run with a lower bound that depends on the number of pieces. It stops when every multiplicity is 1, and then the curve is smooth.</p>
        </TheoremProof>
        <DeepDive title="Surfaces, and everything else" accentColor="violet">
          <p>
            Heisuke Hironaka proved in 1964 that a variety of any dimension, over a field of characteristic zero such as the complex numbers, can be made smooth by blow-ups. The centres must be chosen with care, and they may be curves or larger sets, not only points. Hironaka received the Fields Medal in 1970, partly for this.
          </p>
          <p>
            Over fields of characteristic p the question is much harder. Its present state is described, with a date, in <LessonLink slug="where-it-leads">Where It Leads</LessonLink>. For surfaces whose singular points match the pictures called A, D and E, see <ModuleLink href="/beautiful-varieties/ade-singularities">The ADE Singularities</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Knot Around the Point" try="Carry x round zero and follow the white dots. Then compare the cusp with the crossing." demo={<KnotAtThePoint />} minHeight={980}>
        <Prose>
          With complex numbers for x and y, the plane has four real dimensions and a curve has two. Enclose the singular point in a small sphere. The sphere has three dimensions, and the curve cuts it in closed loops. What the curve looks like near the point is fixed by how those loops are knotted.
        </Prose>
        <Prose>
          To draw it, let x go once round a small circle. That is the long way round the ring in the picture. Each value of y is a point of a disc, which is the cross-section. For y<sup>2</sup> = x<sup>3</sup>, when x turns once, y turns one and a half times. After two turns of x it is back, having gone round three times. That is a trefoil.
        </Prose>
        <DeepDive title="Knots that come from equations" accentColor="violet">
          <p>
            Karl Brauner described these knots in 1928. Every one is made from torus knots by cabling: wrap a thinner cord round the last knot, a set number of times. The figure-eight knot never appears. All the crossings here turn the same way, and there is no way to draw the figure-eight like that.
          </p>
          <p>
            John Milnor studied the same picture in every dimension in a 1968 book. The number named after Milnor can be computed in three ways: by counting crossings of the braid, by adding costs of blow-ups, or as the dimension of an algebra. This page uses the first two, and its tests check that they agree. See <ModuleLink href="/knot-theory/torus-knots-and-braids">Torus Knots and Braids</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Blowing up a point replaces it with a projective line that has one point for each direction.</li>
          <li>Branches that cross are pulled apart at once. Branches that touch need more steps, but finitely many always suffice for a plane curve.</li>
          <li>Around a singular point, a complex curve cuts a small sphere in a knot or a link, and that link records the type of the point.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="curves-with-parametrisations">Curves You Can Drive Along</LessonLink>, where the same costs decide which curves can be parametrised, and <ModuleLink href="/knot-theory">Knot Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

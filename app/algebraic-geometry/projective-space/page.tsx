import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { RP2Visualizer } from '@/components/AlgebraicGeometry/Projective/RP2Visualizer';
import { HorizonCamera } from '@/components/AlgebraicGeometry/Projective/HorizonCamera';
import { ThreeCharts } from '@/components/AlgebraicGeometry/Projective/ThreeCharts';

export default function ProjectiveSpacePage() {
  return (
    <AlgebraicGeometryPageLayout slug="projective-space">
      <PageHeader title="The Line at Infinity" theme="violet">
        <p>
          Two railway tracks never meet, yet in a photograph they do, on the horizon. Geometry gets simpler if you take the photograph seriously and add the horizon to the plane. What do familiar curves do when they get there?
        </p>
      </PageHeader>

      <DemoSection title="The Plane, Seen on a Sphere" try="Bring infinity to the middle and see how the parabola closes up." demo={<RP2Visualizer />} minHeight={860}>
        <Prose>
          Put your eye at the centre of a ball, with the plane as a sheet of glass touching the ball at the top. Every line of sight that hits the glass also pierces the ball, at two opposite points. The level lines of sight never hit the glass. They pierce the ball on its equator, and those are the points at infinity: one for each direction of parallel lines.
        </Prose>
        <Prose>
          So a point of the <strong>projective plane</strong> is a line through the centre, written (x : y : z). Only the ratios count. The ordinary point (x, y) is (x : y : 1), and the points at infinity have z = 0. On the sphere, all great circles are alike. Which of them is called infinity is a choice.
        </Prose>
      </DemoSection>

      <DemoSection title="Photograph a Circle" try="Drag the circle back under the camera until it stops being an ellipse." demo={<HorizonCamera />} minHeight={880}>
        <Prose>
          A camera sends lines to lines, and does the same algebra to each point: multiply (x, y, 1) by a 3 × 3 table and divide by the last coordinate. Such a change of view turns any smooth real conic into any other. Seen this way there is only one smooth conic with real points, and the names ellipse, parabola and hyperbola say how it meets the line at infinity: not at all, once, or twice.
        </Prose>
        <TheoremProof kind="Fact" name="parallel lines" statement="In the projective plane, any two different lines meet in exactly one point." accent="violet">
          <p>Lines are given by equations ax + by + cz = 0 and a′x + b′y + c′z = 0, where neither triple is a multiple of the other. A common point is a solution (x, y, z) other than zero, and it is determined up to a factor:</p>
          <Formula>(x : y : z) = (bc′ − cb′ : ca′ − ac′ : ab′ − ba′)</Formula>
          <p>For parallel lines ab′ − ba′ = 0, so z = 0 and the point is at infinity. The proof uses only +, − and ×, so it holds over any field.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Three Windows on One Curve" try="Look at y = x³ in the chart y = 1. What is happening on the dashed line?" demo={<ThreeCharts />} minHeight={820}>
        <Prose>
          No single sheet of glass shows the whole projective plane, but three do. Set z = 1, or y = 1, or x = 1. Multiplying each term of the equation by a power of z, until all have the same degree, gives one equation that works in every window.
        </Prose>
        <DeepDive title="All circles share two points" accentColor="violet">
          <p>
            The circle x<sup>2</sup> + y<sup>2</sup> − 2ax − 2by + c = 0 becomes x<sup>2</sup> + y<sup>2</sup> − 2axz − 2byz + cz<sup>2</sup> = 0. Put z = 0 and only x<sup>2</sup> + y<sup>2</sup> = 0 is left, whose solutions are (1 : i : 0) and (1 : −i : 0). Every circle passes through these two complex points at infinity.
          </p>
          <p>That explains why two circles cross at most twice in the plane, although two conics can meet four times. Two of the four are always used up there. It also explains why three points fix a circle and five are needed for a conic.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The projective plane is the ordinary plane with one extra point for each direction. The extra points form a line.</li>
          <li>Over any field, two different lines of it always meet in one point.</li>
          <li>All smooth real conics with real points are the same curve up to a change of view.</li>
          <li>A curve of degree d meets the line at infinity d times, with repeats and complex points counted, unless it contains that line.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="bezouts-theorem">Bézout’s Theorem</LessonLink>, which needs the points at infinity to come out even, and <ModuleLink href="/knot-theory">Knot Theory</ModuleLink>, where another point at infinity turns space into a sphere.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

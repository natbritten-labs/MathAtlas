import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { GroupLawAnimator } from '@/components/AlgebraicGeometry/Addition/GroupLawAnimator';
import { ParameterSpaceExplorer } from '@/components/AlgebraicGeometry/Addition/ParameterSpaceExplorer';
import { FiniteFieldElliptic } from '@/components/AlgebraicGeometry/Addition/FiniteFieldElliptic';

export default function EllipticCurvesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="elliptic-curves">
      <PageHeader title="Adding Points on a Cubic" theme="violet">
        <p>
          Points of the plane do not come with a sensible way to add two of them and stay on a given curve. Smooth cubics are the exception. A straight line and a mirror are all you need, and the result behaves just like ordinary addition.
        </p>
      </PageHeader>

      <DemoSection title="A Line and a Mirror" try="Drag P and Q. Then choose “Keep adding P” and move P a little." demo={<GroupLawAnimator />} minHeight={980}>
        <Prose>
          A line meets a cubic three times, by <LessonLink slug="bezouts-theorem">Bézout’s theorem</LessonLink>. So two points of the curve choose a third. Reflect that one in the horizontal axis and call the result P + Q. The point at infinity, where all upright lines meet, acts as zero. A smooth cubic with such a zero chosen is called an <strong>elliptic curve</strong>.
        </Prose>
        <TheoremProof kind="Theorem" name="The group law" statement="On a smooth cubic y² = x³ + ax + b, over any field where 2 and 3 are not zero, this rule makes the points into a commutative group with the point at infinity as zero." accent="violet">
          <p>Most of it is visible. The line through P and Q is the line through Q and P, so P + Q = Q + P. The line through P and the point at infinity is upright. It meets the curve again at −P, the mirror image, and reflecting gives P back. So P + 0 = P. The upright line also shows P + (−P) = 0.</p>
          <p>The third meeting has coordinates in the same field, because one root of a cubic is found from the other two by the sum of roots:</p>
          <Formula>x = m² − x(P) − x(Q),  where m is the slope of the line</Formula>
          <p>What is not visible is that (P + Q) + R = P + (Q + R). That is a real theorem, and there is a beautiful reason for it in <LessonLink slug="cubic-curves-and-nine-points">Cubic Curves and Nine Points</LessonLink>.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="A Map of All the Curves" try="Drag the point across the rose curve and watch what happens to the loop." demo={<ParameterSpaceExplorer />} minHeight={820}>
        <Prose>
          Each pair (a, b) gives one curve, so the curves themselves form a plane. Most points of it are smooth cubics. The rose curve, 4a<sup>3</sup> + 27b<sup>2</sup> = 0, marks the ones that are not. It has a cusp of its own, at the pair (0, 0), whose curve also has a cusp.
        </Prose>
        <DeepDive title="What j knows" accentColor="violet">
          <p>
            Two pairs can describe the same curve in different coordinates. Putting x = u<sup>2</sup>x′ and y = u<sup>3</sup>y′ changes (a, b) to (a/u<sup>4</sup>, b/u<sup>6</sup>). The combination that survives is <strong>j = 1728 · 4a<sup>3</sup>/(4a<sup>3</sup> + 27b<sup>2</sup>)</strong>.
          </p>
          <p>
            Over the complex numbers, equal j means the same curve. Over the real numbers j is not quite enough. When u<sup>2</sup> is negative, the change of coordinates turns (a, b) into a pair with b of the other sign. The two real curves can look quite different, although they are the same complex curve. The number 1728 = 12<sup>3</sup> keeps j a good number in every characteristic.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Same Sum on a Clock" try="Tap points of the curve, or use the sliders. Then look at all the multiples of P." demo={<FiniteFieldElliptic />} minHeight={1150}>
        <Prose>
          The formulas use only the four operations, so they work wherever those do. Here x and y are hours on a clock with p hours, for a prime p. The curve is a scatter of dots and the “line” is a pattern of squares, yet everything said about lines, thirds and mirrors stays true.
        </Prose>
        <Prose>
          The points always form one cycle or a product of two. How many points there are is a deep question in its own right. It is the subject of <LessonLink slug="counting-over-finite-fields">Counting over Finite Fields</LessonLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Three points of a smooth cubic that lie on a line add up to zero. That one rule defines the addition.</li>
          <li>The rule needs only +, −, × and ÷, so it works over the real numbers, over the fractions and modulo a prime.</li>
          <li>Over the complex numbers the type of a smooth cubic is one number, j. The curves that are not smooth form a cuspidal curve in the (a, b) plane.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink>, on the points with fractions for coordinates, <ModuleLink href="/cryptography/elliptic-curves">elliptic curves in Cryptography</ModuleLink>, and <ModuleLink href="/beautiful-varieties/curves-are-doughnuts">Elliptic Curves Are Doughnuts</ModuleLink>.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

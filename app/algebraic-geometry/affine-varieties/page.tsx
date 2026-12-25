import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { AlgebraicCurveGallery } from '@/components/AlgebraicGeometry/Curves/AlgebraicCurveGallery';
import { FunctionsOnACurve } from '@/components/AlgebraicGeometry/Curves/FunctionsOnACurve';
import { BuildACurve } from '@/components/AlgebraicGeometry/Curves/BuildACurve';

export default function AffineVarietiesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="affine-varieties">
      <PageHeader title="Shapes from Equations" theme="violet">
        <p>
          Write down a polynomial in x and y and mark every point where it is zero. A few symbols can draw a clover, a heart or a figure eight. What shape does an equation have, and what does the algebra know about it that the eye can’t see?
        </p>
      </PageHeader>

      <DemoSection title="Type a Curve" try="Pick a curve, change a number in its equation, then ask how it was counted." demo={<AlgebraicCurveGallery />} minHeight={960}>
        <Prose>
          The set of points where a polynomial f is zero is written V(f) and called an <strong>affine variety</strong>. Several equations at once give a variety too: the points that satisfy them all. These pictures show the real solutions only. Most equations also have complex solutions, and the
          theorems of the subject are usually simplest when those are counted.
        </Prose>
        <Formula>V(f) = {'{'} (x, y) : f(x, y) = 0 {'}'}</Formula>
        <DeepDive title="How can a computer be sure?" accentColor="violet">
          <p>
            A plotting program tests pixels, and can miss a small oval or join two branches that never meet. This one first finds the places where the number of solutions above a line can change. They are roots of a polynomial in one variable, the <strong>discriminant</strong>, worked out in whole numbers.
          </p>
          <p>
            Jacques Charles François Sturm showed in 1829 how to count the real roots of a polynomial between two fractions exactly, without finding them. That count is made between each two neighbouring special places. The curve cannot change in between, so the picture can be joined up strand by strand. The idea, taken to any number of variables, is
            George Collins’s cylindrical algebraic decomposition of 1975.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Functions That Live on a Curve" try="Move the point round and compare the two formulas. Then try a pair that disagree." demo={<FunctionsOnACurve />} minHeight={900}>
        <Prose>
          On the circle, x² and 1 − y² are the same function, though the formulas differ. So the natural functions on a curve are polynomials, with two of them counted as equal when their difference is a multiple of the curve’s equation. They can be added and multiplied, and together they form the curve’s
          <strong> coordinate ring</strong>. Much of the geometry can be read from that ring alone. <LessonLink slug="algebra-geometry-dictionary">The Algebra–Geometry Dictionary</LessonLink> does so.
        </Prose>
        <TheoremProof kind="Fact" name="when two formulas agree" statement="On the circle, two real polynomials g and h take the same values everywhere exactly when x² + y² − 1 divides g − h." accent="violet">
          <p>If g − h = q · (x² + y² − 1), then g − h is zero on the circle. That is one direction.</p>
          <p>For the other, divide g − h by x² + y² − 1, thinking of both as polynomials in x. What is left over has the form a(y) x + b(y). It is zero on the whole circle, and with a point (x, y) the circle also contains (−x, y). So a(y) x + b(y) = 0 and −a(y) x + b(y) = 0.</p>
          <p>Hence b(y) = 0 and a(y) = 0 for every y strictly between −1 and 1. A polynomial with infinitely many roots is zero, so nothing is left over.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Build a Curve with Many Loops" try="Push the two ellipses one way, then the other. How many loops can you get?" demo={<BuildACurve />} minHeight={860}>
        <Prose>
          Near a crossing, the product of two equations looks like uv = 0. Adding a small constant turns it into uv = c, a hyperbola, and the sign of c decides which way the crossing opens. Harnack proved that a smooth real curve of degree d has at most (d − 1)(d − 2)/2 + 1 pieces, with the points at infinity included, and that
          the number can always be reached. How the pieces can be nested is still open in general: it is part of the sixteenth problem on Hilbert’s list of 1900. <ModuleLink href="/beautiful-varieties/real-curve-zoo">The Real Curve Zoo &amp; Hilbert’s 16th</ModuleLink> tells that story.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A variety is the set of common solutions of polynomial equations.</li>
          <li>The number of loops, branches and singular points of a real plane curve can be found exactly.</li>
          <li>Two polynomials give the same function on a curve when their difference is a multiple of its equation. This holds for the circle, and for any curve whose equation cannot be factorised and that has a smooth real point.</li>
          <li>Multiplying equations puts shapes together, and a small push takes the crossings apart.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="algebraic-surfaces">The Surface Studio</LessonLink> for equations in three variables, and <LessonLink slug="bezouts-theorem">Bézout’s Theorem</LessonLink> for where two curves meet.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

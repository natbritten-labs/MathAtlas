import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { SpinALine } from '@/components/AlgebraicGeometry/Parametric/SpinALine';
import { HiddenDoublePoint } from '@/components/AlgebraicGeometry/Parametric/HiddenDoublePoint';
import { GenusBudget } from '@/components/AlgebraicGeometry/Parametric/GenusBudget';

export default function ParametrisationsPage() {
  return (
    <AlgebraicGeometryPageLayout slug="curves-with-parametrisations">
      <PageHeader title="Curves You Can Drive Along" theme="violet">
        <p>
          An equation tells you whether a point is on a curve. A parametrisation takes you there: give it a time t and it returns a place. Some curves have one made of plain fractions in t. Others cannot, however clever you are. What decides?
        </p>
      </PageHeader>

      <DemoSection title="Spin a Line" try="Swing the line round the circle, then try the same trick on the smooth cubic." demo={<SpinALine />} minHeight={880}>
        <TheoremProof kind="Example" name="the circle" statement="Every point of the circle x² + y² = 1 except (−1, 0) is ((1 − t²)/(1 + t²), 2t/(1 + t²)) for exactly one t." accent="violet">
          <p>The line of slope t through (−1, 0) is y = t(x + 1). Put it into the equation of the circle:</p>
          <Formula>(x + 1)(x − 1 + t<sup>2</sup>(x + 1)) = 0</Formula>
          <p>The first factor is the point we already have. The second gives x = (1 − t<sup>2</sup>)/(1 + t<sup>2</sup>), and then y = t(x + 1) = 2t/(1 + t<sup>2</sup>). Any other point of the circle lies on exactly one such line, because (−1, 0) is the only point of the circle with x = −1.</p>
        </TheoremProof>
        <Prose>
          When t is a fraction, so are x and y. Clearing denominators gives every right triangle with whole-number sides, up to scale. <ModuleLink href="/fermats-last-theorem/curves-and-rational-points">Curves and Rational Points</ModuleLink> asks the same question of other curves, where the answers are far harder.
        </Prose>
      </DemoSection>

      <DemoSection title="The Double Point Behind Every Letter" try="Drag the four points, then press the button to find where the curve crosses itself." demo={<HiddenDoublePoint />} minHeight={880}>
        <Prose>
          The outlines of many typefaces are made of Bézier curves, each a cubic drawn by four control points. Eliminate the time t and an equation of degree three in x and y is left. The part you see is a stretch of a longer curve, and that longer curve always has a double point somewhere: on the curve, off it, or at infinity.
        </Prose>
        <DeepDive title="Why must it be there?" accentColor="violet">
          <p>
            Ask for two times s and t with the same position. Then x(s) − x(t) = 0 and y(s) − y(t) = 0, and s − t divides both. What is left, in terms of the sum s + t and the combination s<sup>2</sup> + st + t<sup>2</sup>, is two linear equations in two unknowns. They have one solution, unless they are parallel. So there is one pair {'{'}s, t{'}'}, real or
            complex, where the curve meets itself.
          </p>
          <p>A smooth cubic has no such point. Therefore no polynomial or rational formula in t can trace a smooth cubic, and the proof took two lines of algebra.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Genus Budget" try="Compare the smooth quartic with the figure eight and the three petals." demo={<GenusBudget />} minHeight={900}>
        <Prose>
          A plane curve of degree d starts with a budget of (d − 1)(d − 2)/2. Every singular point spends some of it: a crossing or a simple cusp costs one, a triple point with three separate directions costs three. Points at infinity and complex points count too. What is left is the <strong>genus</strong>.
        </Prose>
        <Formula>genus = (d − 1)(d − 2)/2 − (cost of the singular points)</Formula>
        <Prose>
          A curve in one piece over the complex numbers has a rational parametrisation exactly when its genus is 0. The number here was not found from the formula. The demo walks round each branch point of the complex curve and watches how the solutions change places. <LessonLink slug="genus-and-riemann-surfaces">Genus and Riemann
          Surfaces</LessonLink> shows the walk, and the holes that the genus counts.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Lines through a point of a conic, or through a double point of a cubic, give a parametrisation by fractions in t.</li>
          <li>A curve traced by cubic polynomials in t has exactly one double point, sometimes complex-timed or at infinity, unless it is not a true cubic.</li>
          <li>The genus is what is left of (d − 1)(d − 2)/2 after paying for the singular points.</li>
          <li>Over the complex numbers, genus 0 is exactly the condition for a parametrisation by rational functions.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="singularities-blowups">Singularities and Blow-ups</LessonLink> for what a singular point costs, and <LessonLink slug="moving-equations-around">Moving Equations Around</LessonLink> for a machine that eliminates t.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

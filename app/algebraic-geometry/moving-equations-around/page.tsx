import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { BuchbergerWorkbench } from '@/components/AlgebraicGeometry/Eliminate/BuchbergerWorkbench';
import { RobotArm } from '@/components/AlgebraicGeometry/Eliminate/RobotArm';
import { LinkageCurve } from '@/components/AlgebraicGeometry/Eliminate/LinkageCurve';
import { TheoremProver } from '@/components/AlgebraicGeometry/Eliminate/TheoremProver';

export default function MovingEquationsAroundPage() {
  return (
    <AlgebraicGeometryPageLayout slug="moving-equations-around">
      <PageHeader title="Moving Equations Around" theme="violet">
        <p>
          Solving equations at school means combining them until one letter disappears. There is a method that always does this for polynomials and always finishes. It turns out to steer robots, find the path of a machine part and prove theorems.
        </p>
      </PageHeader>

      <DemoSection title="Buchberger’s Algorithm" try="Go back to the two equations, then take one step at a time." demo={<BuchbergerWorkbench />} minHeight={1080}>
        <Prose>
          From two equations f = 0 and g = 0 you may conclude p · f + q · g = 0 for any polynomials p and q. All the conclusions together form the <strong>ideal</strong> of f and g. Every one of their curves goes through every common solution. A <strong>Gröbner basis</strong> is a list of conclusions from which all the others can be read by plain
          division.
        </Prose>
        <TheoremProof kind="Theorem" name="Buchberger, 1965" statement="A list of polynomials is a Gröbner basis when, for every pair, cancelling the two leading terms leaves something that the list reduces to 0. Adding what is left over whenever it is not 0 reaches such a list after finitely many steps." accent="violet">
          <p>The first statement is the deep part, and we take it as given. Here is why the process stops.</p>
          <p>Each polynomial that is added has a leading term that no earlier leading term divides, or it would have been reduced further. Draw the leading terms x<sup>i</sup>y<sup>j</sup> as points (i, j). A new point is never above and to the right of an old one.</p>
          <p>Such a sequence of points must end. Say the first point is (i, j). Every later one has first coordinate below i or second coordinate below j, so it lies on one of finitely many rows and columns. On each of those, each new point must come before the last one, which can happen only finitely often. The same argument, by induction, works for any number of letters.</p>
        </TheoremProof>
        <Prose>
          Bruno Buchberger found the method in his doctoral thesis of 1965 in Innsbruck, and named it after his adviser, Wolfgang Gröbner. In bad cases the numbers and degrees grow enormously, so the demo has a cap and says so when it stops.
        </Prose>
      </DemoSection>

      <DemoSection title="Steer a Robot Arm" try="Drag the target. Then stretch the arm until the two solutions become one." demo={<RobotArm />} minHeight={980}>
        <Prose>
          The motors turn angles, but the job is given as a place and a direction for the hand. The elbow has to be at the right distance from the shoulder and from the wrist, and those are two equations of degree two. With the letters taken in the right order, the basis ends in an equation with one unknown. Solve it and put the answer into the one before.
        </Prose>
        <Formula>x<sup>2</sup> + y<sup>2</sup> = a<sup>2</sup>,  (x − X)<sup>2</sup> + (y − Y)<sup>2</sup> = b<sup>2</sup></Formula>
      </DemoSection>

      <DemoSection title="The Curve a Linkage Draws" try="Watch the pen follow the violet curve, then change the length of a bar." demo={<LinkageCurve />} minHeight={1080}>
        <Prose>
          Four bars and four hinges turn a steady rotation into something more interesting. Write down where each hinge may be, and eliminate everything except the position of the pen. What remains is a single equation of degree at most six. Samuel Roberts found that degree in 1875.
        </Prose>
        <DeepDive title="Which curves can a linkage draw?" accentColor="violet">
          <p>
            In 1876 Alfred Kempe argued that for any polynomial curve, and any bounded piece of it, there is a linkage that draws it. His proof had gaps where linkages collapse and take a wrong turn. Michael Kapovich and John Millson gave a complete one in 2002. A popular summary is that there is a linkage that signs your name.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Machine That Proves Theorems" try="Run each theorem, then drag the figure. Which of them is false?" demo={<TheoremProver />} minHeight={1120}>
        <Prose>
          Give the points coordinates and a theorem becomes: whenever these polynomials are zero, that one is zero too. To prove it, suppose the claim c is not zero. Then some number t satisfies 1 = t · c. Add this equation to the hypotheses. If the basis comes out as 1, the assumptions contradict each other and the theorem holds, over the complex numbers and so over the real
          numbers too.
        </Prose>
        <Prose>
          The method is due to Wu Wen-Tsun, who used a close relative of it in the late 1970s, and to Buchberger, Deepak Kapur and others in the 1980s. <LessonLink slug="nullstellensatz">The Nullstellensatz</LessonLink> says why it always gives the right verdict over the complex numbers.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The ideal of some polynomials holds every conclusion you can draw by adding and multiplying.</li>
          <li>Buchberger’s algorithm always finishes, though it can take very long.</li>
          <li>With a suitable order of terms, a Gröbner basis eliminates letters one at a time.</li>
          <li>Reaching 1 means that there is no solution, even among the complex numbers. That is how a computer proves theorems of geometry.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="curves-with-parametrisations">Curves You Can Drive Along</LessonLink> for eliminating time from a moving point, and <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for ideals in general.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

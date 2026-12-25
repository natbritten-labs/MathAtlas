import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { EightForceTheNinth } from '@/components/AlgebraicGeometry/Nine/EightForceTheNinth';
import { WhyAdditionWorks } from '@/components/AlgebraicGeometry/Nine/WhyAdditionWorks';
import { NineFlexes } from '@/components/AlgebraicGeometry/Nine/NineFlexes';

export default function CubicsNinePointsPage() {
  return (
    <AlgebraicGeometryPageLayout slug="cubic-curves-and-nine-points">
      <PageHeader title="Cubic Curves and Nine Points" theme="violet">
        <p>
          Nine points are enough to fix a cubic, and two cubics meet in nine points. Those two facts seem to contradict each other. The way out is that the nine meeting points of two cubics are never independent: eight of them decide the last.
        </p>
      </PageHeader>

      <DemoSection title="Eight Force the Ninth" try="Drag any gold point. Then run through all the cubics that pass through the eight." demo={<EightForceTheNinth />} minHeight={920}>
        <TheoremProof kind="Theorem" name="Nine points of two cubics" statement="Let two plane cubics over the complex numbers meet in nine different points. Then every cubic that passes through eight of them passes through the ninth." accent="violet">
          <p>A cubic equation has ten coefficients. Passing through a point is one linear condition on them. The key step is that eight of the nine points always give eight <em>independent</em> conditions. Here is why it could fail: some special line or conic might hold too many of the points. But a line meets a cubic three times and a conic meets it six times, so at most three of the nine are on a line and at most six on a conic. A short case check then shows that the eight conditions are independent.</p>
          <p>So the cubics through the eight points form a space of dimension 10 − 8 = 2. The two given cubics f and g already fill it:</p>
          <Formula>any cubic through the eight = a·f + b·g</Formula>
          <p>At the ninth point f and g are both zero, and therefore so is a·f + b·g.</p>
        </TheoremProof>
        <Prose>
          Michel Chasles used this for cubics, and it is often called the Cayley–Bacharach theorem, after a general version stated by Arthur Cayley and put right by Isaak Bacharach. The puzzle at the top of the page is known as Cramer’s paradox. Gabriel Cramer and Leonhard Euler wrote to each other about it in the 1740s.
        </Prose>
      </DemoSection>

      <DemoSection title="Why Addition Works" try="Go through the steps, then drag P, Q and R." demo={<WhyAdditionWorks />} minHeight={860}>
        <Prose>
          In <LessonLink slug="elliptic-curves">Adding Points on a Cubic</LessonLink>, a line and a mirror define P + Q. That the order of a long sum does not matter is far from clear from the picture. The nine-point theorem settles it. Three lines multiplied together make a cubic, so two sets of three lines are two cubics. They are built to share eight points with the curve.
        </Prose>
        <Prose>
          The theorem is stated for nine different points. When some of them coincide, the result still holds, because both sides change continuously as the points move. The same trick gives <LessonLink slug="conics-and-pascal">Pascal’s theorem</LessonLink>: use a conic together with a line as one of the cubics.
        </Prose>
      </DemoSection>

      <DemoSection title="Nine Inflection Points" try="Zoom out to look for more, then try to make a fourth real one." demo={<NineFlexes />} minHeight={1080}>
        <Prose>
          An inflection point is where the curve changes from bending one way to bending the other. The tangent there meets the curve three times. Such points are found by a second cubic, the <strong>Hessian</strong>, made from second derivatives. Bézout says that there are nine meetings.
        </Prose>
        <DeepDive title="A pattern no real picture can show" accentColor="violet">
          <p>
            Choose an inflection point as zero. Then three points of the curve are on a line exactly when their sum is zero, and the inflection points are those with 3P = 0. Over the complex numbers there are nine, and they add like pairs of hours on a clock with three hours.
          </p>
          <p>
            So the line through two of them always holds a third. For real points in the plane, not all on one line, that is impossible: James Joseph Sylvester asked for a proof in 1893, and Tibor Gallai gave one in the 1930s. That is why at most three inflection points of a smooth cubic are real, and they always lie on one line. See <ModuleLink href="/beautiful-varieties/hesse-configuration">The Hesse Configuration</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>If two cubics meet in nine points, every cubic through eight of them goes through the ninth.</li>
          <li>Used on two sets of three lines, this shows that addition on a cubic does not depend on the order.</li>
          <li>A smooth cubic over the complex numbers has nine inflection points, and any line through two of them passes through a third. At most three are real.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="bezouts-theorem">Bézout’s Theorem</LessonLink> and <LessonLink slug="families-and-moduli">Families and Moduli</LessonLink>, where the cubics through eight points become a family to travel in.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

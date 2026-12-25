import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { WalkTheSheets } from '@/components/AlgebraicGeometry/Genus/WalkTheSheets';
import { SheetsInSpace } from '@/components/AlgebraicGeometry/Genus/SheetsInSpace';
import { CountTheHoles } from '@/components/AlgebraicGeometry/Genus/CountTheHoles';

export default function GenusPage() {
  return (
    <AlgebraicGeometryPageLayout slug="genus-and-riemann-surfaces">
      <PageHeader title="Genus and Riemann Surfaces" theme="violet">
        <p>
          Let x and y be complex numbers, and the curve you drew with a pen becomes a surface. It is closed, it may have holes, and the number of holes tells you more about the equation than any real picture can. Here is how to count them without ever seeing the surface.
        </p>
      </PageHeader>

      <DemoSection title="Take x for a Walk" try="Press “Once round 1”. Then drag x yourself, round two crosses at once." demo={<WalkTheSheets />} minHeight={960}>
        <Prose>
          For y<sup>2</sup> = x<sup>3</sup> − 2x, each x has two values of y. You might want to call them the plus root and the minus root, once and for all. The walk shows that you cannot. Go once round a point where the two are equal, and plus has turned into minus.
        </Prose>
        <Prose>
          Such a point is a <strong>branch point</strong>. The way that each trip shuffles the values is called the <strong>monodromy</strong> of the curve. It contains everything needed to build the surface.
        </Prose>
      </DemoSection>

      <DemoSection title="The Surface Itself" try="Drag to turn it. Cut away the far side, and switch what the height shows." demo={<SheetsInSpace />} minHeight={960}>
        <Prose>
          Bernhard Riemann’s idea, from 1851, was to stop choosing between the values. Lay one copy of the x-plane over another, one for each value of y, and join them so that a walk on the surface follows y smoothly. On this surface y is an honest function with one value at each point.
        </Prose>
        <Prose>
          The surface lives in four real dimensions, two for x and two for y. A picture has only three, so it has to leave one out and lets the sheets pass through each other. The colours put back what was lost. The square root has a page of its own in <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Count the Holes" try="Pick a curve and read down the table. Then change a coefficient." demo={<CountTheHoles />} minHeight={940}>
        <TheoremProof kind="Theorem" name="Riemann–Hurwitz, for curves over the x-line" statement="Let a complex curve in one piece have n sheets over the x-line, with its singular points pulled apart and its points at infinity added. If e runs over the sizes of the groups of sheets that join, then 2 − 2g = 2n − Σ(e − 1)." accent="violet">
          <p>Cut the sphere of all x, including infinity, into triangles, with every branch point at a corner. Lift the triangles to the curve. Each face and each edge has exactly n copies above it. Each corner has n copies too, except that at a branch point a group of e sheets shares one point, so e − 1 copies are missing.</p>
          <Formula>corners − edges + faces = 2n − Σ(e − 1)</Formula>
          <p>The left side is 2 for a sphere, and 2 − 2g for a closed surface with g holes.</p>
        </TheoremProof>
        <DeepDive title="Three roads to the same number" accentColor="violet">
          <p>
            The genus can be found from the shuffles, as here. It can be found from the degree and the singular points, as in <LessonLink slug="curves-with-parametrisations">Curves You Can Drive Along</LessonLink>: start from (d − 1)(d − 2)/2 and subtract the cost of each singular point. And it can be found from calculus, as the number of independent expressions h(x, y) dx that stay finite everywhere on the surface.
          </p>
          <p>
            That such different counts agree is a large part of what makes algebraic geometry work. The limit on real curves, at most g + 1 pieces in the projective plane, was proved by Axel Harnack in 1876. Its story continues in <ModuleLink href="/beautiful-varieties/real-curve-zoo">The Real Curve Zoo &amp; Hilbert’s 16th</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Over the complex numbers a curve is a surface, spread out in sheets over the x-plane.</li>
          <li>Going round a branch point shuffles the sheets. The shuffles say how to glue them together.</li>
          <li>The number of holes follows from the shuffles alone, and it never exceeds (d − 1)(d − 2)/2 for a curve of degree d in one piece.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/beautiful-varieties/curves-are-doughnuts">Elliptic Curves Are Doughnuts</ModuleLink>, for genus one in detail, and <LessonLink slug="counting-over-finite-fields">Counting over Finite Fields</LessonLink>, where the same number of holes turns up in a place with no surfaces at all.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

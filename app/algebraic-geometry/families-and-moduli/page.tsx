import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { PencilOfCubics } from '@/components/AlgebraicGeometry/Moduli/PencilOfCubics';
import { FourPoints } from '@/components/AlgebraicGeometry/Moduli/FourPoints';
import { RoundTheMissingPoint } from '@/components/AlgebraicGeometry/Moduli/RoundTheMissingPoint';

export default function FamiliesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="families-and-moduli">
      <PageHeader title="Families and Moduli" theme="violet">
        <p>
          Change a coefficient a little and a curve changes a little. So curves are not isolated objects: they come in families, and the family is itself a space you can walk about in. Often it is the most interesting space in the story.
        </p>
      </PageHeader>

      <DemoSection title="A Family with Twelve Accidents" try="Press “Travel” and watch the shape change only at the rose bars." demo={<PencilOfCubics />} minHeight={1050}>
        <Prose>
          Mix two cubics in every proportion and you get a <strong>pencil</strong>. All its members pass through the points where the first two meet. Almost all of them are smooth, and over the complex numbers all the smooth ones are doughnuts. The exceptions are few, and everything that happens in the family happens at them.
        </Prose>
        <TheoremProof kind="Theorem" name="Twelve singular members" statement="In a pencil of plane cubics over the complex numbers, either every member is singular, or exactly twelve are, counted with multiplicity." accent="violet">
          <p>Whether a cubic is singular is decided by one polynomial in its ten coefficients, the discriminant. It has degree 12. Siegfried Aronhold found around 1850 how to build it from two simpler ones, S of degree 4 and T of degree 6.</p>
          <Formula>discriminant of F + tG = a polynomial of degree 12 in t</Formula>
          <p>So it has twelve roots, where a drop in degree counts as roots at t = ∞. There is a check by counting holes. Blow up the nine common points of the plane and you get a surface with Euler number 3 + 9 = 12. It is swept out by doughnuts, whose Euler number is 0, so the singular members must supply all twelve. A cubic with one crossing supplies one.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="All the Ways to Place Four Points" try="Drag the points. Then try the square, and the triangle with its centre." demo={<FourPoints />} minHeight={820}>
        <Prose>
          The simplest family of all. When are two sets of four points on the complex line the same, up to the maps z → (az + b)/(cz + d)? Exactly when they have the same j. So the space of all fours is itself a line, with coordinate j. A space whose points are the objects of some kind is called a <strong>moduli space</strong>, a name that goes back to Riemann.
        </Prose>
        <Prose>
          It is also the space of all doughnut curves. Two sheets over the line, joined at four points, make a torus, and y<sup>2</sup> = x(x − 1)(x − λ) is joined at 0, 1, λ and infinity. This is the j of <LessonLink slug="elliptic-curves">Adding Points on a Cubic</LessonLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Round the Missing Point" try="Go round 0 twice, then round 1, and read the four numbers." demo={<RoundTheMissingPoint />} minHeight={900}>
        <Prose>
          A torus is a parallelogram with opposite sides glued, and τ describes the parallelogram. Follow τ while the curve travels round a singular one, and it does not come back. This is monodromy again, one level up: in <LessonLink slug="genus-and-riemann-surfaces">Genus and Riemann Surfaces</LessonLink> points were shuffled, and here whole loops are.
        </Prose>
        <DeepDive title="What a moduli space is good for" accentColor="violet">
          <p>
            Riemann counted that curves with g holes depend on 3g − 3 complex numbers when g is at least 2. In 1969 Pierre Deligne and David Mumford showed how to complete the space of such curves by adding curves with simple crossings, so that no path runs off an edge. Many counts in geometry and physics are now made on that completed space.
          </p>
          <p>
            The matrices in this demo have whole-number entries and determinant 1. The ones that can occur are those that leave every loop unchanged up to twice another loop, and a sign. That is why the off-diagonal entries are always even. See <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> for what functions on such spaces can do.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>In a family of curves the shape can change only at singular members, and in a pencil of plane cubics there are twelve of those over the complex numbers.</li>
          <li>Four points on the complex line have one number, j, that does not depend on their names or on the coordinates.</li>
          <li>A trip round a singular member can bring back the same curve with its loops rearranged.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="27-lines">The 27 Lines on a Cubic Surface</LessonLink>, where a family of surfaces changes its real lines at singular members, and <ModuleLink href="/hodge-conjecture">Hodge Conjecture</ModuleLink>, where periods like τ take centre stage.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { GrowDemo } from '@/components/ConvexityAndPolytopes/Dots/GrowDemo';
import { PickDemo } from '@/components/ConvexityAndPolytopes/Dots/PickDemo';
import { SolidDotsDemo } from '@/components/ConvexityAndPolytopes/Dots/SolidDotsDemo';

export const metadata: Metadata = {
  title: 'Counting the Dots | Convexity and Polytopes | MathAtlas',
  description:
    'Pick’s theorem on a board you can bend, Ehrhart’s polynomial found by counting, what happens at sizes below zero, and why space is harder.',
};

export default function CountingLatticePointsPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="counting-lattice-points">
      <PageHeader title="Counting the Dots" theme="rose">
        <p>A field has corners on the points of a grid. You may count points, but you may not measure. Can you say how large the field is? In the plane counting is enough. In space it fails at first, and the way it is rescued is one of the prettiest facts about polytopes.</p>
      </PageHeader>

      <DemoSection title="Area by Counting" try="Bend the fish as you like and check the sum in the box. Then cut it into empty triangles." demo={<PickDemo />} minHeight={900}>
        <Prose>
          Count the dots inside. Add half the dots on the border. Take away one. In 1899 Georg Pick noticed that this is always the area, however crooked the shape.
        </Prose>
        <TheoremProof kind="Theorem" name="Pick" accent="rose" statement="Let P be a polygon with corners on grid points and a border that does not cross itself. With I grid points inside and B on the border, its area is I + B/2 − 1.">
          <p>Write W for <em>I</em> + <em>B</em>/2 − 1. Cut a polygon in two along a line of grid steps from corner to corner. A dot in the middle of the cut counted 1, and now counts ½ in each part. The two ends of the cut counted ½ each and now count ½ twice, which is 1 too many. But the parts take away 1 twice instead of once. So W of the whole is the sum of the W of the parts, just as for areas.</p>
          <p>For a rectangle with level sides <em>a</em> and <em>b</em>, <em>I</em> = (<em>a</em> − 1)(<em>b</em> − 1) and <em>B</em> = 2<em>a</em> + 2<em>b</em>, and W comes out as <em>ab</em>. A diagonal cuts it into two equal triangles, so W is right for them too. Any other triangle is what is left of a rectangle when such triangles, and perhaps a smaller rectangle, are cut away. So W is right for all triangles.</p>
          <p>Every polygon can be cut into triangles by lines between its corners. Add up.</p>
        </TheoremProof>
        <Prose>
          A triangle with no dots but its corners has <em>I</em> = 0 and <em>B</em> = 3, so its area is ½. All empty triangles are equally large, even those as thin as a needle. More on areas is in <ModuleLink href="/geometry/area">Area</ModuleLink> in Geometry and Trigonometry.
        </Prose>
      </DemoSection>

      <DemoSection title="Grow It and Count Again" try="Count all dots at a few sizes. Then count only those inside, and watch the dot jump to the other side of zero." demo={<GrowDemo />} minHeight={1350}>
        <Prose>
          Now blow the shape up two, three, four times, and count each time. The counts follow a polynomial. In the plane Pick’s theorem says which one. At size <em>t</em> the area is <em>t</em><sup>2</sup> times as large, and the border has <em>t</em> times as many dots. So all dots together, <em>I</em> + <em>B</em>, are area + <em>B</em>/2 + 1:
        </Prose>
        <Formula>
          L(<em>t</em>) = area · <em>t</em><sup>2</sup> + (<em>B</em>/2) · <em>t</em> + 1, and the dots inside are area · <em>t</em><sup>2</sup> − (<em>B</em>/2) · <em>t</em> + 1 = L(−<em>t</em>)
        </Formula>
        <Prose>
          Eugène Ehrhart, who taught in French secondary schools for most of his life, found in 1962 that this goes on in every dimension. Ian Macdonald proved the rule for sizes below zero in 1971: put −<em>t</em> into the polynomial, and you get the number of dots strictly inside at size <em>t</em>, with a minus sign in odd dimensions.
        </Prose>
        <DeepDive title="Why a polynomial, in any dimension" accentColor="rose">
          <p>Cut the polytope into simplices with corners on grid points. Pieces overlap in smaller simplices, which are counted in the same way and taken off again. So it is enough to look at one simplex with corners <em>v</em><sub>0</sub>, …, <em>v</em><sub><em>d</em></sub>.</p>
          <p>Write each dot of the simplex at size <em>t</em> as <em>c</em><sub>0</sub><em>v</em><sub>0</sub> + … + <em>c</em><sub><em>d</em></sub><em>v</em><sub><em>d</em></sub>, with numbers that are not negative and add up to <em>t</em>. Split each number into its whole part and the rest. The rests form one of finitely many patterns, and in each pattern they add up to a whole number <em>j</em> between 0 and <em>d</em>. The whole parts are any <em>d</em> + 1 whole numbers that add up to <em>t</em> − <em>j</em>.</p>
          <p>The number of ways to choose these is (<em>t</em> − <em>j</em> + 1)(<em>t</em> − <em>j</em> + 2) … (<em>t</em> − <em>j</em> + <em>d</em>)/<em>d</em>!, a polynomial in <em>t</em> of degree <em>d</em>. It also gives the right answer 0 when <em>t</em> is smaller than <em>j</em>, since one factor is then zero. A sum of finitely many such polynomials is a polynomial.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Space Is Harder" try="Pull the fourth corner up. The dots do not change, but the volume does. Then raise the size." demo={<SolidDotsDemo />} minHeight={1050}>
        <Prose>
          Is there a Pick’s theorem for solids? In 1957 John Reeve gave a tetrahedron that says no. Its corners are (0, 0, 0), (1, 0, 0), (0, 1, 0) and (1, 1, <em>h</em>). It touches no other grid point, for any height <em>h</em>, and yet its volume is <em>h</em>/6. The dots at one size know nothing about it.
        </Prose>
        <TheoremProof kind="Proposition" accent="rose" statement="For every whole number h ≥ 1, the only grid points in Reeve’s tetrahedron are its four corners.">
          <p>Seen from above, the tetrahedron is the square with corners (0, 0), (1, 0), (0, 1) and (1, 1). The only grid points in that square are its corners. So a grid point of the tetrahedron lies straight above or below one of its four corners.</p>
          <p>But no two corners of the tetrahedron lie above one another, and each corner of the square is an extreme point of the shadow. Above such a point there is just one point of the solid, the corner itself.</p>
        </TheoremProof>
        <Prose>
          The cure is to count at several sizes. The polynomial has degree three, its first coefficient is the volume, and four counts give it away. The middle ones hold a surprise. For Reeve’s solid the coefficient of <em>t</em> is (12 − <em>h</em>)/6. From height 13 on it is below zero, and nobody has a simple way to say what it counts.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>In the plane, area is dots inside plus half the dots on the border, minus one.</li>
          <li>When a shape with corners on the grid grows, its dots are counted by a polynomial.</li>
          <li>At −<em>t</em> the same polynomial counts the dots strictly inside.</li>
          <li>In space one count is not enough: Reeve’s tetrahedra have four dots and any volume you like.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink>, where Minkowski finds grid points in shapes that are large enough.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

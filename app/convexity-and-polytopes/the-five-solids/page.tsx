import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { InsideDemo } from '@/components/ConvexityAndPolytopes/FiveSolids/InsideDemo';
import { WhyFiveDemo } from '@/components/ConvexityAndPolytopes/FiveSolids/WhyFiveDemo';

export const metadata: Metadata = {
  title: 'Why Only Five | Convexity and Polytopes | MathAtlas',
  description:
    'Fold regular polygons round a corner and see why there are only five regular solids, then find cubes, tetrahedra and octahedra inside one another.',
};

export default function TheFiveSolidsPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="the-five-solids">
      <PageHeader title="Why Only Five" theme="rose">
        <p>There are regular polygons with any number of sides. In space you would expect the same riches, and there are five regular solids. Not five known ones: five. You can find out why with some paper and a pair of scissors, or here.</p>
      </PageHeader>

      <DemoSection title="Round a Corner" try="Close the gap, then let it go on until the solid is finished. Then try six triangles, and three hexagons." demo={<WhyFiveDemo />} minHeight={1000}>
        <Prose>
          A solid is <em>regular</em> if all its faces are the same regular polygon and the same number of them meet at each corner. Then everything is decided at a single corner. Lay the polygons flat round a point. If they leave a gap, close it, and the paper rises out of the table. If they leave none, it stays a floor.
        </Prose>
        <TheoremProof kind="Theorem" name="Euclid, Elements XIII" accent="rose" statement="There are exactly five convex regular solids.">
          <p>Let <em>q</em> polygons with <em>p</em> sides meet at each corner. There must be at least three of each, <em>p</em> ≥ 3 and <em>q</em> ≥ 3. The angles at a corner of a convex solid add up to less than 360°, so <em>q</em> (180° − 360°/<em>p</em>) &lt; 360°. Rearranged, this says (<em>p</em> − 2)(<em>q</em> − 2) &lt; 4.</p>
          <p>Two whole numbers of at least 1 with a product below 4 are 1 · 1, 1 · 2, 2 · 1, 1 · 3 or 3 · 1. So (<em>p</em>, <em>q</em>) is (3, 3), (3, 4), (4, 3), (3, 5) or (5, 3). Each belongs to at most one solid, since each new face can be put on in only one way.</p>
          <p>All five exist: this module writes down their corners and wraps them. They are the tetrahedron, the octahedron, the cube, the icosahedron and the dodecahedron.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Solids Inside Solids" try="Put in all five cubes. Then look at the two tetrahedra in a cube." demo={<InsideDemo />} minHeight={900}>
        <Prose>
          The five are not strangers. Choose the right corners of one and you find another. The cube sits in the dodecahedron in five ways, and turning the dodecahedron shuffles the five cubes. Every even way of shuffling five things turns up exactly once. So the turns of a dodecahedron and the even shuffles of five things are the same group, with 60 members, and that group is the reason why there is no formula for equations of the fifth degree. <ModuleLink href="/group-theory/symmetry-and-shape">Symmetry and Shape</ModuleLink> tells more.
        </Prose>
        <Prose>
          Kepler once built a model of the planets’ orbits from the five solids inside one another. It was beautiful, close enough to give hope, and wrong. Tycho Brahe’s measurements would not fit it, and in the end they led Kepler to ellipses.
        </Prose>
        <Prose>
          In four dimensions the same question has six answers, and in five or more it has three. See <Link href="/convexity-and-polytopes/the-six-regular-shapes" className={LINK}>The Six Regular Shapes</Link>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Round the corner of a convex solid the angles add up to less than a full turn, and that leaves five regular solids.</li>
          <li>Six triangles, four squares or three hexagons leave no gap: they make floors.</li>
          <li>The five solids fit inside one another, often in several ways at once.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/cutting-corners" className={LINK}>The Polyhedron Workshop</Link> for what you can carve from the five, and <ModuleLink href="/frontier-geometry/the-noperthedron">The Noperthedron</ModuleLink> in Frontier Geometry for a question about solids that was settled only lately.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

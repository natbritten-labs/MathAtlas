import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CarveDemo } from '@/components/ConvexityAndPolytopes/Duality/CarveDemo';
import { PolarDanceDemo } from '@/components/ConvexityAndPolytopes/Duality/PolarDanceDemo';
import { SliceShadowDemo } from '@/components/ConvexityAndPolytopes/Duality/SliceShadowDemo';

export const metadata: Metadata = {
  title: 'Two Ways to Be a Shape | Convexity and Polytopes | MathAtlas',
  description:
    'Polar duality you can drag: corners answer to walls, a solid is carved while its partner grows, and a slice of one is a shadow of the other.',
};

export default function TwoWaysToBeAShapePage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="two-ways-to-be-a-shape">
      <PageHeader title="Two Ways to Be a Shape" theme="rose">
        <p>You can describe a gem by listing its corners, or by listing the flat cuts that made it. Both lists say everything, and they look nothing alike. There is a way to turn one kind of list into the other, and it gives every shape a partner.</p>
      </PageHeader>

      <DemoSection title="Partners" try="Pull a corner outwards and watch the wall of the same colour. Then drag the partner instead." demo={<PolarDanceDemo />} minHeight={1050}>
        <Prose>
          Put the middle of the picture inside the shape. A corner at distance <em>r</em> from the middle becomes a wall at distance 1/<em>r</em>, square to the same direction. Do this for every corner, and the walls fence in a new shape, the <em>polar</em> partner. What was sharp and far out becomes flat and close.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="If K is convex, closed and bounded with the origin inside it, then the partner of the partner of K is K. Here the partner K° is the set of all y with x · y ≤ 1 for every x in K.">
          <p>If <em>x</em> is in K, then <em>x</em> · <em>y</em> ≤ 1 for all <em>y</em> in K°. That is just what it takes for <em>x</em> to be in K°°. So K lies in K°°.</p>
          <p>Now let <em>z</em> be a point outside K. By the separation theorem some line parts <em>z</em> from K. The origin is on K’s side and not on the line, so the line can be written as <em>x</em> · <em>y</em> = 1 for some <em>y</em>, with <em>x</em> · <em>y</em> &lt; 1 on all of K and <em>z</em> · <em>y</em> &gt; 1. So <em>y</em> is in K°, and it shows that <em>z</em> is not in K°°.</p>
        </TheoremProof>
        <DeepDive title="How small can the two together be?" accentColor="rose">
          <p>Multiply the volume of a symmetric body by the volume of its partner. The largest value belongs to the ball and all ellipsoids (Wilhelm Blaschke, Luis Santaló). The smallest was the subject of a conjecture by Kurt Mahler from 1939: 4<sup><em>n</em></sup>/<em>n</em>! in <em>n</em> dimensions, which a cube reaches. In the plane that is 8, and Mahler proved it himself. For symmetric bodies in space Hiroshi Iriyeh and Masataka Shibata proved it in 2020, in a refereed paper.</p>
          <p>For all dimensions, and for bodies without symmetry as well, OpenAI released preprints with a Lean proof, dated 22 September 2026. They state the smallest value in every dimension: 4<sup><em>n</em></sup>/<em>n</em>! for symmetric bodies, and (<em>n</em> + 1)<sup><em>n</em>+1</sup>/(<em>n</em>!)<sup>2</sup> for the others, with the middle put in the best place. MathVet, an independent review project run by Tejpal Virk, ran the proof again in October and judged that the formal statement matches the claim. It reads statements with the help of AI, so this is not the same as a referee. The status on 26 December 2026 is: <strong>Lean proof, re-checked independently, not yet refereed</strong>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Carve One, Pull the Other" try="Push the yellow wall in. Then tap a corner to cut it off, and see what the partner does." demo={<CarveDemo />} minHeight={1100}>
        <Prose>
          In space, corners become faces, faces become corners, and edges stay edges, though each turns by a right angle. The cube and the octahedron are partners, and so are the dodecahedron and the icosahedron. The tetrahedron is its own partner. Cutting off a corner of the first solid puts a low pyramid on a face of the second.
        </Prose>
        <Prose>
          That is why the workshop’s two tools, cutting and raising, are one tool in two costumes. It also explains why computers like this so much. A program that finds the hull of points also finds the corners of a shape given by walls: go to the partner, take the hull, and come back.
        </Prose>
      </DemoSection>

      <DemoSection title="A Slice Is a Shadow" try="Tilt the plane and watch the dashed line keep to the shadow." demo={<SliceShadowDemo />} minHeight={1250}>
        <Prose>
          To slice a solid you throw most of it away. To take its shadow you squash all of it flat. Two very different acts, and yet a slice of a solid through its middle is always the partner of a shadow of its partner.
        </Prose>
        <Formula>
          (K ∩ H)° = the shadow of K° on H, for a plane H through the origin
        </Formula>
        <Prose>
          One line shows why. For <em>x</em> in the plane H, the number <em>x</em> · <em>y</em> does not change when you replace <em>y</em> by its shadow on H. So the points of H that satisfy all demands made by K° are those that satisfy the demands made by its shadow. They form K ∩ H, and taking partners in the plane gives the formula.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Every convex shape can be given by its corners or by its walls, and polarity swaps the two.</li>
          <li>A far corner answers to a near wall: distance <em>r</em> becomes 1/<em>r</em>.</li>
          <li>Slices of a shape are partners of the shadows of its partner.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/cutting-corners" className={LINK}>The Polyhedron Workshop</Link> for partners among the famous solids, and <ModuleLink href="/optimization/linear-programming">linear programming</ModuleLink> in Optimization, where every problem has a partner too.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { AddShapesDemo } from '@/components/ConvexityAndPolytopes/Adding/AddShapesDemo';
import { RobotDemo } from '@/components/ConvexityAndPolytopes/Adding/RobotDemo';
import { SticksUpDemo } from '@/components/ConvexityAndPolytopes/Adding/SticksUpDemo';
import { SymmetriseDemo } from '@/components/ConvexityAndPolytopes/Adding/SymmetriseDemo';

export const metadata: Metadata = {
  title: 'Adding Shapes | Convexity and Polytopes | MathAtlas',
  description:
    'Minkowski sums by dragging, the Brunn–Minkowski inequality live, Steiner symmetrisation, a robot steered as a point, and solids made of sticks.',
};

export default function AddingShapesPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="adding-shapes">
      <PageHeader title="Adding Shapes" theme="rose">
        <p>Dip a brush in paint and trace a shape with it. The painted patch is the shape plus the brush. This way of adding two shapes looks innocent. It proves that the circle is the best fence, it steers robots, and it builds solids out of nothing but sticks.</p>
      </PageHeader>

      <DemoSection title="A Shape Plus a Shape" try="Pull the corners about and try to push the dot below the dashed line. Then choose the two thin planks." demo={<AddShapesDemo />} minHeight={1500}>
        <Prose>
          To add two shapes, add every point of the first to every point of the second, as arrows from the origin. The result is the first shape with the second stamped on each of its points. For shapes without dents there is a quick recipe: collect the sides of both, sort them by direction, and lay them end to end. That is why the sum has the sides of both.
        </Prose>
        <Prose>
          How large is the sum? It depends on the shapes, but there is a floor. Areas do not add, yet their square roots add at least.
        </Prose>
        <TheoremProof kind="Theorem" name="Brunn and Minkowski, in the plane" accent="rose" statement="For any two closed, bounded shapes A and B that are not empty, √area(A + B) ≥ √area(A) + √area(B).">
          <p><em>Rectangles first.</em> Let A be <em>a</em> by <em>b</em> and B be <em>c</em> by <em>d</em>, with level sides. Their sum is (<em>a</em> + <em>c</em>) by (<em>b</em> + <em>d</em>), with area <em>ab</em> + <em>cd</em> + <em>ad</em> + <em>bc</em>. The square of √(<em>ab</em>) + √(<em>cd</em>) is <em>ab</em> + <em>cd</em> + 2√(<em>abcd</em>), and <em>ad</em> + <em>bc</em> ≥ 2√(<em>ad</em> · <em>bc</em>), since a square is never negative.</p>
          <p><em>Then heaps of rectangles.</em> Let A and B each be made of finitely many level rectangles that do not overlap, and use induction on how many there are in all. If A has at least two, some level or upright line has a whole rectangle of A on each side. Slide B until the same line cuts off the same share <em>s</em> of its area; sliding does not change any area. The sum contains the sum of the two parts on one side and the sum of the two parts on the other side, and these do not overlap. Each pair has fewer rectangles, so the areas add up to at least <em>s</em>(√area(A) + √area(B))<sup>2</sup> + (1 − <em>s</em>)(√area(A) + √area(B))<sup>2</sup>. That is the claim.</p>
          <p><em>Then everything.</em> Any closed, bounded shape is squeezed from outside by heaps of finer and finer rectangles, and the areas, that of the sum included, go to the right limits.</p>
        </TheoremProof>
        <Prose>
          In <em>n</em> dimensions the same is true with <em>n</em>th roots of volumes, and the proof is the same. Hermann Brunn found the inequality in 1887, and Hermann Minkowski made it into a tool.
        </Prose>
      </DemoSection>

      <DemoSection title="Everything Becomes a Disc" try="Slide the strips, turn the line, slide again. Or press play and watch the curve." demo={<SymmetriseDemo />} minHeight={1150}>
        <Prose>
          Around 1838 Jakob Steiner had a lovely idea for improving a shape. Cut it into thin strips and slide each one until its middle is on a line. No strip changes its area. But the border gets shorter, because a slanted strip end is longer than one that is shared out evenly. Do this in many directions and all that survives is the disc.
        </Prose>
        <Formula>
          (way round)<sup>2</sup> ≥ 4π · area, with equality only for the disc
        </Formula>
        <DeepDive title="The best fence in three lines" accentColor="rose">
          <p>Steiner showed that no shape but the disc can be best, and took for granted that a best shape exists. The sum of shapes gives a proof without that gap. Let K be a convex polygon with way round L, and add a small disc of radius <em>t</em>. The sum is K, a strip of width <em>t</em> along each side, and at the corners pieces that make up one whole disc. So its area is area(K) + L<em>t</em> + π<em>t</em><sup>2</sup>.</p>
          <p>By Brunn and Minkowski this is at least (√area(K) + <em>t</em>√π)<sup>2</sup> = area(K) + 2<em>t</em>√(π · area(K)) + π<em>t</em><sup>2</sup>. Compare the two: L ≥ 2√(π · area(K)). Other convex shapes are limits of polygons, and filling in a dent makes the area larger and the way round shorter.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Steer a Robot" try="Turn the sofa until the way through the middle opens or shuts, and watch the orange pieces run together." demo={<RobotDemo />} minHeight={1150}>
        <Prose>
          A sofa has to cross a crowded room. Its corners bump into everything, and it is hard to keep an eye on all of them. So let the sofa shrink to a point, and let the furniture grow to make up for it. Each piece grows by the sofa itself, turned by half a turn: a sum of two shapes. The point may go exactly where the sofa could.
        </Prose>
        <Prose>
          Finding a way for a point is easy. The shortest one is a string pulled tight round the corners of the grown pieces, so it is enough to look at lines from corner to corner. Tomás Lozano-Pérez and Michael Wesley turned this into a method for robots in 1979. If the robot may turn as it goes, each angle has its own room, and the point moves in a space with one more dimension. How large a sofa can get round a bend is another matter, told in <ModuleLink href="/frontier-geometry/the-moving-sofa">The Moving Sofa</ModuleLink> in Frontier Geometry.
        </Prose>
      </DemoSection>

      <DemoSection title="Add Up Sticks" try="Add the sticks one by one. Then close the gaps between the boxes, and drag the tip of a stick." demo={<SticksUpDemo />} minHeight={1300}>
        <Prose>
          The simplest thing to add is a stick. A point plus a stick is a stick. Add another, and the first is swept into a flat four-sided piece. Add a third, and that is swept into a box. Every further stick pushes out the faces that look its way. The solids you get are called <em>zonotopes</em>.
        </Prose>
        <TheoremProof kind="Proposition" accent="rose" statement="Take n sticks in space, no two of them parallel and no three in one plane. Their sum has n(n − 1) faces, all four-sided, and its volume is the sum of the volumes of the boxes on every three of the sticks.">
          <p>Look at a face from outside. It holds the points of the sum that lie farthest in some direction <em>u</em>. A stick that leans towards <em>u</em> counts with its far end, one that leans away with its near end, and only sticks square to <em>u</em> count with their whole length. A flat face needs two of these, and never has three. Every two sticks have two directions square to both, one opposite the other. So there are 2 · <em>n</em>(<em>n</em> − 1)/2 faces.</p>
          <p>For the volume, add the last stick <em>v</em>. The sum grows by what the faces looking towards <em>v</em> sweep out. For every two of the earlier sticks exactly one of their two faces looks that way, and it sweeps out a box on those two sticks and <em>v</em>. So each stick brings the boxes it forms with every two before it, and in the end every three have had their turn.</p>
        </TheoremProof>
        <Prose>
          Not every solid is a sum of sticks. The faces of such a sum look the same after half a turn, and a triangle does not. So the octahedron cannot be made this way, but the cube can, and with the six edges of a tetrahedron as sticks you get the solid of <Link href="/convexity-and-polytopes/polytopes-from-puzzles" className={LINK}>Polytopes from Puzzles</Link>, whose corners are the ways to order four things.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The sum of two shapes is one of them stamped on every point of the other.</li>
          <li>Square roots of areas add at least, and from this it follows that the disc is the best fence.</li>
          <li>A robot among furniture is a point among furniture that has grown.</li>
          <li>A sum of sticks is a pile of boxes, one for every three sticks.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/volume-in-high-dimensions" className={LINK}>Volume in High Dimensions</Link> for what the same inequality does to a thousand-dimensional ball, and <ModuleLink href="/geometry/area">area</ModuleLink> in Geometry and Trigonometry.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

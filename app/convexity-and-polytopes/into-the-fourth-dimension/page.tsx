import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { PullOutDemo } from '@/components/ConvexityAndPolytopes/FourD/PullOutDemo';
import { UnfoldTesseractDemo } from '@/components/ConvexityAndPolytopes/FourD/UnfoldTesseractDemo';
import { VisitorDemo } from '@/components/ConvexityAndPolytopes/FourD/VisitorDemo';

export const metadata: Metadata = {
  title: 'Into the Fourth Dimension | Convexity and Polytopes | MathAtlas',
  description:
    'Pull a cube out into a fourth direction, compare a cube’s visit to a flat world with a tesseract’s visit to ours, and fold eight cubes into a tesseract.',
};

export default function IntoTheFourthDimensionPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="into-the-fourth-dimension">
      <PageHeader title="Into the Fourth Dimension" theme="rose">
        <p>Nobody can point in a fourth direction. But we can calculate there, and then look at what we have calculated in two honest ways: by its shadow, and by its slices. People have learned to find their way about like this, and it is easier than it sounds.</p>
      </PageHeader>

      <DemoSection title="Pull Out One More Direction" try="Go from 0 to 5, one step at a time. Then use the slider to stop half way into the fourth." demo={<PullOutDemo />} minHeight={1000}>
        <Prose>
          A point pulled along makes a stick. A stick pulled sideways makes a square, and a square pulled upwards makes a cube. Each time, everything is there twice, once at the start and once at the end, and every corner has drawn a line between. Nothing in that recipe says that you must stop at three.
        </Prose>
        <Prose>
          A point of four-dimensional space is just a list of four numbers, and distance comes from Pythagoras with four squares under the root. That is enough to work out every length and angle. What we cannot do is see all of it at once, so the picture is a shadow: the cube inside a cube is the far end of the shape, drawn smaller.
        </Prose>
        <Formula>
          An <em>n</em>-dimensional cube has 2<sup><em>n</em></sup> corners and <span className="whitespace-nowrap"><em>n</em> · 2<sup><em>n</em> − 1</sup></span> edges
        </Formula>
        <DeepDive title="Counting every kind of face" accentColor="rose">
          <p>Take the cube with corners at 0 and 1 in every direction. To name a face of dimension <em>k</em>, choose which <em>k</em> directions run free, and fix each of the others at 0 or at 1. That can be done in C(<em>n</em>, <em>k</em>) · 2<sup><em>n</em> − <em>k</em></sup> ways.</p>
          <p>For <em>n</em> = 4 this gives 16 corners, 32 edges, 24 squares and 8 cubes. Now add up all the faces of the <em>n</em>-cube, the cube itself included, and you get (2 + 1)<sup><em>n</em></sup> = 3<sup><em>n</em></sup> by the binomial theorem. Add them with alternating signs, and you get (2 − 1)<sup><em>n</em></sup> = 1. So in four dimensions 16 − 32 + 24 − 8 + 1 = 1, and the first four terms add up to 0. The lesson <Link href="/convexity-and-polytopes/eulers-formula" className={LINK}>Euler’s Formula from Solids</Link> has the same pattern in three.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Visitors" try="Let both visitors fall, corner first. Then try the flat side first." demo={<VisitorDemo />} minHeight={950}>
        <Prose>
          Edwin Abbott’s <em>Flatland</em> of 1884 tells of a square who lives in a plane and is visited by a sphere. He sees a dot, then a growing circle, then a shrinking one, then nothing. He never sees a sphere. In the first picture a cube calls on such a world. In the second, a tesseract calls on ours, turned in the same way, and we are the ones who see only slices.
        </Prose>
        <Prose>
          Around 1900 Alicia Boole Stott worked out by hand, and built in cardboard, the slices of all the regular shapes of four dimensions. She had no university training. She had learned to think in the fourth dimension as a teenager, by piling up the wooden cubes of her brother-in-law, Charles Howard Hinton.
        </Prose>
      </DemoSection>

      <DemoSection title="Unfold a Tesseract" try="Fold the cross up slowly and keep your eye on the violet cube." demo={<UnfoldTesseractDemo />} minHeight={1050}>
        <Prose>
          Cut some edges of a cardboard box and it lies flat as six squares. In the same way the skin of a tesseract can be cut along some of its squares, and then it lies in our space as eight cubes. Folding it up again needs a direction that we do not have, just as people in a flat world could cut out the six squares but never close the box.
        </Prose>
        <Prose>
          The same trick works for less regular shapes. On paper, <Link href="/convexity-and-polytopes/unfolding" className={LINK}>Cut It Open, Lay It Flat</Link> asks whether every solid without dents has a pattern that does not overlap.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A point in four dimensions is a list of four numbers, and that is enough to measure every length and angle there.</li>
          <li>A picture of a four-dimensional shape is either a shadow of all of it or a slice through it. It helps to know which.</li>
          <li>The tesseract has 16 corners, 32 edges, 24 squares and 8 cubes, and its skin unfolds into our space.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/the-six-regular-shapes" className={LINK}>The Six Regular Shapes</Link> for what else lives there, <ModuleLink href="/sphere-packing/higher-dimensions">Higher Dimensions</ModuleLink> in Sphere Packing for balls in many dimensions, and <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for curved spaces of three dimensions, some of them made from a dodecahedron.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

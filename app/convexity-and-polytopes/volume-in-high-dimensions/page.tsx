import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { PeelDemo } from '@/components/ConvexityAndPolytopes/HighDim/PeelDemo';
import { ShadowsDemo } from '@/components/ConvexityAndPolytopes/HighDim/ShadowsDemo';
import { SliceCubeDemo } from '@/components/ConvexityAndPolytopes/HighDim/SliceCubeDemo';

export const metadata: Metadata = {
  title: 'Volume in High Dimensions | Convexity and Polytopes | MathAtlas',
  description:
    'Where the volume of a ball or a cube hides in many dimensions, why nearly all shadows turn round, and which slice of a cube is the largest.',
};

export default function VolumeInHighDimensionsPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="volume-in-high-dimensions">
      <PageHeader title="Volume in High Dimensions" theme="rose">
        <p>A list of a thousand measurements is a point in a thousand-dimensional space. So these spaces are not far away: every doctor, bank and search engine works in one. But they are strange places. Your sense of middle and edge, of round and pointed, was trained in three dimensions, and it will mislead you.</p>
      </PageHeader>

      <DemoSection title="All Skin, No Flesh" try="Raise the dimension and watch the middle empty. Then try the other bodies: the picture is the same." demo={<PeelDemo />} minHeight={1200}>
        <Prose>
          Peel an orange with a skin one tenth of its radius thick. You lose about a quarter of it. Peel an orange with fifty dimensions in the same way, and you lose more than 99 parts in a hundred. There is no middle to speak of.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement={<>Let K be a convex body in <em>d</em> dimensions and 0 &lt; <em>s</em> &lt; 1. Shrink K to the size <em>s</em>, towards a point inside it. The copy lies in K and holds the share <em>s</em><sup><em>d</em></sup> of its volume. So for any skin, however thin, the share of the skin tends to 1 as <em>d</em> grows.</>}>
          <p>Fill K with tiny cubes. Shrinking makes every side of every cube <em>s</em> times as long, and a cube has <em>d</em> directions. So its volume becomes <em>s</em><sup><em>d</em></sup> times what it was. This holds for each cube and so for the whole. As <em>s</em> &lt; 1, the powers <em>s</em><sup><em>d</em></sup> tend to 0.</p>
        </TheoremProof>
        <Prose>
          The second picture shows something deeper. Choose a direction by lot, and ask how far along it the random points lie. In three dimensions the answer still depends on the body. In many dimensions it is the bell curve, for the cube, the ball and the spiky ones alike. In 2007 Bo’az Klartag proved that every convex body does this in most directions, once it has been stretched to its natural shape. Not in all: along one of its own edges the cube is spread evenly in any dimension.
        </Prose>
      </DemoSection>

      <DemoSection title="Nearly Every Shadow Is Round" try="Go from three dimensions to a thousand and throw again at each stop." demo={<ShadowsDemo />} minHeight={1100}>
        <Prose>
          A cube in a thousand dimensions has more corners than there are atoms in the universe. Turn it at random and hold it up to a lamp, and what falls on the wall is almost certainly close to a perfect disc.
        </Prose>
        <TheoremProof kind="Proposition" accent="rose" statement="Throw a cube in d dimensions onto the plane by giving each of its d edge directions a random arrow, all drawn from the same bell-shaped cloud. For large d, the shadow’s half-width is nearly the same in every direction, with a probability as close to 1 as you like.">
          <p>The shadow is a sum of <em>d</em> sticks, one for each arrow <em>g</em><sub>1</sub>, …, <em>g</em><sub><em>d</em></sub>. Its half-width in the direction <em>u</em> is |<em>g</em><sub>1</sub> · <em>u</em>| + … + |<em>g</em><sub><em>d</em></sub> · <em>u</em>|, up to a factor that does not matter.</p>
          <p>The cloud is round, so the numbers |<em>g</em><sub><em>i</em></sub> · <em>u</em>| have the same distribution for every <em>u</em>. By the law of large numbers their average comes as close as you like to one fixed value. Do this for finitely many directions, spaced closely. Between neighbouring directions the half-width can change only a little, so it is nearly the same everywhere.</p>
        </TheoremProof>
        <Prose>
          Much more is true. In 1961 Aryeh Dvoretzky proved that every convex body with enough dimensions has slices that are nearly round, in as many dimensions as you ask for. Roundness is not special up there. It is what is left when you do not choose.
        </Prose>
      </DemoSection>

      <DemoSection title="The Largest Slice" try="Look for the largest slice of the cube. Then move the last slider from nine to ten." demo={<SliceCubeDemo />} minHeight={1500}>
        <Prose>
          Take a cube with volume 1 and cut it through the middle. Straight across, the slice has area 1. Tilted, it gets larger. In 1986 Keith Ball proved that in any number of dimensions no slice is larger than √2, and that the slice through two opposite edges reaches it.
        </Prose>
        <Formula>
          1 ≤ volume of a middle slice of the cube ≤ √2, in every dimension
        </Formula>
        <Prose>
          Now compare with a ball of volume 1. In ten dimensions every one of its middle slices has volume 1.420, more than any slice of the cube. So here are two bodies, and the one with the smaller slices in every direction does not have the smaller volume. In 1956 Herbert Busemann and Clinton Petty had asked whether that can happen for bodies that look the same after half a turn. It cannot in up to four dimensions, and it can in five or more. That took until 1999 to settle.
        </Prose>
        <DeepDive title="The slicing problem" accentColor="rose">
          <p>The slices of the ball grow with the dimension, but not for ever. The volume of the unit ball obeys V<sub><em>d</em></sub> = V<sub><em>d</em>−2</sub> · 2π/<em>d</em>, and from this one finds that the middle slice of a ball of volume 1 tends to √<em>e</em> ≈ 1.649.</p>
          <p>In the 1980s Jean Bourgain asked about the other end. Does every convex body of volume 1, in any dimension, have some slice with volume above a fixed number that does not depend on the dimension? For forty years the best bounds crept closer. Bo’az Klartag and Joseph Lehec gave the proof that the answer is yes, with a decisive bound by Qingyang Guan. It appeared in Geometric and Functional Analysis in 2025.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>In many dimensions nearly all the volume of a body lies just under its surface.</li>
          <li>Random shadows of a high-dimensional cube are nearly round.</li>
          <li>No slice of a cube of volume 1 is larger than √2. From ten dimensions on, every middle slice of the ball is.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for what balls do in 8 and 24 dimensions, and <Link href="/convexity-and-polytopes/through-the-middle" className={LINK}>Through the Middle</Link> for the natural shape of a body.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

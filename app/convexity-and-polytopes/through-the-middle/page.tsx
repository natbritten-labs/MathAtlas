import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CentralPathDemo } from '@/components/ConvexityAndPolytopes/Middle/CentralPathDemo';
import { EllipseTrapDemo } from '@/components/ConvexityAndPolytopes/Middle/EllipseTrapDemo';
import { RoundestDemo } from '@/components/ConvexityAndPolytopes/Middle/RoundestDemo';

export const metadata: Metadata = {
  title: 'Through the Middle | Convexity and Polytopes | MathAtlas',
  description:
    'Interior paths, shrinking ellipses and John’s theorem: three ways to find the best corner of a polytope, or its true shape, without walking its edges.',
};

export default function ThroughTheMiddlePage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="through-the-middle">
      <PageHeader title="Through the Middle" theme="rose">
        <p>A walk along the edges can be led a long way round. So leave the edges. Go through the inside, where no wall can send you astray, or close in on the answer from outside, with a net that shrinks at every pull.</p>
      </PageHeader>

      <DemoSection title="Pushed by Every Wall" try="Pull harder and watch the arrows. They always cancel. Then drag a wall into the way." demo={<CentralPathDemo />} minHeight={1300}>
        <Prose>
          Let every wall push the point away, harder the nearer it is. With no other force the point rests somewhere in the middle. Now let the goal pull, first gently, then more and more. The resting place moves along a smooth curve, the <em>central path</em>, and the curve ends at the best corner.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Let a wall at distance d push with strength 1/d, and let the goal pull with strength t. In a polytope with m walls, the resting point is at most m/t below the highest point.">
          <p>Let <em>x</em> be the resting point and <em>y</em> any other point of the polytope. Move from <em>x</em> to <em>y</em> and add up the work of all forces, as they are at <em>x</em>. They cancel, so the total is zero.</p>
          <p>The pull does the work <em>t</em> · (height of <em>y</em> − height of <em>x</em>). Wall <em>i</em> is at distance <em>d</em><sub><em>i</em></sub> from <em>x</em> and at distance <em>e</em><sub><em>i</em></sub> ≥ 0 from <em>y</em>. Its push does the work (<em>e</em><sub><em>i</em></sub> − <em>d</em><sub><em>i</em></sub>)/<em>d</em><sub><em>i</em></sub> ≥ −1. So <em>t</em> · (height of <em>y</em> − height of <em>x</em>) ≤ <em>m</em>. Divide by <em>t</em>.</p>
        </TheoremProof>
        <Prose>
          A computer follows the path in rounds. It raises the pull, then finds the new resting point with a few steps of Newton’s method, starting from the old one. Narendra Karmarkar made such methods famous in 1984. On the bent cubes of <Link href="/convexity-and-polytopes/walking-the-edges" className={LINK}>Walking the Edges</Link> the number of steps hardly grows at all.
        </Prose>
      </DemoSection>

      <DemoSection title="A Net That Shrinks" try="Step through the search. Then make the target a thousand times smaller and see how few steps that adds." demo={<EllipseTrapDemo />} minHeight={1300}>
        <Prose>
          Here is a way to find a hidden region by asking questions. Keep an ellipse that surely holds it. Ask about the centre. If it is not in the region, some wall lies between them, and half of the ellipse can be thrown away. Put a new, smaller ellipse round the other half, and ask again.
        </Prose>
        <Formula>
          area of the new ellipse = 4/(3√3) · area of the old one ≈ 0.77 · area of the old one
        </Formula>
        <Prose>
          The factor is the same every time, whatever the ellipse and the cut. So the search must end soon: the ellipse cannot become smaller than the region it holds. In <em>n</em> dimensions the factor is below 1 − 1/(2<em>n</em> + 3), close to 1 but good enough. In 1979 Leonid Khachiyan used this to show that linear programs can always be solved in a number of steps that is a polynomial in the length of the input. It made the front page of the New York Times.
        </Prose>
        <DeepDive title="How many steps, exactly?" accentColor="rose">
          <p>Khachiyan’s count of steps grows with the number of digits in the input. In 1998 Stephen Smale put a sharper question on his list for the next century, as number nine: is there a method whose number of steps depends only on the number of unknowns and walls, not on the digits?</p>
          <p>On 24 November 2026 OpenAI published a preprint with such a method. A Lean proof comes with it and covers problems whose data are fractions. The CSLib library began to rebuild it and stopped on 21 December with only parts done, and we have found no other outside check of this part. The status on 26 December 2026 is: <strong>Claimed, with a Lean proof</strong>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Roundest Ellipse" try="Pull the corners and try to get the first number below one half." demo={<RoundestDemo />} minHeight={1150}>
        <Prose>
          How far from round can a convex shape be? Stretching does not count: a long thin shape may be a round one in disguise. So put the smallest ellipse round it, and stretch until that ellipse is a disc. What you see then is the shape’s true form, and Fritz John showed in 1948 that it is never very far from round.
        </Prose>
        <TheoremProof kind="Theorem" name="John" accent="rose" statement="Let E be the smallest ellipsoid round a convex body K in n dimensions, with its centre at the origin. Then E shrunk to 1/n of its size lies inside K.">
          <p>We write the proof for the plane; in <em>n</em> dimensions only the last line changes. Stretch until E is the unit disc. If the disc of radius ½ does not lie in K, some wall of K is at a distance <em>h</em> &lt; ½ from the centre. Turn the picture so that it says <em>x</em> ≤ <em>h</em>.</p>
          <p>Every point of K satisfies 1 − <em>x</em><sup>2</sup> − <em>y</em><sup>2</sup> ≥ 0, and also (<em>x</em> + 1)(<em>h</em> − <em>x</em>) ≥ 0, since −1 ≤ <em>x</em> ≤ <em>h</em>. Add <em>c</em> times the second to the first, with a number <em>c</em> &gt; 0. The points that satisfy the sum fill an ellipse that holds K. Completing the square gives its area:</p>
          <p>π(1 + <em>ch</em> + <em>c</em><sup>2</sup>(1 − <em>h</em>)<sup>2</sup>/(4 + 4<em>c</em>)) / √(1 + <em>c</em>).</p>
          <p>For small <em>c</em> this is about π(1 + <em>c</em>(<em>h</em> − ½)). As <em>h</em> &lt; ½, that is less than π, and so E was not the smallest. In <em>n</em> dimensions the bracket is raised to the power <em>n</em>/2, and ½ becomes 1/<em>n</em>.</p>
        </TheoremProof>
        <Prose>
          The same formula runs the net above. A cut through the centre has <em>h</em> = 0, and <em>c</em> = 2 then gives the area 4π/(3√3). For shapes that look the same after half a turn the bound improves, from 1/<em>n</em> to 1/√<em>n</em>. It is a first sign that in many dimensions convex bodies are rounder than they look, as <Link href="/convexity-and-polytopes/volume-in-high-dimensions" className={LINK}>Volume in High Dimensions</Link> shows.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Walls that push and a goal that pulls draw a smooth path to the best corner.</li>
          <li>Ellipses that shrink by a fixed factor find any region that is not too small.</li>
          <li>The smallest ellipse round a flat convex shape, shrunk to half, always fits inside it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/optimization">Optimization</ModuleLink> for Newton’s method and for valleys that are not made of flat walls.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

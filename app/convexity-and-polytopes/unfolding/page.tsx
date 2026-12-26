import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { HuntOverlapDemo } from '@/components/ConvexityAndPolytopes/Unfolding/HuntOverlapDemo';
import { PrintNetDemo } from '@/components/ConvexityAndPolytopes/Unfolding/PrintNetDemo';
import { ShortestWalkDemo } from '@/components/ConvexityAndPolytopes/Unfolding/ShortestWalkDemo';

export const metadata: Metadata = {
  title: 'Cut It Open, Lay It Flat | Convexity and Polytopes | MathAtlas',
  description:
    'Unfold any solid by animation and print its net, hunt for cuts that make the paper overlap, and find the shortest walk over a solid.',
};

export default function UnfoldingPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="unfolding">
      <PageHeader title="Cut It Open, Lay It Flat" theme="rose">
        <p>Take a cardboard box, cut along some of its edges, and lay it flat. Can you do that with every solid that has no dents, without the paper running into itself? Albrecht Dürer drew such patterns in 1525. The question behind them was asked in 1975, and an answer came at the end of 2026.</p>
      </PageHeader>

      <DemoSection title="Print a Net" try="Lay it flat, then tap a face to hang it somewhere else. Try the football by chance." demo={<PrintNetDemo />} minHeight={1100}>
        <Prose>
          To lie flat, the paper must be cut at every corner, because the angles there do not add up to a full turn. And it must stay in one piece, so the cuts may never close a ring. Cuts that reach every corner without a ring form a <em>tree</em>, and every such tree gives a way of laying the solid flat.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Whichever way you cut a solid with V corners along its edges so that it lies flat in one piece, you cut exactly V − 1 edges.">
          <p>Think of each face as a dot, joined to another dot where an edge is not cut. The paper is in one piece, so all dots hang together. It lies flat, so there is no ring of faces round a corner. Dots that hang together without a ring need one link fewer than there are dots, so F − 1 edges are left as folds.</p>
          <p>The others are cut, and that makes E − (F − 1) = E − F + 1. By Euler’s formula V − E + F = 2, this is V − 1.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Hunt for an Overlap" try="Make a hundred random cuts. Then change the shape to round, and add corners." demo={<HuntOverlapDemo />} minHeight={1000}>
        <Prose>
          With a cube you can cut as you like: none of its patterns overlaps. With a long, thin solid of a few dozen faces most random cuts fail. Yet for each solid you make here, a little searching nearly always turns up a cut that works. In 1975 Geoffrey Shephard asked whether there always is one.
        </Prose>
        <Prose>
          On 27 November 2026 Robert Barish registered a counterexample found with a computer. It begins with a solid of 276 corners and 548 triangles. That solid has a good net, but if it is squeezed hard enough in one direction, the squeezed copy has none.
        </Prose>
        <Prose>
          In December Erik Demaine, who has worked on the question for decades, took over Barish’s formal statement word for word and proved in Lean that much smaller solids have no net either. Takumi Shiota and Tonan Kamata found others, down to 60 corners, with a computer-assisted proof that does not use Lean. The status on 26 December 2026 is: <strong>Lean proof, re-checked independently, not yet refereed</strong>.
        </Prose>
        <DeepDive title="What had been known" accentColor="rose">
          <p>Mohammad Ghomi proved in 2014 that every solid without dents has a good net after it has been stretched enough in a suitable direction. So stretching can always help, and the new claim says that squeezing can hurt. The two fit together.</p>
          <p>If you may cut through faces as well as along edges, there is always a way. Cut from every corner along the shortest walk to one chosen point. Boris Aronov and Joseph O’Rourke proved in 1992 that the result, a kind of star, never overlaps itself.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Spider and the Fly" try="Compare the walks that were found. Then drag the fly to a place of your own." demo={<ShortestWalkDemo />} minHeight={1050}>
        <Prose>
          Unfolding also answers a question of its own: what is the shortest way over a solid? On flat paper it is a straight line. So lay the faces flat in the order in which you would cross them and draw the line. The trouble is only that there are many orders to try, and the best is not always the one you expect.
        </Prose>
        <Formula>
          √(32<sup>2</sup> + 24<sup>2</sup>) = 40 feet, against 1 + 30 + 11 = 42 feet along the floor
        </Formula>
        <Prose>
          On a round ball the shortest ways are arcs of great circles. On a solid with flat faces they are straight nearly everywhere, and the bending of the world is all packed into the corners. <Link href="/convexity-and-polytopes/eulers-formula" className={LINK}>Euler’s Formula from Solids</Link> measures how much of it each corner holds.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>To lay a solid flat in one piece you always cut one edge fewer than it has corners.</li>
          <li>Some cuts overlap. Whether every solid has a cut that does not was open for half a century. Counterexamples from late 2026 have been re-checked independently, but not yet refereed.</li>
          <li>The shortest walk over a solid is a straight line on the right strip of faces.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/into-the-fourth-dimension" className={LINK}>Into the Fourth Dimension</Link> for a net made of cubes, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for trees and how to count them.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RecordSurfaceGallery } from '@/components/BeautifulVarieties/RecordSurfaces/RecordSurfaceGallery';
import { NodeRecordChart } from '@/components/BeautifulVarieties/RecordSurfaces/NodeRecordChart';
import { NodeFormationMorph } from '@/components/BeautifulVarieties/RecordSurfaces/NodeFormationMorph';

export const metadata: Metadata = {
  title: 'The World-Record Surfaces | Beautiful Varieties | MathAtlas',
  description:
    'Togliatti, Labs, Endraß, Barth, Sarti — the algebraic surfaces holding the world records for the most singular points, and the open problem beyond them.',
};

export default function RecordSurfacesPage() {
  return (
    <BeautifulVarietiesPageLayout slug="record-surfaces">
      <PageHeader title="The World-Record Surfaces" theme="fuchsia">
        <p>
          How many sharp pinch points, called <strong>nodes</strong>, can a surface of degree d
          have? These spiky record holders are the best answers found so far, and from degree 7 up
          nobody knows the true limit.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Record Ladder"
          theme="fuchsia"
          description={
            <p>
              Climb from Cayley&rsquo;s 4-node cubic to Sarti&rsquo;s 600-node surface. Drag to
              rotate, and raise the quality for high degrees so the fine spikes show.
            </p>
          }
        />
        <RecordSurfaceGallery />
        <DeepDive title="What Exactly Is a Node?" accentColor="fuchsia">
          <p>
            A surface is <em>smooth</em> at a point if it has a well-defined tangent plane there —
            equivalently, if the gradient of the defining polynomial is not zero. Where the
            gradient vanishes, the surface is singular, and the mildest way that can happen is a{' '}
            <strong>node</strong>, also called an ordinary double point. Near a node the surface
            looks like the cone x&sup2; + y&sup2; = z&sup2;: two sheets touching at a single sharp
            point, like the tips of two ice-cream cones pressed together.
          </p>
          <p>
            Nodes are the <em>cheapest</em> singularities, which is precisely why the competition
            is about them. Nastier singularities &ldquo;use up&rdquo; more of the surface&rsquo;s
            budget, so if you want to cram in as many singular points as possible, plain nodes are
            what you want. The competition is a packing problem: how many pinch points can a
            polynomial of degree d support before it runs out of room?
          </p>
          <p>
            One honesty note about the pictures. Node counts are counted over the{' '}
            <strong>complex</strong> numbers, but only real points can be drawn. Sometimes these
            agree — Barth deliberately built his sextic so that all 65 nodes are real. Sometimes
            they do not: push the Kummer family&rsquo;s parameter below &mu;&sup2; = 1 in the demo
            below and twelve of its sixteen nodes go complex, leaving only four in the picture.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Record Table, and Where It Stops"
          theme="fuchsia"
          description={
            <p>
              Compare the best construction with the proven ceiling, degree by degree. Left of the
              dashed line they meet; to the right, the shaded band is what nobody knows yet.
            </p>
          }
        />
        <NodeRecordChart />
        <DeepDive title="Squeezing from Both Sides" accentColor="fuchsia">
          <p>
            Write &mu;(d) for that maximum. Kummer settled degree 4 in 1864 with the answer 16.
            Togliatti found 31 nodes on a quintic in 1940. Barth built a sextic with 65 in 1996 and
            a degree-10 surface with 345 the same year. Sarti reached 600 in degree 12. And then the
            trail goes cold: from degree 7 upward, <strong>nobody knows the answer</strong>. There
            is a proven ceiling and a best-known construction, and a gap in between that has
            resisted everyone for decades.
          </p>
          <p>
            Progress on &mu;(d) comes from two directions that have never quite met. From above,{' '}
            <strong>Miyaoka&rsquo;s bound</strong> (1984) says a degree-d surface has at most
            (4/9)&#183;d(d&minus;1)&sup2; nodes, proved by techniques from the theory of surfaces
            of general type. For degree 8 that gives 174.2, so at most 174. From below, people
            build actual surfaces — and the best degree-8 construction, by Endra&szlig; in 1997,
            achieves 168. The gap between 168 and 174 has stood ever since.
          </p>
          <p>
            The constructions are not random searches. Almost every record holder is built from{' '}
            <strong>symmetry</strong>: Barth&rsquo;s sextic and decic and Sarti&rsquo;s dodecic
            are invariants of the icosahedral group, which is why they look like spiky
            twenty-sided dice. Imposing a large symmetry group collapses the search space from
            millions of coefficients to a handful, and the nodes then arrive in whole orbits at a
            time. Labs found his 99-nodal septic in 2004 by an entirely different route: searching
            over finite fields, then lifting the answer back to characteristic zero.
          </p>
          <p>
            The exact values are known only for degree 6 and below: &mu;(3) = 4, &mu;(4) = 16,
            &mu;(5) = 31, &mu;(6) = 65. Everything past that is an open problem in a subject where
            you can see the objects with your own eyes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Watching Nodes Being Born"
          theme="fuchsia"
          description={
            <p>
              Push the parameter past &mu;&sup2; = 1 and watch a smooth quartic pinch: twelve
              nodes appear at once and drift apart.
            </p>
          }
        />
        <NodeFormationMorph />
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A node is the mildest singularity, a point where the surface pinches to a cone.</li>
          <li>The record is known only up to degree 6: 4, 16, 31, 65.</li>
          <li>In degree 8 the best surface has 168 nodes and the ceiling is 174.</li>
          <li>Most records come from symmetry, which makes nodes arrive in whole orbits.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}

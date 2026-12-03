import React from 'react';
import type { Metadata } from 'next';
import { BilliardsPageLayout } from '@/components/Billiards/BilliardsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TriangleLab } from '@/components/Billiards/Triangles/TriangleLab';
import { UnfoldingTriangle } from '@/components/Billiards/Triangles/UnfoldingTriangle';
import { TriangleAtlas } from '@/components/Billiards/Triangles/TriangleAtlas';

export const metadata: Metadata = {
  title: 'Periodic Paths in Triangles | Mathematical Billiards | MathAtlas',
  description:
    'Does every triangular billiard table have a closed path? Yes for acute triangles (Fagnano), right triangles, and obtuse triangles up to 100° (Schwartz, computer-assisted). Beyond that, nobody knows.',
};

export default function PeriodicTrianglesPage() {
  return (
    <BilliardsPageLayout slug="periodic-triangles">
      <PageHeader title="Periodic Paths in Triangles" theme="emerald">
        <p>
          Does every triangular table have a path that closes up and repeats? It sounds like a puzzle
          for a rainy afternoon. It has been open for more than two hundred years, and it is still open
          for triangles with an angle over 100°.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hunting for Closed Paths"
          theme="emerald"
          description={
            <p>
              Drag the corners. The demo fires balls at random, and whenever one repeats a pattern of
              sides it checks exactly whether that pattern closes. Each closed path comes with a band of
              parallel ones.
            </p>
          }
        />
        <TriangleLab />
        <DeepDive title="Fagnano’s Triangle" accentColor="emerald">
          <p>
            In 1775 Giovanni Fagnano asked for the triangle of smallest perimeter with one corner on
            each side of a given acute triangle. The answer is the <em>orthic triangle</em>, joining
            the feet of the three altitudes, and it is also a billiard path: at each foot, the two sides
            of the orthic triangle make equal angles with the wall. So every acute triangle has a closed
            billiard path with three bounces.
          </p>
          <p>
            When the triangle becomes right-angled, two feet of the altitudes slide into the right
            angle and Fagnano’s orbit collapses. Right triangles still have periodic paths — that was
            settled in the 1990s — but different ones. For obtuse triangles the feet of two altitudes
            fall outside the sides, and Fagnano’s construction gives nothing at all.
          </p>
          <p>
            Every periodic path in a polygon comes with a whole band of parallel neighbours that close
            after the same number of bounces (or twice as many, for odd paths like Fagnano’s). The faint
            lines in the demo are that band. It is why a random search can find them at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Unfolding"
          theme="emerald"
          description={
            <p>
              Reflect the triangle instead of the ball. The zig-zag path becomes one straight line
              through a chain of mirror images, and the sides it crosses spell out a word.
            </p>
          }
        />
        <UnfoldingTriangle />
        <DeepDive title="Words and Corridors" accentColor="emerald">
          <p>
            Unfolding turns geometry into combinatorics. A path is periodic when its word of sides,
            unfolded, produces a final triangle that is the first one slid along without any rotation,
            and when a straight line in that sliding direction can thread every shared side of the
            chain. The first condition is a statement about angles alone; the second asks for a
            nonempty corridor.
          </p>
          <p>
            Some words are <em>stable</em>: the angle condition holds for every triangle, not just the
            one in front of you, so the path survives small changes of shape and works for a whole
            open region of triangles. Fagnano’s word, 0-1-2 run twice, is stable for all acute
            triangles. Proving that every triangle in some range has a periodic path means covering
            that range with regions like these.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="An Atlas of Triangles"
          theme="emerald"
          description={
            <p>
              Every triangle appears once on this map, by its two smaller angles. The demo searches each
              one in turn and colours it by the shortest closed path it finds. Click any cell to look
              closer.
            </p>
          }
        />
        <TriangleAtlas />
        <DeepDive title="100 Degrees Worth" accentColor="emerald">
          <p>
            Richard Schwartz, with the McBilliards program he wrote with Pat Hooper, turned the atlas
            into a proof. He found a finite list of stable words whose regions together cover every
            triangle with largest angle up to 100°, and checked each region rigorously, partly by hand
            and partly by exact computer arithmetic. The result, published in 2009, is that every
            triangle with all angles at most 100° has a periodic billiard path.
          </p>
          <p>
            The method gets harder the further you go. Near the thin triangles at the left of the map
            the shortest paths get very long, and the regions of stable words shrink, so covering the rest
            of the map this way would need ever more pieces.
          </p>
          <p>
            For triangles whose angles are rational multiples of π the answer is yes: Howard Masur
            proved in 1986 that every rational polygon has periodic paths, in a dense set of
            directions. His proof goes through the surfaces of the next lesson. For general obtuse
            triangles past 100°, it is not known even whether a single periodic path always exists.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Every acute triangle has Fagnano’s three-bounce path, the triangle joining the feet of the altitudes.</li>
          <li>Unfolding turns a billiard path into a straight line through mirror images, encoded by a word of sides.</li>
          <li>Schwartz proved, with computer help, that every triangle with angles at most 100° has a periodic path.</li>
          <li>Whether every obtuse triangle has a periodic billiard path is still unknown.</li>
        </ul>
      </SummaryCard>
    </BilliardsPageLayout>
  );
}

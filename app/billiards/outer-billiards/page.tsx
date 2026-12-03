import React from 'react';
import type { Metadata } from 'next';
import { BilliardsPageLayout } from '@/components/Billiards/BilliardsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OuterOrbit } from '@/components/Billiards/Outer/OuterOrbit';
import { PentagonFractal } from '@/components/Billiards/Outer/PentagonFractal';
import { SchwartzKite } from '@/components/Billiards/Outer/SchwartzKite';

export const metadata: Metadata = {
  title: 'Outer Billiards | Mathematical Billiards | MathAtlas',
  description:
    'Billiards played outside the table: the Neumann–Moser question, bounded orbits for smooth and rational tables, the fractal around the regular pentagon, and Schwartz’s 2007 proof that an orbit around the Penrose kite escapes to infinity.',
};

export default function OuterBilliardsPage() {
  return (
    <BilliardsPageLayout slug="outer-billiards">
      <PageHeader title="Outer Billiards" theme="emerald">
        <p>
          Turn billiards inside out. Stand outside a convex table, sight along a line that just touches
          it, and jump to the point the same distance beyond the touching corner. Can repeated jumps
          carry you arbitrarily far away? That question was open for about fifty years.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Jumping Round the Table"
          theme="emerald"
          description={
            <p>
              Click outside the table to start an orbit. Each jump is a half-turn about one corner of
              the table, with the table on the right.
            </p>
          }
        />
        <OuterOrbit />
        <DeepDive title="Neumann’s Question" accentColor="emerald">
          <p>
            Bernhard Neumann described outer billiards in popular lectures in the 1950s and asked
            whether an orbit can be unbounded. Jürgen Moser publicised the question in the 1970s as a
            toy model for the stability of the solar system: does a planet stay in a bounded region for
            ever?
          </p>
          <p>
            For a smooth, strictly convex table the answer is no escape: Moser’s twist theorem, a
            relative of the KAM theorem from celestial mechanics, puts invariant curves around the table
            arbitrarily far out, and an orbit trapped between two of them is trapped for ever. For
            polygons there are no such curves, but for polygons with rational vertices every orbit is
            periodic, and for regular polygons every orbit is bounded. The hope that every orbit is
            bounded for every table lasted until 2007.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Pentagon’s Fractal"
          theme="emerald"
          description={
            <p>
              Colour every point outside a regular pentagon by how many jumps it takes to come home.
              Click to zoom in.
            </p>
          }
        />
        <PentagonFractal />
        <DeepDive title="Tiles and the Gaps Between Them" accentColor="emerald">
          <p>
            Each jump is a half-turn, so a sequence of jumps that returns to the same corners in the same
            order is a translation or the identity. Points that come home therefore come home together,
            in polygonal tiles where every point has the same period. For the square the tiles cover
            everything.
          </p>
          <p>
            For the regular pentagon they do not. Sergei Tabachnikov showed in the 1990s that between the
            tiles lies a fractal set of points whose orbits never come home yet stay bounded, and that
            the picture is self-similar: zoom in near a corner of the pattern and the same arrangement
            of pentagonal tiles reappears, scaled by a power of the golden ratio.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="An Orbit That Escapes"
          theme="emerald"
          description={
            <p>
              The orbit Richard Schwartz proved unbounded, around the Penrose kite, computed exactly for
              tens of millions of jumps.
            </p>
          }
        />
        <SchwartzKite />
        <DeepDive title="Schwartz and the Penrose Kite" accentColor="emerald">
          <p>
            The Penrose kite is the kite-shaped tile from the Penrose tiling. After an affine change of
            coordinates it has vertices (−1, 0), (0, −1), (A, 0) and (0, 1) with A = √5 − 2 = φ⁻³, where
            φ is the golden ratio. In 2007 Richard Schwartz proved that the orbit of the point (φ⁻², −1)
            is unbounded in both directions, answering Neumann’s question. The proof is
            computer-assisted, and it rests on a self-similarity: a picture of the orbit’s structure,
            scaled by φ³, closely shadows itself, so the orbit keeps being pushed further out.
          </p>
          <p>
            In a 2009 monograph Schwartz extended the result to every kite with an irrational A, and in
            2011 he showed that for the Penrose kite the unbounded orbits together form a set of
            Hausdorff dimension 1. Dmitry Dolgopyat and Bassam Fayad then found unbounded orbits
            around a half-disc, a table with corners and a curved side. The escape is slow: the orbit
            keeps coming back near the kite, and its record distance creeps up, as the chart shows.
          </p>
          <p>
            Every coordinate in the demo has the form (m + n√5)/2 with whole numbers m and n, and each
            jump only doubles and subtracts such numbers. Deciding which corner to jump about needs
            only the sign of numbers like m + n√5, which can be found exactly by comparing m² with 5n².
            So the orbit on screen is the real one, not an approximation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Outer billiards jumps by a half-turn about the corner of the table you are sighting along.</li>
          <li>Smooth curved tables, rational polygons and regular polygons have only bounded orbits.</li>
          <li>Around the regular pentagon, periodic tiles surround a self-similar fractal of non-periodic orbits.</li>
          <li>Schwartz proved in 2007 that an orbit around the Penrose kite escapes to infinity.</li>
        </ul>
      </SummaryCard>
    </BilliardsPageLayout>
  );
}

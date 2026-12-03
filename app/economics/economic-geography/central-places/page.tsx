import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GrowingMarkets } from '@/components/Economics/EconomicGeography/CentralPlaces/GrowingMarkets';
import { WhyHexagons } from '@/components/Economics/EconomicGeography/CentralPlaces/WhyHexagons';
import { ChristallerHierarchy } from '@/components/Economics/EconomicGeography/CentralPlaces/ChristallerHierarchy';

export const metadata: Metadata = {
  title: 'Christaller’s Hexagons | Economic Geography | Economics Atlas',
  description:
    'Central place theory: market areas that meet in straight borders and relax into a honeycomb, Lösch’s case for hexagons, and Christaller’s nested hierarchies for K = 3, 4 and 7.',
};

export default function CentralPlacesPage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="central-places">
      <PageHeader title="Christaller’s Hexagons" theme="teal">
        <p>
          Fly over farm country and the towns seem scattered at random, yet they are not. Small villages are close together,
          market towns further apart, cities further still, and each serves the countryside around it. In 1933 Walter Christaller
          proposed that on an even plain this pattern would be a set of nested hexagons. Here is where the hexagons come from.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Market Areas Meet"
          theme="teal"
          description={
            <p>
              Every customer shops at the nearest town. Grow the market areas from nothing and watch them meet along straight
              borders. Then let the towns jostle toward the middle of their customers, and count how many market areas end up with
              six sides. Shorten the range of the good or raise the threshold and see which towns survive.
            </p>
          }
        />
        <GrowingMarkets />
        <DeepDive title="Range, Threshold and Voronoi Cells" accentColor="teal">
          <p>
            Christaller described every good by two distances. Its <em>range</em> is the furthest a customer will travel to buy
            it: a few kilometres for bread, much further for a specialist doctor or a department store. Its <em>threshold</em> is
            the smallest market that keeps a seller in business. A good can only be offered where the customers within range
            meet the threshold.
          </p>
          <p>
            If customers go to the nearest supplier, each town’s market area is the set of points closer to it than to any other:
            what mathematicians call a Voronoi cell. Borders are straight lines halfway between neighbouring towns, which is why
            circles growing at the same speed meet in straight seams. Moving each town to the centre of its customers and
            repeating is Lloyd’s algorithm, devised by Stuart Lloyd at Bell Labs in 1957 for a quite different problem, encoding
            signals; repeated, it tends toward cells of similar size and, away from the edges, toward hexagons.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/emergent-economies/segregation" className="text-module hover:underline">
              Schelling’s Segregation Model
            </Link>{' '}
            for another map that organises itself from simple local rules.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Hexagons?"
          theme="teal"
          description={
            <p>
              Suppose every customer must be within a set distance of a town. Try laying the towns out so that the market areas
              are triangles, squares or hexagons, and compare how many towns each layout needs to cover the same land.
            </p>
          }
        />
        <WhyHexagons />
        <DeepDive title="Lösch and the Honeycomb" accentColor="teal">
          <p>
            Circular market areas, the natural shape when people travel up to a set distance, cannot tile the plane: they either
            leave unserved gaps or overlap. August Lösch argued in 1940 that competition would squeeze them into the polygon that
            tiles the plane and is as close to a circle as possible. Only three regular polygons tile the plane, triangles,
            squares and hexagons, and the hexagon is the roundest.
          </p>
          <p>
            For a given range r, a hexagonal market area covers (3√3/2)r² ≈ 2.60r², against 2r² for a square and 1.30r² for a
            triangle, so hexagons need the fewest towns: squares need 30% more and triangles twice as many. And for a given
            number of towns, hexagons give the shortest average trip. It is the same geometry that leads bees to build hexagonal
            cells; the honeycomb conjecture, that the regular hexagonal grid divides the plane into equal areas with the least
            total boundary, was proved by Thomas Hales in 1999.
          </p>
          <p>
            See also:{' '}
            <Link href="/symmetry/tessellations" className="text-module hover:underline">
              Tessellations
            </Link>{' '}
            in the Symmetry module, for why only three regular polygons tile the plane.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Hexagons Within Hexagons"
          theme="teal"
          description={
            <p>
              Villages offer everyday goods; some of them are also towns, offering goods people travel further for; some towns are
              also cities. Switch between Christaller’s three arrangements, K = 3, 4 and 7, and add levels to the hierarchy.
            </p>
          }
        />
        <ChristallerHierarchy />
        <DeepDive title="Christaller’s Central Places" accentColor="teal">
          <p>
            Walter Christaller’s <em>Central Places in Southern Germany</em> (1933) combined fieldwork with geometry. He arranged
            places in a hierarchy by the goods they offer: each higher-order place offers everything the lower orders do, plus
            goods with larger ranges and thresholds, and so needs a larger market area. On an even plain, each level forms a
            triangular lattice with hexagonal market areas, K times the area of the level below.
          </p>
          <p>
            The number K depends on how lower-order places sit relative to higher ones. With K = 3, the marketing principle,
            villages sit at the corners where three town areas meet, giving the most towns and the shortest trips. With K = 4, the
            transport principle, villages sit on the straight roads between towns. With K = 7, the administrative principle, each
            town’s area contains its six neighbouring villages whole, so no village is split between two jurisdictions. The counts
            of places in one top-level area, 1, 2, 6, 18 for K = 3, follow from the geometry.
          </p>
          <p>
            Lösch generalised the scheme, letting every good have its own K and rotating the nets around a metropolis so that the
            centres of different goods coincide as often as possible, producing alternating city-rich and city-poor sectors.
            Christaller’s later career was darker: during the Second World War he worked on Nazi settlement plans for occupied
            Poland, applying his hexagons to a programme of conquest. The theory itself has lasted as a way of thinking about
            retail, services and the urban hierarchy.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A good’s range is how far customers will travel for it; its threshold is the smallest market that sustains a seller.</li>
          <li>When customers go to the nearest town, market areas are Voronoi cells with straight borders.</li>
          <li>Hexagons are the roundest polygons that tile the plane, so they serve customers within a given range with the fewest towns.</li>
          <li>Christaller’s hierarchy nests hexagonal market areas, each level K times the area of the one below, with K = 3, 4 or 7.</li>
          <li>Higher-order places are fewer, further apart, and offer everything lower-order places do and more.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}

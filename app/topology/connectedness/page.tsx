import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PaintComponents } from '@/components/Topology/Connectedness/PaintComponents';
import { SineCurve } from '@/components/Topology/Connectedness/SineCurve';
import { IntermediateValues } from '@/components/Topology/Connectedness/IntermediateValues';

export const metadata: Metadata = {
  title: 'Connectedness | Topology | MathAtlas',
  description:
    'Count the pieces of a region you paint, with corners joining or not, follow a path that never reaches the topologist’s sine curve, and use the intermediate value theorem to bisect for a zero and to steady a wobbly table.',
};

const LINK = 'text-module hover:underline';

export default function ConnectednessPage() {
  return (
    <TopologyPageLayout slug="connectedness">
      <PageHeader title="Connectedness" theme="purple">
        <p>
          A space is <strong>connected</strong> when it cannot be split into two separate pieces: there is no way to write it as two disjoint nonempty open sets. It is{' '}
          <strong>path-connected</strong> when any two of its points can be joined by a continuous path. The second implies the first, and for most shapes you can draw the
          two agree. They come apart in one famous example, and the gap between them is where the definitions earn their keep. Connectedness is also what makes the
          intermediate value theorem true.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Counting the Pieces"
          theme="purple"
          description={
            <p>
              Paint a region of squares by dragging. The page finds its pieces by flood fill and colours each one. Whether two squares touching only at a corner count as
              joined is a choice, and the counts show what it changes.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PaintComponents />
        </ClientOnly>
        <DeepDive title="Components, and the digital Jordan curve theorem" accentColor="purple">
          <p>
            Every space splits into <strong>components</strong>, its maximal connected pieces, and the number of them is a topological invariant: a homeomorphism carries
            components to components. Flood fill computes them for a grid region, and it also finds paths, so for these regions connected and path-connected agree. The
            corner question is a question about which space the squares stand for. Closed squares that share a corner point form a connected set; open squares share
            nothing, and with their shared edges added they join only along edges.
          </p>
          <p>
            Image processing met this in the 1960s and 1970s. With the same rule for a region and its background, a diagonal ring of squares either fails to enclose its
            inside (with corners) or fails to be a curve at all (without them), so neither rule alone gives a digital version of the Jordan curve theorem. Azriel Rosenfeld
            showed that pairing the rules, 8 for the region and 4 for the background or the other way round, restores it: a simple closed digital curve splits the
            background into exactly two pieces. See{' '}
            <Link href="/topology/the-jordan-curve-theorem" className={LINK}>
              The Jordan Curve Theorem
            </Link>{' '}
            for the continuous version.
          </p>
          <p>
            Connectedness also tells spaces apart. Removing one point splits the line into two pieces but leaves a circle or the plane in one piece, and removing two
            points splits a circle but not the plane; so no two of the line, the circle and the plane are homeomorphic.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Topologist’s Sine Curve"
          theme="purple"
          description={
            <p>
              Take the graph of sin(1/x) for 0 &lt; x ≤ 1 and add the vertical segment at x = 0 from −1 to 1. Zoom in towards the segment and pick a point on it to aim for.
              The curve keeps arriving; a path along it never does.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <SineCurve />
        </ClientOnly>
        <DeepDive title="Connected but not path-connected" accentColor="purple">
          <p>
            The graph alone is path-connected, being a continuous image of (0, 1]. Every point of the segment is a limit of points of the graph, since sin(1/x) takes every
            value between −1 and 1 on every interval (0, ε), so the segment lies in the closure of the graph. The closure of a connected set is connected, so the whole
            space is connected.
          </p>
          <p>
            Suppose a path γ ran from a point of the graph to a point of the segment. Let t₀ be the first time it reaches the segment. Just before t₀ the path is on the
            graph with its x-coordinate going to 0, so its height is sin(1/x) for x shrinking to 0, and it must pass through heights 1 and −1 infinitely often on every
            interval before t₀. Then γ is not continuous at t₀, a contradiction. That is the computation in the demo: over every last stretch, the height covers all of
            [−1, 1].
          </p>
          <p>
            The modern definition of connectedness was given by Nels Lennes in 1911, while working on the Jordan curve theorem, and independently by Frigyes Riesz and Felix
            Hausdorff, whose 1914 book made it standard. Georg Cantor’s earlier version, from the 1880s, needed a distance and applied only to closed bounded sets; Camille
            Jordan and Arthur Schoenflies moved towards the idea of a separation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Intermediate Value Theorem"
          theme="purple"
          description={
            <p>
              A continuous function on an interval that is negative at one end and positive at the other is zero somewhere in between. Use it to corner a zero by bisection,
              then to steady a four-legged table on a bumpy floor by turning it.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <IntermediateValues />
        </ClientOnly>
        <DeepDive title="Why connectedness is the theorem, and the honest wobbly table" accentColor="purple">
          <p>
            The continuous image of a connected space is connected, and the connected subsets of the line are exactly the intervals. So f([a, b]) is an interval, and an
            interval containing a negative and a positive number contains 0. Bernard Bolzano proved the theorem in 1817, in a pamphlet whose title promised a “purely
            analytic proof”, rather than one relying on pictures of curves. Bisection is that proof run as an algorithm: the nested intervals shrink to a point, and the
            completeness of the real numbers says there is a point to shrink to.
          </p>
          <p>
            The wobbly table is a popular application with fine print. For a square table with its feet at the corners, the four feet can touch the floor together exactly
            when h(A) + h(C) = h(B) + h(D), the condition for four points over a square to lie in one plane. A quarter turn swaps the two sides of that equation, so the
            difference changes sign and the intermediate value theorem gives an angle where it vanishes. What this needs: a continuous floor, a table turned about its
            centre, and feet that are points. It shows the feet can all touch, not that the table top is level, and a real floor may be too steep, or the legs too short,
            for the turn to be possible without the table hitting the ground. Bill Baritompa, Rainer Löwen, Burkard Polster and Marty Ross treat the question carefully in
            “Mathematical table turning revisited” (arXiv 2005; <em>The Mathematical Intelligencer</em>, 2007), including rectangular tables and conditions on the slope of
            the floor.
          </p>
          <p>
            The theorem has relatives in higher dimensions that need more than connectedness. Two of them, the Brouwer fixed point theorem and the Borsuk–Ulam theorem, are
            in{' '}
            <Link href="/topology/fixed-points" className={LINK}>
              Fixed Points
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A space is connected when it is not two disjoint nonempty open sets, and path-connected when any two points are joined by a path.</li>
          <li>The number of components is an invariant; on a grid it depends on whether corners join, and region and background need opposite rules.</li>
          <li>The topologist’s sine curve is connected but not path-connected: a path towards the segment oscillates forever.</li>
          <li>Continuous images of connected spaces are connected, which is the intermediate value theorem; it finds zeros and steadies four-legged tables.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/compactness" className={LINK}>
            Compactness
          </Link>{' '}
          for the other property that makes intervals special, <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for components of networks, and{' '}
          <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for completeness of the real numbers.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}

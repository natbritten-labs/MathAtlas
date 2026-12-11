import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { UnitBalls } from '@/components/Topology/MetricSpaces/UnitBalls';
import { TriangleTester } from '@/components/Topology/MetricSpaces/TriangleTester';
import { SameTopology } from '@/components/Topology/MetricSpaces/SameTopology';

export const metadata: Metadata = {
  title: 'Metric Spaces | Topology | MathAtlas',
  description:
    'Euclidean, taxicab, maximum, ℓᵖ, British Rail, SNCF, discrete and p-adic distances with their balls, the triangle inequality tested by search, and a live check of which metrics give the same open sets.',
};

const LINK = 'text-module hover:underline';

export default function MetricSpacesPage() {
  return (
    <TopologyPageLayout slug="metric-spaces">
      <PageHeader title="Metric Spaces" theme="purple">
        <p>
          A <strong>metric</strong> on a set is a way of measuring distance: a function d(x, y) that is never negative, is zero exactly when x = y, does not care about
          order, and obeys the <strong>triangle inequality</strong> d(x, z) ≤ d(x, y) + d(y, z). Every metric gives open balls, the points within distance r of a centre,
          and a set is open when it contains a small ball around each of its points. So every metric makes a topology. Different metrics can give very different balls
          and still the same open sets, and that is where topology parts company with geometry.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Gallery of Balls"
          theme="purple"
          description={
            <p>
              The same plane with different ways of measuring. Click to move the centre and change the radius. The railway metrics route journeys through a hub; the
              p-adic distance makes integers close when their difference is divisible by a high power of a prime.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <UnitBalls />
        </ClientOnly>
        <DeepDive title="Where metric spaces came from" accentColor="purple">
          <p>
            Maurice Fréchet introduced abstract spaces with a distance in his 1906 thesis, <em>Sur quelques points du calcul fonctionnel</em>, so that ideas like
            convergence and compactness could be used for spaces of functions as well as points. He called the distance an <em>écart</em>. Felix Hausdorff gave the
            structure its modern name, <em>metrischer Raum</em>, in his 1914 <em>Grundzüge der Mengenlehre</em>.
          </p>
          <p>
            The ℓᵖ distances come from the norms (|x|ᵖ + |y|ᵖ)<sup>1/p</sup>, which for p ≥ 1 satisfy the triangle inequality by Minkowski’s inequality; their versions for
            functions are the Lᵖ spaces of analysis (see <ModuleLink href="/measure-theory/lp-spaces">Lᵖ Spaces</ModuleLink>). The railway metrics are folklore examples
            with names that tease two national rail networks; they are genuine metrics, which you can check in the tester below. The p-adic numbers were introduced by
            Kurt Hensel in 1897, and Alexander Ostrowski showed in 1916 that, up to equivalence, the usual absolute value and the p-adic ones are the only absolute values
            on the rational numbers.
          </p>
          <p>
            The p-adic metric is <strong>ultrametric</strong>: d(x, z) ≤ max(d(x, y), d(y, z)), much stronger than the triangle inequality. Its consequences look absurd
            from the Euclidean side: every triangle is isosceles, every point of a ball is a centre of it, and two balls are either disjoint or one inside the other.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Testing the Triangle Inequality"
          theme="purple"
          description={
            <p>
              The triangle inequality says no detour is a shortcut. Move the middle point, or let the page search for the worst triangle it can find. Squared distance and
              ℓᵖ with p below 1 look like distances but fail.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TriangleTester />
        </ClientOnly>
        <DeepDive title="Why the inequality is the axiom that matters" accentColor="purple">
          <p>
            Without the triangle inequality, balls stop being open. In a metric space, if y is in the ball of radius r about x, then the ball of radius r − d(x, y) about y
            fits inside it, by the triangle inequality, and that is the whole reason balls can serve as the building blocks of a topology. Squared distance breaks it,
            yet happens to have the same balls as the Euclidean metric (radius r² instead of r), so it still defines the usual topology; the failure is in what “close to
            close is close” would mean, not in which sets are open.
          </p>
          <p>
            For ℓᵖ with 0 &lt; p &lt; 1, the points (0, 0), (1, 0) and (1, 1) give direct distance 2<sup>1/p</sup> against 2 by the two sides, a ratio of 2<sup>1/p − 1</sup>,
            and that is the worst possible. The ball is not convex, which is the geometric sign of the same failure: for a norm, the triangle inequality is equivalent to
            convexity of the unit ball.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Same Open Sets, Different Distances"
          theme="purple"
          description={
            <p>
              Two metrics give the same topology when, around every point, each kind of ball contains a ball of the other kind. Pick two metrics and a point: the page
              computes the largest ball of one inside a ball of the other, for your radius and for smaller and smaller ones.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <SameTopology />
        </ClientOnly>
        <DeepDive title="Equivalent metrics, and which topologies come from one" accentColor="purple">
          <p>
            The Euclidean, taxicab and maximum metrics satisfy max ≤ Euclidean ≤ taxicab ≤ 2 × max, so their balls nest with fixed constants and they give the same
            topology on the plane. In fact all norms on a finite-dimensional space are equivalent in this strong sense. That is why “open set in the plane” needs no
            mention of which distance was used.
          </p>
          <p>
            The British Rail metric is different: around any point other than the hub, a ball of radius smaller than the distance to the hub is the point alone. Every
            such point is open on its own, so the topology is much finer than the Euclidean one. The SNCF metric sits in between: small balls are short segments along the
            line to the hub, which contain no disc. The discrete metric makes every set open.
          </p>
          <p>
            Not every topology comes from a metric. Metric topologies are Hausdorff, so the non-discrete topologies on finite sets in{' '}
            <Link href="/topology/open-sets" className={LINK}>
              Open Sets and Topological Spaces
            </Link>{' '}
            are not metrisable. Pavel Urysohn proved, in a paper published in 1925 after his death, that a second-countable Hausdorff space is metrisable when it is normal
            (disjoint closed sets can be separated by open sets); Andrey Tychonoff showed in 1926 that being regular (points and closed sets can be separated) is enough. The
            Nagata–Smirnov theorem of 1950–51 gave the full answer, in terms of a basis that is a countable union of locally finite
            families. Being a metric is extra structure; being metrisable is a property of the topology.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A metric measures distance and obeys the triangle inequality; its balls generate a topology.</li>
          <li>Balls can be discs, diamonds, squares, single points or residue classes of integers, depending on the metric.</li>
          <li>Squared distance and ℓᵖ with p below 1 fail the triangle inequality, and a search finds the failing triangles.</li>
          <li>Euclidean, taxicab and maximum metrics give the same open sets; British Rail, SNCF and discrete metrics give strictly more.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/continuity" className={LINK}>
            Continuity
          </Link>{' '}
          for ε and δ in these terms,{' '}
          <Link href="/topology/compactness" className={LINK}>
            Compactness
          </Link>{' '}
          for sequences in metric spaces, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for spaces of functions with distances.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}

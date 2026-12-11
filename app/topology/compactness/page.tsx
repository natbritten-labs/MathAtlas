import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CoverThinning } from '@/components/Topology/Compactness/CoverThinning';
import { BolzanoWeierstrass } from '@/components/Topology/Compactness/BolzanoWeierstrass';
import { ExtremeValues } from '@/components/Topology/Compactness/ExtremeValues';

export const metadata: Metadata = {
  title: 'Compactness | Topology | MathAtlas',
  description:
    'Build open covers of an interval and thin them to finite subcovers by a greedy walk, watch the cover (1/n, 1) of (0, 1) refuse, run Bolzano–Weierstrass bisection on a sequence, and see a continuous function attain its extremes on [0, 1] but not on (0, 1).',
};

const LINK = 'text-module hover:underline';

export default function CompactnessPage() {
  return (
    <TopologyPageLayout slug="compactness">
      <PageHeader title="Compactness" theme="purple">
        <p>
          A space is <strong>compact</strong> when every open cover has a finite subcover: whenever the space is covered by a family of open sets, however many, finitely
          many of them already cover it. It sounds like bookkeeping, but it is the property that lets an argument made near each point be stitched into one argument for
          the whole space, and it behaves like finiteness in disguise. On the line, the compact sets are exactly the closed and bounded ones, [0, 1] but not (0, 1) and
          not the whole line.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Open Covers and Finite Subcovers"
          theme="purple"
          description={
            <p>
              Cover an interval with open intervals, then let the page look for finitely many that still cover it. On [0, 1] it always succeeds. Then try the cover (1/n, 1)
              of (0, 1), and (−n, n) of the whole line.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <CoverThinning />
        </ClientOnly>
        <DeepDive title="The Heine–Borel theorem and its tangled history" accentColor="purple">
          <p>
            <strong>Heine–Borel:</strong> a closed bounded interval [a, b] is compact, and more generally a subset of ℝⁿ is compact exactly when it is closed and bounded.
            The greedy walk is the proof for an interval: start at a, take the open set reaching furthest right among those containing the current point, and repeat. If
            the walk stalled forever below b, the points it reached would increase to some limit c ≤ b; c lies in some open set of the cover, which contains a small
            interval around c, and one more step jumps past c, a contradiction. So the walk reaches past b after finitely many steps.
          </p>
          <p>
            The name gives credit unevenly. Peter Gustav Lejeune Dirichlet used a covering argument in lectures of 1852, not published until 1904, to prove that a function
            continuous on a closed interval is uniformly continuous, and Eduard Heine published a similar proof in 1872. Émile Borel stated and proved the covering theorem
            in 1895, for countable covers. Pierre Cousin (1895), Henri Lebesgue (1898) and Arthur Schoenflies (1900) extended it to arbitrary covers; the double name
            Heine–Borel is usually traced to Schoenflies. The open-cover definition of compactness for general spaces was set out by Pavel Alexandrov and Pavel Urysohn in the 1920s.
          </p>
          <p>
            The <strong>Lebesgue number</strong> shown in the demo is a by-product: for any open cover of a compact metric space there is a δ &gt; 0 such that every set of
            diameter less than δ lies inside a single member of the cover. For intervals it is computed exactly, as the shortest overlap the walk depends on.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Bolzano–Weierstrass by Bisection"
          theme="purple"
          description={
            <p>
              Every bounded sequence of real numbers has a convergent subsequence. The proof halves the interval again and again, each time keeping a half with infinitely
              many terms. Run it on a sequence and watch the subsequence it picks.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <BolzanoWeierstrass />
        </ClientOnly>
        <DeepDive title="Sequential compactness" accentColor="purple">
          <p>
            Bernard Bolzano used the halving argument in his 1817 proof of the intermediate value theorem, and Karl Weierstrass made the theorem a cornerstone of analysis
            in his Berlin lectures of the 1860s and 1870s. The nested intervals in the demo shrink to a single point, by the completeness of the real numbers, and the
            subsequence converges to it.
          </p>
          <p>
            A space in which every sequence has a convergent subsequence is called <strong>sequentially compact</strong>. For metric spaces this is the same as compactness,
            which is why analysts often use the sequence form. In general spaces the two differ, in both directions, and the open-cover version is the one that behaves
            well: Andrey Tychonoff proved in 1930 (for products of intervals, and in general in 1935) that any product of compact spaces is compact, which fails for
            sequential compactness. See <ModuleLink href="/real-analysis/sequences">Real Analysis: Sequences</ModuleLink> for subsequences and limits.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Extreme Value Theorem"
          theme="purple"
          description={
            <p>
              A continuous function on [0, 1] attains a largest and a smallest value. Drag the function and watch the green and rose markers stay on the graph; then remove
              an endpoint, or make the function jump, and they can drift off it.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ExtremeValues />
        </ClientOnly>
        <DeepDive title="Why compactness gives a maximum" accentColor="purple">
          <p>
            The continuous image of a compact space is compact: cover the image with open sets, pull the cover back to the domain, take a finite subcover there and push it
            forward. A compact set of real numbers is closed and bounded, so it contains its supremum. That is the whole proof of the extreme value theorem, and it works
            on any compact space, not just intervals: a continuous function on a sphere, a torus or a Cantor set attains its extremes. Weierstrass proved the interval case
            in his lectures in the 1860s; Bolzano had found it earlier, in work not published in his lifetime.
          </p>
          <p>
            Each hypothesis matters, as the demo shows. On (0, 1) a function can climb towards a value at a missing endpoint without reaching it; on (0, 1] the function 1/x
            is not even bounded; and on [0, 1] a function that jumps can miss its supremum. Compactness also explains why the map from [0, 1) onto the circle in{' '}
            <Link href="/topology/continuity" className={LINK}>
              Continuity
            </Link>{' '}
            could fail to be a homeomorphism: from a compact space to a Hausdorff space, a continuous bijection always is one.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Compact means every open cover has a finite subcover. On ℝⁿ that is the same as closed and bounded (Heine–Borel).</li>
          <li>The cover (1/n, 1) of (0, 1) and the cover (−n, n) of ℝ have no finite subcovers, so neither space is compact.</li>
          <li>Every bounded sequence has a convergent subsequence, found by repeated halving (Bolzano–Weierstrass).</li>
          <li>Continuous functions on compact spaces are bounded and attain their extremes; removing an endpoint or continuity breaks this.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/connectedness" className={LINK}>
            Connectedness
          </Link>{' '}
          for the other property that makes [0, 1] special,{' '}
          <Link href="/topology/strange-spaces" className={LINK}>
            Strange Spaces
          </Link>{' '}
          for the Cantor set, compact and full of holes, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for uniform continuity on compact sets.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}

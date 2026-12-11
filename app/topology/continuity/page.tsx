import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { EpsilonDeltaGame } from '@/components/Topology/Continuity/EpsilonDeltaGame';
import { FiniteContinuity } from '@/components/Topology/Continuity/FiniteContinuity';
import { SeamMap } from '@/components/Topology/Continuity/SeamMap';

export const metadata: Metadata = {
  title: 'Continuity | Topology | MathAtlas',
  description:
    'A draggable ε–δ game with the largest δ found numerically, continuity as “preimages of open sets are open” checked on finite spaces, and the continuous bijection from [0, 1) onto the circle whose inverse tears.',
};

const LINK = 'text-module hover:underline';

export default function ContinuityPage() {
  return (
    <TopologyPageLayout slug="continuity">
      <PageHeader title="Continuity" theme="purple">
        <p>
          A continuous map is one that does not tear: points that are close together go to points that are close together. With distances this becomes the ε–δ
          definition of analysis. Topology rephrases it with open sets alone: a map f is <strong>continuous</strong> when the preimage of every open set is open. That
          version makes sense on any topological space, finite ones included, and it is the definition every other idea in topology is built on.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The ε–δ Game"
          theme="purple"
          description={
            <p>
              Your opponent picks a tolerance ε around f(x₀), the green band. You answer with a δ, the blue strip, so that every point of the graph inside the strip stays
              inside the band. f is continuous at x₀ when you can always answer, however small ε gets. Try the jump and sin(1/x) at 0.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <EpsilonDeltaGame />
        </ClientOnly>
        <DeepDive title="From ε and δ to open sets" accentColor="purple">
          <p>
            The ε–δ condition says: for every ε &gt; 0 there is δ &gt; 0 with |f(x) − f(x₀)| &lt; ε whenever |x − x₀| &lt; δ. In words, the preimage of the interval of
            radius ε around f(x₀) contains an interval of radius δ around x₀. Ask this at every point and it becomes: the preimage of every open interval, and so of every
            open set, is open. Nothing about distance survives in the second form, which is what lets it generalise.
          </p>
          <p>
            The idea took a century to settle. Bernard Bolzano defined continuity essentially this way in 1817, in a pamphlet proving the intermediate value theorem.
            Augustin-Louis Cauchy’s <em>Cours d’analyse</em> (1821) defined it with infinitely small increments, and the quantified ε–δ form was made standard by Karl
            Weierstrass in his Berlin lectures of the 1860s. Felix Hausdorff’s 1914 book stated continuity for general spaces by neighbourhoods, which is the open-set
            definition in different words.
          </p>
          <p>
            Some functions defeat intuition. x sin(1/x), with 0 at 0, wiggles infinitely often near 0 and is still continuous there, because the wiggles shrink: δ = ε
            always works. sin(1/x) wiggles just as often without shrinking, and no δ works for any ε below 1. See{' '}
            <ModuleLink href="/real-analysis/continuity">Real Analysis: Continuity</ModuleLink> for uniform continuity and the analyst’s view.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Continuity Without Distance"
          theme="purple"
          description={
            <p>
              On a finite space there are no distances, only open sets. Pick two spaces and a map between them; the page checks the preimage of each open set of the
              target and shows the first one that fails.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <FiniteContinuity />
        </ClientOnly>
        <DeepDive title="What the definition makes automatic" accentColor="purple">
          <p>
            Every map out of a discrete space is continuous, since every set there is open, and every map into an indiscrete space is continuous, since the only
            preimages to check are ∅ and everything. Continuity depends on the topologies at both ends as much as on the map: giving the domain more open sets, or the
            target fewer, can only help. Composites of continuous maps are continuous, because the preimage under g ∘ f is the preimage under f of a preimage under g.
          </p>
          <p>
            A <strong>homeomorphism</strong> is a continuous bijection whose inverse is also continuous; it matches up the open sets of the two spaces exactly. The
            identity map from a discrete two-point space to Sierpiński space, where only {'{a}'} is open, is a continuous bijection with a discontinuous inverse. So
            “continuous and one-to-one and onto” is not enough, and the next demo shows the same failure on a familiar shape.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Bijection That Tears"
          theme="purple"
          description={
            <p>
              Wrap the interval [0, 1) once round the circle. The map is continuous and hits every point of the circle exactly once. Is it a homeomorphism? Move the yellow
              point to the seam and shrink the blue arc.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SeamMap />
        </ClientOnly>
        <DeepDive title="Why the circle is not an interval" accentColor="purple">
          <p>
            The inverse map sends points just above the seam to near 0 and points just below to near 1, so it is not continuous at the seam, and the map is not a
            homeomorphism. That does not yet prove the circle and [0, 1) are different spaces, since some other map might work. An invariant settles it: remove a point
            from the middle of [0, 1) and it falls into two pieces, but removing any one point from a circle leaves it in one piece. Being disconnected is preserved by
            homeomorphisms, so none exists; see{' '}
            <Link href="/topology/connectedness" className={LINK}>
              Connectedness
            </Link>
            .
          </p>
          <p>
            The map from the closed interval [0, 1] onto the circle is continuous but not one-to-one, since 0 and 1 land together. It is the right way to think of the
            circle: an interval with its ends glued, a quotient space; see{' '}
            <Link href="/topology/gluing-and-quotients" className={LINK}>
              Gluing and Quotients
            </Link>
            . And there is a theorem explaining why the half-open interval can misbehave: a continuous bijection from a compact space onto a Hausdorff space is always a
            homeomorphism. The proof uses that closed subsets of a compact space are compact, and compact subsets of a Hausdorff space are closed, so the map sends closed
            sets to closed sets. [0, 1) is not compact; see{' '}
            <Link href="/topology/compactness" className={LINK}>
              Compactness
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>On the line, f is continuous at x₀ when every ε has a δ; sin(1/x) at 0 is the standard failure, x sin(1/x) the standard surprise.</li>
          <li>In any topological space, f is continuous when the preimage of every open set is open.</li>
          <li>A homeomorphism is a continuous bijection with a continuous inverse. Continuity of the map alone is not enough.</li>
          <li>[0, 1) wraps onto the circle continuously and bijectively, but the inverse tears at the seam; compactness is what rules this out.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/open-sets" className={LINK}>
            Open Sets and Topological Spaces
          </Link>{' '}
          for the finite spaces used here,{' '}
          <Link href="/topology/metric-spaces" className={LINK}>
            Metric Spaces
          </Link>{' '}
          for ε and δ in other distances, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for continuity on the line in depth.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}

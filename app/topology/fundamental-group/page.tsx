import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PuncturedLoops } from '@/components/Topology/FundamentalGroup/PuncturedLoops';
import { SpacesAndGroups } from '@/components/Topology/FundamentalGroup/SpacesAndGroups';
import { CoveringSpaces } from '@/components/Topology/FundamentalGroup/CoveringSpaces';

export const metadata: Metadata = {
  title: 'The Fundamental Group | Topology | MathAtlas',
  description:
    'Loops up to deformation form a group. Draw loops in a plane with holes and read their words, reduced live; π₁ of the circle, the torus and the figure eight; and loops lifted to the helix and to the infinite tree.',
};

const LINK = 'text-module hover:underline';

export default function FundamentalGroupPage() {
  return (
    <TopologyPageLayout slug="fundamental-group">
      <PageHeader title="The Fundamental Group" theme="purple">
        <p>
          Pick a base point in a space and look at the loops that start and end there. Two loops count as the same if one can be deformed into the other with the base point held
          fixed. Following one loop and then another is a way of multiplying them, and with that multiplication the loops form a group: the <strong>fundamental group</strong> π₁.
          It is the first algebraic invariant of topology. A space with a hole has loops that cannot be shrunk, and π₁ records them, including the order in which they are
          traversed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Loops Round Holes, as Words"
          theme="purple"
          description={
            <p>
              Draw two loops from the yellow base point. Each time a loop crosses the dashed ray above a hole it picks up a letter. Cancel neighbouring pairs like aa⁻¹, and two
              loops are homotopic exactly when what is left is the same word.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <PuncturedLoops />
        </ClientOnly>
        <DeepDive title="The group, and why the words decide" accentColor="purple">
          <p>
            For loops α and β at a base point x₀, the product αβ runs α then β, each at double speed. The inverse α⁻¹ runs α backwards, and the identity e is the constant loop.
            These operations are only associative and inverse up to homotopy, which is why π₁(X, x₀) is defined as the set of homotopy classes of loops. For a path-connected
            space the group does not depend on the base point, up to isomorphism.
          </p>
          <p>
            The plane with n holes has a free fundamental group on n letters: every element is a unique reduced word, with no relations among the letters. The rays make this
            concrete. Cutting the plane along them leaves a region in which every loop shrinks, so a loop is determined up to homotopy by the order in which it crosses the rays.
            The total exponent of each letter is the winding number round that hole, but the word holds more: ab and ba wind once round each hole and still differ.
          </p>
          <p>
            Henri Poincaré introduced the fundamental group in <em>Analysis Situs</em> (1895), as a way to tell manifolds apart when their Betti numbers agree. Herbert Seifert
            (1931) and Egbert van Kampen (1933) proved the theorem that computes π₁ of a space glued from pieces, which gives the free group here and the surface groups below.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Circle, the Torus and the Figure Eight"
          theme="purple"
          description={
            <p>
              Three spaces and their groups. On the circle a loop is just a number of turns. On the torus it is a pair of numbers, and the order of the letters does not matter. On
              the figure eight the order matters completely.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SpacesAndGroups />
        </ClientOnly>
        <DeepDive title="Commuting and non-commuting letters" accentColor="purple">
          <p>
            π₁(S¹) = ℤ: a loop is classified by its number of turns. This one fact proves a great deal, from Brouwer’s fixed-point theorem in the plane to the fundamental theorem of
            algebra; see{' '}
            <Link href="/topology/winding-numbers" className={LINK}>
              Winding Numbers and Degree
            </Link>{' '}
            and{' '}
            <Link href="/topology/fixed-points" className={LINK}>
              Fixed Points
            </Link>
            .
          </p>
          <p>
            The torus is the square glued by aba⁻¹b⁻¹, and the face of the square says exactly that this loop shrinks: going round the edge of the square is going round the boundary
            of a disc. So ab = ba, and π₁(T²) = ℤ² = π₁(S¹) × π₁(S¹), as for any product. In the same way, the closed surface with word w has fundamental group generated by the
            letters of w with the single relation w = e. The figure eight has no face, no relation, and its group is free.
          </p>
          <p>
            Because π₁ only depends on the homotopy type, it explains the bouquets in{' '}
            <Link href="/topology/homotopy" className={LINK}>
              Homotopy
            </Link>
            : a connected graph with E − V + 1 = k has the free group on k letters as its fundamental group, and free groups of different rank are different.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Unwinding Loops: Covering Spaces"
          theme="purple"
          description={
            <p>
              Above the circle sits an infinite helix, and above the figure eight an infinite tree. Every loop downstairs lifts to a unique path upstairs from a chosen start, and where
              that path ends names the loop’s class.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CoveringSpaces />
        </ClientOnly>
        <DeepDive title="Covering spaces in brief" accentColor="purple">
          <p>
            A covering map p : X̃ → X looks, over a small enough neighbourhood of each point, like several disjoint copies of that neighbourhood stacked above it. The helix (the real
            line, wound by t ↦ (cos 2πt, sin 2πt)) covers the circle, and the plane covers the torus. Paths lift uniquely once a starting point is chosen, and so do homotopies, so
            the end of the lift of a loop depends only on its class.
          </p>
          <p>
            When the covering space is simply connected, as the line, the plane and the tree are, it is the <em>universal cover</em>, and its points over the base point correspond
            one to one with the elements of π₁. That is how π₁(S¹) = ℤ is proved: the lifts of the base point are the integers. The tree for the figure eight is the Cayley graph of
            the free group on a and b, the graph with one vertex for each group element and an edge for each multiplication by a letter. More on covering spaces, including the
            correspondence between subgroups of π₁ and covers, is in{' '}
            <ModuleLink href="/algebraic-topology/covering-spaces">Algebraic Topology</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Loops at a base point, up to homotopy, form a group π₁ under “do one, then the other”.</li>
          <li>The plane with n holes has the free group on n letters: a loop is its reduced word of ray crossings.</li>
          <li>π₁ of the circle is ℤ, of the torus ℤ² (the letters commute), of the figure eight the free group on two letters (they do not).</li>
          <li>aba⁻¹b⁻¹ shrinks on the torus, because the square’s face fills it in, but not on the figure eight.</li>
          <li>Loops lift uniquely to covering spaces; the end of the lift in the helix or the tree names the loop’s class.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/winding-numbers" className={LINK}>
            Winding Numbers and Degree
          </Link>{' '}
          for what one number of turns can prove, <ModuleLink href="/algebraic-topology/covering-spaces">Algebraic Topology</ModuleLink> for covering spaces in depth,{' '}
          <ModuleLink href="/poincare-conjecture/the-fundamental-group">Poincaré Conjecture</ModuleLink> for π₁ in three dimensions, and{' '}
          <ModuleLink href="/homotopy-type-theory/the-winding-number">Homotopy Type Theory</ModuleLink> for π₁ of the circle proved in type theory.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}

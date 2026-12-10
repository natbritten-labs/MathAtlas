import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { WirtingerReader } from '@/components/KnotTheory/KnotGroup/WirtingerReader';
import { CountingMaps } from '@/components/KnotTheory/KnotGroup/CountingMaps';
import { GroupSieve } from '@/components/KnotTheory/KnotGroup/GroupSieve';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'The Knot Group | Knot Theory | MathAtlas',
  description:
    'The Wirtinger presentation read off a diagram, one generator per arc and one relation per crossing, then counts of maps into S₃, A₄, S₄, A₅ and S₅ computed live to tell knots apart, and the whole table sorted by them.',
};

const LINK = 'text-module hover:underline';

export default function KnotGroupPage() {
  return (
    <KnotTheoryPageLayout slug="the-knot-group">
      <PageHeader title="The Knot Group" theme="cyan">
        <p>
          Take the space around a knot, everything except the knot itself, and look at the loops in it. Two loops count as the same if one can be slid into the
          other without passing through the knot, and following one loop by another makes a group: the knot group, or fundamental group of the complement. It is
          one of the strongest invariants there is. It is also hard to use directly, because deciding whether two groups given by generators and relations are the
          same is hard in general. The way round is to count the ways a knot group maps into a small finite group: a number anyone can compare.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Reading the Group off the Diagram"
          theme="cyan"
          description={
            <p>
              Every arc of the diagram gives a generator, a loop that dips once under it. Every crossing gives a relation between its three arcs. Click a crossing or
              a relation to see the two together.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <WirtingerReader />
        </ClientOnly>
        <DeepDive title="Why these generators and relations are enough" accentColor="cyan">
          <p>
            The presentation is named after Wilhelm Wirtinger. Push every loop in the complement up towards an eye above the page; it then only gets caught where it
            passes under the knot, so it is a product of the arc loops, and a crossing is the only place where those loops interact. Each relation says the loop under
            the outgoing arc is the loop under the incoming arc conjugated by the loop under the over-arc. Any one of the relations follows from all the others, so
            a knot drawn with n crossings has a presentation with n generators and n − 1 relations.
          </p>
          <p>
            Making the generators commute turns every relation into x<sub>b</sub> = x<sub>a</sub>, so the abelian shadow of every knot group is the integers: the
            linking number with the knot, the only abelian information there is. The unknot&rsquo;s group is exactly the integers, and it is the only knot whose
            group is, a consequence of Dehn&rsquo;s lemma, proved by Christos Papakyriakopoulos in 1957. For prime knots the group determines the knot up to mirror
            image, by work of Wilbur Whitten (1987) together with the theorem of Cameron Gordon and John Luecke (1989) that knots are determined by their complements.
            See <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for fundamental groups.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Counting Maps into Finite Groups"
          theme="cyan"
          description={
            <p>
              A map from the knot group to a group of permutations sends each arc to a permutation so that every crossing&rsquo;s relation holds. Isomorphic groups have
              the same number of such maps, so a single differing count proves two knots different.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CountingMaps />
        </ClientOnly>
        <DeepDive title="How the counting works, and how it relates to colourings" accentColor="cyan">
          <p>
            A map is fixed by where the generators go. All the generators of a knot group are conjugate (each relation says so for two of them), so once the first
            arc is sent to a permutation g, every other arc must go to a conjugate of g. The search picks a permutation for one arc, uses the relations to work out
            every arc they force, and only branches when it is stuck. Conjugating a whole map by a fixed permutation gives another map, so it is enough to try one g
            from each conjugacy class. The search can still blow up, so it stops at a budget of steps and reports a count cut short as a lower bound, never as a
            proof. With 2,000,000 steps per group every knot in the table to 10 crossings finishes.
          </p>
          <p>
            The smallest case is already familiar. The maps to S<sub>3</sub> that do not send every arc to the same permutation send arcs to the three
            transpositions, and the relation at each crossing becomes the tricolouring rule; see{' '}
            <Link href="/knot-theory/colourings" className={LINK}>
              Colourings
            </Link>
            . Robert Riley searched by computer for maps from knot groups onto finite groups, above all onto A<sub>5</sub>, in
            &ldquo;Homomorphisms of knot groups on finite groups&rdquo; (Mathematics of Computation, 1971). See{' '}
            <ModuleLink href="/group-theory">Group Theory</ModuleLink> for permutation groups and conjugacy.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Sorting the Table"
          theme="cyan"
          description={
            <p>
              The counts are computed here for every knot to 10 crossings. Switch invariants on and off to see how finely each one sorts the table, and which knots
              they still leave together.
            </p>
          }
        />
        <ClientOnly minHeight={420}>
          <GroupSieve />
        </ClientOnly>
        <DeepDive title="Two kinds of invariant" accentColor="cyan">
          <p>
            Compared up to mirror image, the Alexander and Jones polynomials together separate all but five pairs of knots to 10 crossings:{' '}
            <Knot name="5_1" /> and <Knot name="10_132" />, <Knot name="8_8" /> and <Knot name="10_129" />, <Knot name="8_16" /> and <Knot name="10_156" />,{' '}
            <Knot name="10_25" /> and <Knot name="10_56" />, and <Knot name="10_40" /> and <Knot name="10_103" />. The counts of maps into the five groups split all
            five, and the counts together with either polynomial alone tell every knot in the table from every other. On their own the counts are much coarser,
            because a group with few elements cannot see much of an infinite group.
          </p>
          <p>
            The Alexander polynomial is itself built from the knot group: it describes the abelian group made from the commutator subgroup, the loops that wind round
            the knot zero times in total; see{' '}
            <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
              The Alexander Polynomial
            </Link>
            . The Jones polynomial has no known description of this kind, which is part of why the two complement each other.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The knot group is the group of loops in the space around a knot; it determines a prime knot up to mirror image.</li>
          <li>The Wirtinger presentation reads it off any diagram: a generator per arc, a relation per crossing, one relation redundant.</li>
          <li>Every knot group becomes the integers once its generators commute, so all the information is in the non-commuting part.</li>
          <li>Counting maps into a finite group is a computable invariant; one differing count proves two knots different.</li>
          <li>Counts into S<sub>3</sub>, A<sub>4</sub>, S<sub>4</sub>, A<sub>5</sub> and S<sub>5</sub> split pairs that the Alexander and Jones polynomials cannot.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/colourings" className={LINK}>
            Colourings
          </Link>{' '}
          for the S<sub>3</sub> case by hand, <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for fundamental groups, and{' '}
          <ModuleLink href="/group-theory">Group Theory</ModuleLink> for presentations and permutation groups.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

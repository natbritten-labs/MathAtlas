import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Knot } from '@/components/KnotTheory/shared/Knot';
import { TricolourByHand } from '@/components/KnotTheory/Colourings/TricolourByHand';
import { FoxColourings } from '@/components/KnotTheory/Colourings/FoxColourings';
import { ColouringGrid } from '@/components/KnotTheory/Colourings/ColouringGrid';

export const metadata: Metadata = {
  title: 'Colourings | Knot Theory | MathAtlas',
  description:
    'Colour the arcs of a knot diagram by hand under the three-colour rule, then with numbers mod n. The colouring matrix, its determinant and Smith normal form, and a grid of which moduli tell which knots apart.',
};

const LINK = 'text-module hover:underline';

export default function ColouringsPage() {
  return (
    <KnotTheoryPageLayout slug="colourings">
      <PageHeader title="Colourings" theme="cyan">
        <p>
          How do you prove that a knot cannot be untied? You need a property that every diagram of the knot has and no diagram of the unknot has. The simplest
          one is a puzzle you can do with three crayons. Colour each <strong>arc</strong> of the diagram, a piece of strand running from one undercrossing to the
          next, so that at every crossing the three arcs that meet are all the same colour or all different. Using one colour always works. If a diagram can be
          coloured with more than one, so can every diagram of the same knot, and the knot is not the unknot.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Three Colours by Hand"
          theme="cyan"
          description={
            <p>
              Click arcs to colour them. Crossings that break the rule are ringed in rose. The trefoil can be done; try the figure-eight knot and the tangled
              unknot for as long as you like.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TricolourByHand />
        </ClientOnly>
        <DeepDive title="Why the colouring survives every move" accentColor="cyan">
          <p>
            By Reidemeister’s theorem it is enough to check the three moves. A kink (move I) makes a crossing whose over-arc is also one of its under-arcs, so all
            three of its arcs have the same colour, and the colouring carries over. In a bigon (move II) the strand passing underneath is cut into three arcs; the
            rule at the two crossings forces the outer two to have the same colour, so removing the bigon joins them consistently, and adding one is always
            possible. A triangle slide (move III) changes the colours of one arc in the middle, and checking the few cases shows a valid colour always exists. The
            number of colourings, not just their existence, is unchanged by every move.
          </p>
          <p>
            Three-colourings are credited to Ralph Fox; Richard Crowell called Fox their inventor in a talk to teachers in 1961 (as recounted by Józef Przytycki,
            arXiv:1809.00063). Fox taught knot theory at Haverford College in 1956, and Crowell and Fox’s <em>Introduction to Knot Theory</em> followed in 1963.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Colouring With Numbers"
          theme="cyan"
          description={
            <p>
              Replace the three colours by numbers mod n, with the rule that twice the over-arc equals the sum of the two under-arcs. For n = 3 this is exactly the
              colour rule. The equations make a matrix, and the matrix holds the answer for every n at once.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <FoxColourings />
        </ClientOnly>
        <DeepDive title="The determinant and the Smith normal form" accentColor="cyan">
          <p>
            The colouring matrix has a row for each crossing and a column for each arc, with entries 2, −1, −1. Its columns add up to zero, because constant
            colourings always work, so its determinant is 0. Delete any one row and any one column and the determinant of what is left is, up to sign, the same
            number for every choice and every diagram of the knot: the <strong>determinant</strong> of the knot. It equals |Δ(−1)|, the Alexander polynomial at −1
            (see{' '}
            <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
              The Alexander Polynomial
            </Link>
            ), and |V(−1)|, the Jones polynomial at −1.
          </p>
          <p>
            For a prime p, a knot has a colouring mod p that is not constant exactly when p divides its determinant. The full count for any n comes from the Smith
            normal form: row and column operations over the integers bring the matrix to a diagonal d₁, d₂, …, 0, and the number of n-colourings is n times the
            product of gcd(dᵢ, n). The nontrivial entries dᵢ describe the first homology group of the double cover of space branched along the knot, which is how
            colourings connect to <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Moduli Tell Which Knots Apart"
          theme="cyan"
          description={
            <p>
              Each cell counts the colourings of one knot mod n, up to adding a constant: 1 means only the plain ones, green means more. Click a column to see how
              one modulus sorts the knots, or a knot to find the knots no modulus can separate from it.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <ColouringGrid />
        </ClientOnly>
        <DeepDive title="What colourings cannot see" accentColor="cyan">
          <p>
            Because the counts depend only on the Smith entries, knots with the same entries look identical to every modulus. <Knot name="4_1" /> and{' '}
            <Knot name="5_1" /> both have determinant 5 and cannot be separated by any colouring. A knot and its mirror image have the same colouring matrix up to
            relabelling, so colourings never detect chirality. And a knot with determinant 1, such as the Conway knot or any knot with Alexander polynomial 1, has
            no colourings but the constant ones, just like the unknot.
          </p>
          <p>
            A colouring mod n is the same thing as a way of sending the knot group into the symmetries of a regular n-sided polygon, the dihedral group: each arc
            goes to a reflection, and the crossing rule is the group relation. Counting maps into other finite groups gives stronger invariants; see{' '}
            <Link href="/knot-theory/the-knot-group" className={LINK}>
              The Knot Group
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A tricolouring gives each arc one of three colours so that every crossing shows one colour or all three. Using more than one colour proves a knot is knotted.</li>
          <li>Fox n-colourings use numbers mod n, with twice the over-arc equal to the sum of the under-arcs.</li>
          <li>The colouring matrix gives the knot determinant |Δ(−1)|; a knot is p-colourable for a prime p exactly when p divides it.</li>
          <li>The Smith normal form gives the number of colourings for every n, and knots with the same entries can never be told apart by colourings.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/reidemeister-moves" className={LINK}>
            Reidemeister Moves
          </Link>{' '}
          for why invariants only need checking against three moves,{' '}
          <Link href="/knot-theory/the-knot-group" className={LINK}>
            The Knot Group
          </Link>{' '}
          for colourings as maps of groups, and <ModuleLink href="/group-theory">Group Theory</ModuleLink> for dihedral groups.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

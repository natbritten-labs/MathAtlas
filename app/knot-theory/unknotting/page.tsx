import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { UntieIt } from '@/components/KnotTheory/Unknotting/UntieIt';
import { BoundsAgainstTable } from '@/components/KnotTheory/Unknotting/BoundsAgainstTable';
import { NotAdditive } from '@/components/KnotTheory/Unknotting/NotAdditive';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Unknotting | Knot Theory | MathAtlas',
  description:
    'Change crossings until a knot falls open, search a diagram for the fewest changes, squeeze the unknotting number between the signature and that search for every knot in the table, and see why unknotting numbers do not add.',
};

const LINK = 'text-module hover:underline';

export default function UnknottingPage() {
  return (
    <KnotTheoryPageLayout slug="unknotting">
      <PageHeader title="Unknotting" theme="cyan">
        <p>
          Any knot can be untied if you are allowed to cut. Changing a crossing, so that the strand on top passes underneath instead, is the smallest cut there is,
          and enough crossing changes always reach the unknot. The <strong>unknotting number</strong> u(K) is the fewest changes that do it, over every way of
          drawing the knot. It is one of the simplest invariants to define and one of the hardest to compute: you must show that some changes work, which is a
          search, and that no smaller number could ever work, on any diagram at all, which needs an invariant.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Untie It"
          theme="cyan"
          description={
            <p>
              Click crossings to change them and watch the tube fall open. The signature puts a floor under the answer that no diagram can beat; a search of this
              diagram finds the fewest changes that work on it. When the two meet, the unknotting number is settled.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <UntieIt />
        </ClientOnly>
        <DeepDive title="Why the signature is a floor" accentColor="cyan">
          <p>
            The signature σ(K) comes from a Seifert matrix (see{' '}
            <Link href="/knot-theory/seifert-surfaces" className={LINK}>
              Seifert Surfaces
            </Link>
            ). Kunio Murasugi showed in 1965 that changing one crossing changes the signature by 0 or 2. The unknot has signature 0, so a knot of signature σ
            needs at least |σ|/2 changes, whatever diagram they are made on. For the torus knot <Knot name="7_1" />, σ = −6, so at least three changes are
            needed, and the search finds three that work: u(<Knot name="7_1" />) = 3.
          </p>
          <p>
            The upper bound works the other way round. Choose a starting point and walk round the knot, and change every crossing that you first meet from
            underneath. The result is a <strong>descending</strong> diagram: each strand lies above everything you meet after it, so the knot can be lifted into a
            staircase that unwinds, and it is the unknot. Making it ascending instead uses exactly the other crossings, so one of the two needs at most half the
            crossings. The Make it descending button does this.
          </p>
          <p>
            Every diagram gives an upper bound, but not always the best one. The standard diagram of <Knot name="10_8" /> needs three changes, while
            u(<Knot name="10_8" />) = 2: Steven Bleiler (1984) and Yasutaka Nakanishi (1983) showed independently that every ten-crossing diagram of it needs
            three, and that a diagram with more crossings can be untied in two. Choose <Knot name="10_8" /> and search to see the first half for yourself.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Whole Table, Squeezed"
          theme="cyan"
          description={
            <p>
              The same squeeze, run on every knot in the table. For each knot the diagram search gives an upper bound and three invariants give lower bounds. Green
              knots are settled by this demo alone; orange ones needed harder arguments; violet ones are still open.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BoundsAgainstTable />
        </ClientOnly>
        <DeepDive title="Lower bounds from four dimensions" accentColor="cyan">
          <p>
            All three lower bounds really bound the <strong>four-genus</strong>: the smallest genus of a surface in four-dimensional space whose boundary is the
            knot. Crossing changes can be traded for a surface of that genus, so the four-genus is at most u. The signature bound was the first. Peter Ozsváth and
            Zoltán Szabó’s τ invariant from knot Floer homology (2003) and Jacob Rasmussen’s s invariant from Khovanov homology (published 2010) give |τ| and |s|/2.
            They agree with the signature bound on alternating knots, but can beat it on others. See{' '}
            <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
              Slice Knots and Four Dimensions
            </Link>
            .
          </p>
          <p>
            For torus knots these bounds are exact. Milnor conjectured that the torus knot T(p, q) has unknotting number (p − 1)(q − 1)/2; Peter Kronheimer and
            Tomasz Mrowka proved it in 1993 with gauge theory, and Rasmussen’s s gave a combinatorial proof. For most of the knots still open in the table, the
            best lower bound and the best known unknotting sequence differ by one.
          </p>
          <p>
            Recent attacks use computers to hunt for short unknotting sequences across many diagrams. Applebaum and coauthors (arXiv 2409.09032, 2024) trained
            reinforcement-learning agents to do this and reported settling 43 knots with up to 12 crossings, but those results assumed that unknotting numbers add under
            connected sum, which can fail (see the demo Three Plus Three Is Not Always Six).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Three Plus Three Is Not Always Six"
          theme="cyan"
          description={
            <p>
              Join two knots end to end and you get their connected sum. For decades it was an open question whether its unknotting number is always the sum of the
              two. Build <Knot name="7_1" /> joined to itself or to its mirror image, untie it, and compare.
            </p>
          }
        />
        <ClientOnly minHeight={740}>
          <NotAdditive />
        </ClientOnly>
        <DeepDive title="Brittenham and Hermiller, 2025" accentColor="cyan">
          <p>
            Unknotting a connected sum one half at a time always works, so u(K₁ # K₂) ≤ u(K₁) + u(K₂). Whether equality always holds was Problem 1.69(B) on
            Kirby’s list of problems in low-dimensional topology. On 30 June 2025 Mark Brittenham and Susan Hermiller posted “Unknotting number is not additive
            under connected sum” (arXiv 2506.24088), with K = <Knot name="7_1" />, the torus knot T(2, 7), and its mirror image: each has unknotting number 3, but
            their sum can be untied in five changes. The paper was published in the Annals of Mathematics in 2026 (volume 204, pages 795–817).
          </p>
          <p>
            The search in the demo proves that the five changes cannot be made on the obvious diagram: there, each half must be untied separately and needs its
            own three. They exist only on another diagram of the same knot, with more crossings. The signature cannot see the difference: it adds, and the halves
            have signatures −6 and +6. For the same-handed sum it adds to −12, which forces six, so there additivity holds. The exact unknotting number of{' '}
            <Knot name="7_1" /> # mirror <Knot name="7_1" /> is still unknown: it is at least 2 and, by the paper, at most 5.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The unknotting number is the fewest crossing changes that reach the unknot, over every diagram of the knot.</li>
          <li>Searching a diagram gives an upper bound; making it descending always works with at most half its crossings.</li>
          <li>Invariants give lower bounds: |σ|/2, |τ| and |s|/2. When a bound meets the search, the unknotting number is known.</li>
          <li>The smallest diagram is not always the best one: <Knot name="10_8" /> needs three changes there but has unknotting number 2.</li>
          <li>
            Unknotting numbers do not add: <Knot name="7_1" /> and its mirror each need 3, but their connected sum needs at most 5 (Brittenham–Hermiller, 2025).
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/what-is-a-knot" className={LINK}>
            What Is a Knot?
          </Link>{' '}
          for cutting and rejoining,{' '}
          <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
            Slice Knots and Four Dimensions
          </Link>{' '}
          for the four-genus behind the lower bounds,{' '}
          <Link href="/knot-theory/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the open questions, and <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for the kind of agent used to hunt for
          unknotting sequences.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

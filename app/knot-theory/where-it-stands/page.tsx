import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StatusBoard } from '@/components/KnotTheory/WhereItStands/StatusBoard';
import { UnknotDetectors } from '@/components/KnotTheory/WhereItStands/UnknotDetectors';
import { TabulationGrowth } from '@/components/KnotTheory/WhereItStands/TabulationGrowth';
import { DetectionStrength } from '@/components/KnotTheory/WhereItStands/DetectionStrength';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Where It Stands | Knot Theory | MathAtlas',
  description:
    'A dated status board for knot theory in December 2026, with live checks: run the unknot detectors on hard diagrams, predict the number of 20-crossing knots, and measure which invariants separate which knots in the table.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <KnotTheoryPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="cyan">
        <p>
          Some of the simplest questions about knots are still open. Nobody knows a fast way to tell whether a tangle is really knotted, whether the Jones polynomial
          can always see a knot, or whether every slice knot is ribbon. Other questions have been settled only recently, and some answers are claims that have not yet
          been checked by referees. This board records where each stands <strong>as of December 2026</strong>, with its source and date. Emerald marks what is
          proved; <strong>violet</strong> marks what is open or not yet verified.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="cyan"
          description={
            <p>
              Filter by status, or hover over the timeline to find a card. Hollow violet dots are open problems; filled violet dots are claims awaiting refereeing.
            </p>
          }
        />
        <ClientOnly minHeight={900}>
          <StatusBoard />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Detecting the Unknot"
          theme="cyan"
          description={
            <p>
              Pick a diagram and run every test this page can compute. Some unknots defeat simplification, and some knotted knots fool the Alexander polynomial. Each
              row also says whether that test is known to detect the unknot.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <UnknotDetectors />
        </ClientOnly>
        <DeepDive title="How hard is it to recognise the unknot?" accentColor="cyan">
          <p>
            Wolfgang Haken showed in 1961 that the unknot can be recognised by an algorithm at all, by searching for a disc that the knot bounds. Joel Hass, Jeffrey
            Lagarias and Nicholas Pippenger showed in 1999 that such a disc can always be written down compactly enough to check quickly: unknot recognition is in{' '}
            <strong>NP</strong>. The reverse, a short proof that a knot is knotted, was announced by Ian Agol in 2002, proved by Greg Kuperberg in 2014 assuming the
            generalised Riemann hypothesis, and proved outright by Marc Lackenby (posted in 2016, published in 2021). So the problem lies in NP and co-NP, where few problems believed to be hard
            are found.
          </p>
          <p>
            In February 2021 Lackenby announced an algorithm that runs in quasi-polynomial time. In November 2026 he posted the first part of the write-up, a new
            algorithm built on hierarchies of surfaces, but the quasi-polynomial running time has not yet appeared in a public paper, so it is recorded as unverified. A polynomial-time algorithm is not known. For the complexity classes themselves, see{' '}
            <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>, and for the generalised Riemann hypothesis, see{' '}
            <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink>.
          </p>
          <p>
            The Jones polynomial is computed quickly for diagrams like these, which is why its unknot question matters. Tuzun and Sikora checked every knot
            with up to 24 crossings and found none, other than the unknot, with V(t) = 1. Khovanov homology, which refines the Jones polynomial, is known to detect the
            unknot: Peter Kronheimer and Tomasz Mrowka proved it in 2011 using instanton Floer homology. See{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Many Knots"
          theme="cyan"
          description={
            <p>
              Prime knots counted by crossing number, coloured by the tabulation that reached them. Fit a line on the log scale, predict the 20-crossing count, then
              reveal the number Morwen Thistlethwaite published in 2025.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TabulationGrowth />
        </ClientOnly>
        <DeepDive title="How the tables were made" accentColor="cyan">
          <p>
            A table is built in two halves. First, generate every diagram up to the crossing limit, keeping only prime, reduced ones; then sort them into knots,
            proving that diagrams in different classes are different knots and those in the same class are the same. Jim Hoste, Morwen Thistlethwaite and Jeff Weeks
            did this up to 16 crossings in 1998, using hyperbolic structures (computed by Weeks’s program SnapPea) as the main tool for telling knots apart. Benjamin
            Burton reached 19 crossings in 2020, and Thistlethwaite reached 20 in 2025, with Burton confirming the count independently.
          </p>
          <p>
            The counts grow roughly by a constant factor per crossing, but the factor keeps creeping up, which is why a straight-line fit on the log scale falls behind.
            Alternating knots, which dominate small tables, become a small minority: about one in nine at 20 crossings. Nearly every knot is hyperbolic; at 20 crossings
            only 921 are not. The bundled table here goes to 12 crossings; see{' '}
            <Link href="/knot-theory/the-knot-table" className={LINK}>
              The Knot Table
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Invariants Separate Which Knots"
          theme="cyan"
          description={
            <p>
              Five invariants are computed here for all 2,977 knots up to 12 crossings as the page loads, and four more are read from KnotInfo. Combine them, and
              see which groups of knots no combination can split.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DetectionStrength />
        </ClientOnly>
        <DeepDive title="Mutants, Θ and the Burau representation" accentColor="cyan">
          <p>
            The groups that survive every invariant here are mostly <strong>mutants</strong>: cut a knot along a circle that meets it four times, turn the inside over,
            and glue it back. Mutation never changes the Alexander, Jones or HOMFLY-PT polynomials, and Daniel Ruberman showed it never changes the volume. It can
            change the genus, which is how the Conway knot <Knot name="11n_34" /> and the Kinoshita–Terasaka knot <Knot name="11n_42" /> are told apart: knot Floer
            homology gives their genera, 3 and 2.
          </p>
          <p>
            In September 2025 Dror Bar-Natan and Roland van der Veen posted an invariant, Θ, that can be computed in polynomial time and that they report separates
            more knots up to 15 crossings than volume, HOMFLY-PT and Khovanov homology combined. It is a preprint, not yet refereed. In July 2026 Bharathram, Birman and
            Brendle posted a claim that the Burau representation of the braid group on four strands is faithful. It was known to be faithful for three strands and
            not for five or more, so four was the case left open; the claim too awaits refereeing. Braids are introduced in{' '}
            <Link href="/knot-theory/torus-knots-and-braids" className={LINK}>
              Torus Knots and Braids
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Unknot recognition is in NP and co-NP; no polynomial-time algorithm is known, and Lackenby’s quasi-polynomial algorithm is unpublished.</li>
          <li>Khovanov homology and knot Floer homology detect the unknot; whether the Jones polynomial does is open, checked up to 24 crossings.</li>
          <li>The slice-ribbon conjecture is open; a 2026 preprint offers a potential counterexample.</li>
          <li>Unknotting number is not additive (Brittenham and Hermiller, 2025), and many unknotting numbers in the table are still ranges.</li>
          <li>Every prime knot up to 20 crossings has been listed: 1,847,319,428 with exactly 20.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/unknotting" className={LINK}>
            Unknotting
          </Link>
          ,{' '}
          <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
            Slice Knots and Four Dimensions
          </Link>{' '}
          and{' '}
          <Link href="/knot-theory/hyperbolic-knots" className={LINK}>
            Hyperbolic Knots
          </Link>{' '}
          for the background to these items, and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for why NP and co-NP matter.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

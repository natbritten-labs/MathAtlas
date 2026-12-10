import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Knot } from '@/components/KnotTheory/shared/Knot';
import { TableBrowser } from '@/components/KnotTheory/TheKnotTable/TableBrowser';
import { PerkoPair } from '@/components/KnotTheory/TheKnotTable/PerkoPair';
import { MirrorTest } from '@/components/KnotTheory/TheKnotTable/MirrorTest';
import { CountingKnots } from '@/components/KnotTheory/TheKnotTable/CountingKnots';

export const metadata: Metadata = {
  title: 'The Knot Table | Knot Theory | MathAtlas',
  description:
    'Browse every prime knot to 12 crossings from KnotInfo in 3D and 2D, with invariants recomputed live. Tait’s tables, the Perko pair, chirality and invertibility, and the number of knots up to 20 crossings.',
};

const LINK = 'text-module hover:underline';

export default function TheKnotTablePage() {
  return (
    <KnotTheoryPageLayout slug="the-knot-table">
      <PageHeader title="The Knot Table" theme="cyan">
        <p>
          Chemists have the periodic table; knot theorists have the knot table. It lists the <strong>prime</strong> knots, the ones that are not two simpler knots
          tied one after the other, ordered by their crossing number, with a knot and its mirror image counted once. It began in the 1870s as a hand-drawn
          catalogue meant to explain the chemical elements, and it is now a database of millions of knots built by computer. This page holds every knot to 12
          crossings from KnotInfo, the database kept by Charles Livingston and Allison Moore, and recomputes its invariants as you browse.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Browse the Table"
          theme="cyan"
          description={
            <p>
              Pick a crossing number and move through its knots. Each one is drawn from its PD code, lifted into 3D and relaxed, and four invariants are computed
              on the spot and checked against KnotInfo’s values.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <TableBrowser />
        </ClientOnly>
        <DeepDive title="From vortex atoms to a database" accentColor="cyan">
          <p>
            In 1867 William Thomson, later Lord Kelvin, proposed that atoms were knotted vortices in the ether (“On vortex atoms”, Proc. Royal Society of
            Edinburgh). Peter Guthrie Tait set out to list the knots, starting with “On knots” in the Transactions of the Royal Society of Edinburgh in 1876–77 and
            continuing to 1885. Thomas Kirkman enumerated the diagrams in 1884–85, and Charles Little completed the non-alternating knots with 10 crossings, in
            “Non-alternate ± knots”, finished in 1899. Their tables, redrawn in Dale Rolfsen’s book of 1976, are where names like <Knot name="3_1" /> and{' '}
            <Knot name="10_161" /> come from: the crossing number, then a position in the list.
          </p>
          <p>
            Beyond 10 crossings the names follow Jim Hoste and Morwen Thistlethwaite’s computer tables, with <em>a</em> for alternating and <em>n</em> for
            non-alternating knots, as in 11n<sub>34</sub>, the Conway knot. KnotInfo collects dozens of invariants for each knot. This module bundles the PD code,
            braid word, DT code and about twenty invariants for all 2,977 knots to 12 crossings, and its tests recompute the Jones and Alexander polynomials, the
            determinant and the signature from every PD code and compare them with the table.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Perko Pair"
          theme="cyan"
          description={
            <p>
              Two diagrams, each with the fewest crossings their knot can have, and different writhes. Step through the Reidemeister moves that turn one into the
              other.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <PerkoPair />
        </ClientOnly>
        <DeepDive title="A duplicate that stood for 75 years" accentColor="cyan">
          <p>
            Little’s table, and Rolfsen’s copy of it, listed two different-looking 10-crossing knots as <Knot name="10_161" /> and <Knot name="10_162" />. In 1974
            Kenneth Perko showed that they are the same knot (Proc. Amer. Math. Soc. 45). The standard diagrams of
            the two had different writhes, so his discovery also refuted a belief, going back to Little, that diagrams of a knot with the fewest crossings all have
            the same writhe.
          </p>
          <p>
            The diagrams above make the same point without the historical drawings. The left one is KnotInfo’s diagram of <Knot name="10_161" />; the right one
            is what this module’s simplifier produced after first tangling it with moves, so the two are the same knot by construction, and they have writhes 10
            and 8. For alternating knots the old belief is true: reduced alternating diagrams of one knot share their writhe, which follows from the Jones
            polynomial (Kauffman, Murasugi and Thistlethwaite, 1987). The Perko knot is not alternating.
          </p>
          <p>
            Beware of numbering. KnotInfo removed the duplicate and renumbered the knots after it, so in KnotInfo’s table, and on this page,{' '}
            <Knot name="10_161" /> and <Knot name="10_162" /> are two different knots and not the Perko pair. Older sources that use Rolfsen’s numbering describe
            the pair under those names.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Mirrors and Reversals"
          theme="cyan"
          description={
            <p>
              Can a knot be deformed into its mirror image? Every knot to 10 crossings is a dot below, coloured by what settles the question. Click one to see it
              beside its mirror image.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <MirrorTest />
        </ClientOnly>
        <DeepDive title="Chirality and invertibility" accentColor="cyan">
          <p>
            A knot is <strong>amphicheiral</strong> if it can be deformed into its mirror image, and <strong>chiral</strong> if not. Max Dehn proved in 1914 that
            the trefoil is chiral, a hard theorem at the time; the Jones polynomial now does it in one line, because mirroring a knot replaces t by t⁻¹ in V(t), and
            the trefoil’s V(t) is not symmetric. The signature changes sign under mirroring, so a nonzero signature also proves chirality. Neither test can prove
            that a knot <em>is</em> amphicheiral; for that you need a deformation, or an argument about the knot’s symmetries.
          </p>
          <p>
            A knot with a direction is <strong>invertible</strong> if it can be deformed into itself with the direction reversed. Most small knots are; KnotInfo
            calls them reversible. Telling a knot from its reverse is much harder than telling it from its mirror image, because the Jones, Alexander and HOMFLY-PT
            polynomials are all the same for both. The smallest knot that KnotInfo lists as not invertible is <Knot name="8_17" />, which is negative
            amphicheiral: its mirror image is its reverse.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Many Knots?"
          theme="cyan"
          description={
            <p>The number of prime knots for each crossing number, on a logarithmic scale. Each extra crossing multiplies the count, and the factor itself grows: about three at 10 crossings, and close to six from 16 crossings on.</p>
          }
        />
        <ClientOnly minHeight={560}>
          <CountingKnots />
        </ClientOnly>
        <DeepDive title="Tabulating by computer" accentColor="cyan">
          <p>
            Every modern table is built the same way in outline: generate every diagram up to a given size, typically as DT codes, throw away the ones that are
            not minimal or not prime, and then decide which of the rest show the same knot, using invariants to tell knots apart and moves to show that two
            diagrams agree. Hoste, Thistlethwaite and Weeks reached 16 crossings in 1998, with 1,701,936 knots including the unknot. Benjamin Burton reached 19 in
            2020, with 352,152,252 nontrivial prime knots.
          </p>
          <p>
            In 2025 Thistlethwaite published the enumeration of prime knots with 20 crossings: 1,847,319,428 of them, of which 199,631,989 are alternating and all
            but 921 are hyperbolic (Algebraic &amp; Geometric Topology 25); Burton matched the count independently. Hyperbolic knots, which have a geometry that
            supplies strong invariants such as volume, are the subject of{' '}
            <Link href="/knot-theory/hyperbolic-knots" className={LINK}>
              Hyperbolic Knots
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The knot table lists prime knots by crossing number, a knot and its mirror image counted once. Its names come from the hand-made tables of 1876–1899.</li>
          <li>Invariants computed from a PD code can be checked against the table; on this page every one agrees with KnotInfo.</li>
          <li>Perko showed in 1974 that two entries of the classical table were one knot, and that minimal diagrams of a knot can have different writhes.</li>
          <li>The Jones polynomial and the signature can prove a knot chiral, but a few chiral knots slip past both.</li>
          <li>There are 1,701,935 nontrivial prime knots up to 16 crossings and over 1.8 billion with exactly 20.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/knot-diagrams" className={LINK}>
            Knot Diagrams
          </Link>{' '}
          for the PD and DT codes the table stores,{' '}
          <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
            The Jones Polynomial
          </Link>{' '}
          for the invariant used to tell mirror images apart, and <ModuleLink href="/topology">Topology</ModuleLink> for the wider subject.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

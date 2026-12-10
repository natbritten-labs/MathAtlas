import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PassOrReconnect } from '@/components/KnotTheory/KnotsInNature/PassOrReconnect';
import { RandomLoops } from '@/components/KnotTheory/KnotsInNature/RandomLoops';
import { KnotGallery } from '@/components/KnotTheory/KnotsInNature/KnotGallery';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Knots in Nature | Knot Theory | MathAtlas',
  description:
    'Untie knots the way enzymes do with DNA and the way vortices in water do, simulate random loops in space and watch how often they knot, and see the knots chemists have tied atom by atom and the knots found in proteins.',
};

const LINK = 'text-module hover:underline';

export default function KnotsInNaturePage() {
  return (
    <KnotTheoryPageLayout slug="knots-in-nature">
      <PageHeader title="Knots in Nature" theme="cyan">
        <p>
          The first knot tables grew out of a theory of atoms that turned out to be wrong, but knots turned up in nature anyway. Long molecules such as DNA tangle and knot,
          and cells keep enzymes whose job is to untie them. Some proteins fold into knots. Vortex loops in water can be tied in knots and then untie themselves.
          And since 1989 chemists have tied knots on purpose, one molecule at a time. In every case the questions are the ones of this module: which knot is it,
          and what does it take to change it?
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Pass Through or Reconnect"
          theme="cyan"
          description={
            <p>
              Nature has two ways of changing a knot. An enzyme can pass one strand through another; vortex lines in a fluid break and rejoin the other way. Click
              crossings to do either, and follow the chain of knots and links that results.
            </p>
          }
        />
        <ClientOnly minHeight={660}>
          <PassOrReconnect />
        </ClientOnly>
        <DeepDive title="Topoisomerases and vortex knots" accentColor="cyan">
          <p>
            A DNA molecule in a cell is very long and tightly packed, and copying it or recombining it tangles it. <strong>Topoisomerases</strong> are the enzymes
            that sort this out: a type II topoisomerase cuts both strands of the double helix, passes another stretch of DNA through the gap and reseals it. In knot
            theory that is a crossing change, the move counted by the unknotting number (see{' '}
            <Link href="/knot-theory/unknotting" className={LINK}>
              Unknotting
            </Link>
            ). Steven Wasserman and Nicholas Cozzarelli showed in Science in 1986 how knotted DNA rings, sorted by their knot type, reveal what these and related
            enzymes do, which made knot invariants a tool of molecular biology.
          </p>
          <p>
            Vortex lines do something different. Dustin Kleckner and William Irvine (“Creation and dynamics of knotted vortices”, Nature Physics 9, 2013) made
            trefoil-shaped vortex loops in water and filmed them. They did not keep their knot: wherever two parts of the vortex came close, they{' '}
            <strong>reconnected</strong>, the strands breaking and joining the other way. A reconnection is a smoothing of a crossing, the move behind Seifert’s
            algorithm and the skein relations, and unlike a strand passage it changes the number of loops. Kelvin’s vortex atoms of 1867 would have needed knots
            that last for ever.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Random Loops Are Knotted"
          theme="cyan"
          description={
            <p>
              A simulation of floppy ring molecules: random closed loops of a chosen number of straight pieces, each one projected, simplified and identified by
              the methods of this module. The longer the loop, the more often it is knotted.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RandomLoops />
        </ClientOnly>
        <DeepDive title="How often long loops knot" accentColor="cyan">
          <p>
            In the early 1960s Harry Frisch and Edel Wasserman, and independently Max Delbrück, suggested that long ring molecules in solution should almost always
            be knotted. De Witt Sumners and Stuart Whittington proved a version of this in 1988 for closed walks on a cubic lattice: the chance that a loop of n
            steps is unknotted falls off exponentially in n. Later work proved the same for other models of random loops. Short loops are another matter: a polygon
            needs at least six straight edges to make a trefoil, and a six-edge loop is knotted only when its corners sit just right, so the simulation almost never
            finds a knot at six edges.
          </p>
          <p>
            The loops here are Gaussian random polygons, the simplest model, with no thickness and no stiffness. Real DNA is stiff and electrically charged, so it
            knots less readily, and the salt in the solution changes how much. Each knotted loop is proved knotted by its Jones polynomial; the names come from
            matching its Jones and Alexander polynomials against the table, as in{' '}
            <Link href="/knot-theory/the-knot-table" className={LINK}>
              The Knot Table
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Tied by Nature, Tied by Hand"
          theme="cyan"
          description={
            <p>
              Knots found in proteins and in water, and knots tied by chemists. Each is shown as its knot type, with its invariants computed live; flip to the mirror
              image to see which ones come in two hands.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <KnotGallery />
        </ClientOnly>
        <DeepDive title="Molecular knots and knotted proteins" accentColor="cyan">
          <p>
            Christiane Dietrich-Buchecker and Jean-Pierre Sauvage made a molecular trefoil in 1989 by wrapping two strands round copper ions and joining their ends;
            Sauvage shared the 2016 Nobel Prize in Chemistry for molecular machines built with the same ideas. In January 2017 Danon and colleagues in David
            Leigh’s group reported an <Knot name="8_19" /> knot in a loop of 192 atoms (Science 355), and the
            group tied a <Knot name="7_4" /> in 2020. A knot’s handedness matters for a molecule, since mirror-image molecules can behave differently in a chiral
            environment.
          </p>
          <p>
            Proteins are chains that fold themselves, and a few fold into knots. William Taylor found a figure-eight knot in a plant protein in 2000 (Nature 406).
            A <Knot name="6_1" /> turned up in the enzyme DehI in 2010. Brems and colleagues (2022) searched AlphaFold’s predicted structures and found a{' '}
            <Knot name="7_1" />, and in 2023 Hsu and colleagues confirmed it by X-ray crystallography and NMR in Q9PR55, an 89-residue bacterial protein (Journal
            of Biological Chemistry 300). It is the most complex protein knot known. Proteins are open chains, so
            deciding their knot type means closing the ends off in a sensible way first.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Topoisomerases change DNA’s knot type by strand passage: a crossing change.</li>
          <li>Vortex knots in water untie by reconnection: a smoothing, which can split one loop into two.</li>
          <li>Long random loops are usually knotted, and the simplest knots are the commonest; this is a theorem for lattice loops.</li>
          <li>
            Proteins fold into knots up to <Knot name="7_1" /> in confirmed structures; chemists have tied molecular knots including <Knot name="8_19" />.
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/what-is-a-knot" className={LINK}>
            What Is a Knot?
          </Link>{' '}
          for Kelvin’s vortex atoms and relaxing tubes,{' '}
          <Link href="/knot-theory/unknotting" className={LINK}>
            Unknotting
          </Link>{' '}
          for how many crossing changes a knot needs, <ModuleLink href="/fluids">Fluids</ModuleLink> for vortices, and{' '}
          <ModuleLink href="/statistics">Statistics</ModuleLink> for simulation and sampling error.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

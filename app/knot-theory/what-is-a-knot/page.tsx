import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { GrabAKnot } from '@/components/KnotTheory/WhatIsAKnot/GrabAKnot';
import { FallsOpen } from '@/components/KnotTheory/WhatIsAKnot/FallsOpen';
import { CutAndRejoin } from '@/components/KnotTheory/WhatIsAKnot/CutAndRejoin';

export const metadata: Metadata = {
  title: 'What Is a Knot? | Knot Theory | MathAtlas',
  description:
    'A knot is a closed loop in space, up to deformation without cutting. Grab a knotted tube in 3D and pull it, let tangles relax until the unknots fall open, and cut a crossing to see the knot change.',
};

const LINK = 'text-module hover:underline';

export default function WhatIsAKnotPage() {
  return (
    <KnotTheoryPageLayout slug="what-is-a-knot">
      <PageHeader title="What Is a Knot?" theme="cyan">
        <p>
          Tie a knot in a piece of string, then glue the two ends together so it cannot slip off. You now have a closed loop in space, and however you push,
          stretch or twist it, the knot stays in. A <strong>knot</strong>, to a mathematician, is exactly this: a closed loop in three-dimensional space, where two
          loops count as the same knot if one can be moved to the other without cutting the string or passing it through itself. The simplest knot is a loop with
          no knot in it at all, the <strong>unknot</strong>. The question that runs through the whole subject is how to tell whether two loops are the same knot,
          and in particular whether a given tangle is secretly the unknot.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Grab a Knot"
          theme="cyan"
          description={
            <p>
              A knotted tube you can pull. The strands repel each other and can never pass through one another, so whatever shape you make, the knot is the same.
              The panel reads the picture the camera sees and names the knot by looking its invariants up in the KnotInfo table.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <GrabAKnot />
        </ClientOnly>
        <DeepDive title="How the tube moves" accentColor="cyan">
          <p>
            The tube is a closed chain of about 140 beads. Neighbouring beads are joined by springs that keep the spacing even, a bending force smooths sharp
            corners, and every bead pushes away every bead that is not one of its near neighbours, with a force that grows like one over the distance squared.
            Each frame the chain moves a little way down the slope of this energy. Dragging pins one bead to the pointer and lets the rest follow.
          </p>
          <p>
            The rule that makes it a knot simulation is a speed limit. Before each step the program finds the smallest distance between any two pieces of the
            chain that do not share a bead, and no bead may move more than 45 percent of that distance. Two pieces then cannot close a gap they did not already
            have, so no strand can ever jump through another, however hard you pull. The module’s tests scramble knots, relax them and check that the knot is
            unchanged.
          </p>
          <p>
            The name comes from the picture: the program flattens the current curve into a diagram as seen from the camera, computes its Jones and Alexander
            polynomials and finds the knots with both. Those two polynomials separate almost every knot in the table from every other, but they are evidence
            rather than proof; see{' '}
            <Link href="/knot-theory/the-knot-table" className={LINK}>
              The Knot Table
            </Link>{' '}
            and{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Let It Fall Open"
          theme="cyan"
          description={
            <p>
              Four tangles, all about equally messy. Let go and the repulsion pushes the tube into its most spread-out shape. Some of them turn out to be the
              unknot and open into a ring; the others keep crossings they can never lose.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <FallsOpen />
        </ClientOnly>
        <DeepDive title="Energy as a way to untie" accentColor="cyan">
          <p>
            Relaxing a curve by an energy that blows up when strands touch is an old idea for simplifying knots. The best-known version is the{' '}
            <strong>Möbius energy</strong> of Jun O’Hara and of Freedman, He and Wang (1994), which does not change when the curve is moved by a Möbius
            transformation of space. Freedman, He and Wang proved that a curve of least Möbius energy exists in every prime knot type, so each prime knot has a
            best-looking shape.
          </p>
          <p>
            What relaxation does not do is decide whether a knot is trivial. A tangled unknot can get stuck in a shape where every way out first raises the energy,
            and some of the tangles here need several thousand steps before the last crossing disappears. Deciding for certain whether a curve is the unknot is a
            hard algorithmic problem with its own history, from Haken’s algorithm of 1961 to today’s research; see{' '}
            <Link href="/knot-theory/unknotting" className={LINK}>
              Unknotting
            </Link>{' '}
            and{' '}
            <Link href="/knot-theory/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Cut It, and It Can Come Undone"
          theme="cyan"
          description={
            <p>
              The one thing deformation forbids is cutting. Click a crossing to cut the top strand, pass it underneath and rejoin it. The diagram and the tube change
              together, and the knot may become a different one, or no knot at all.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <CutAndRejoin />
        </ClientOnly>
        <DeepDive title="Vortex atoms and the first knot tables" accentColor="cyan">
          <p>
            Gauss and Listing had studied knots, but the first knot tables began with a wrong idea in physics. In 1867 William Thomson, later Lord Kelvin, proposed that atoms are knotted vortex tubes in
            the ether, with each chemical element a different knot. If that were so, a table of knots would be a table of the elements, and Peter Guthrie Tait set
            out to make one. From 1876 to 1885 he, Thomas Kirkman and later Charles Little listed knots by their number of crossings, by hand, and Little’s census of
            knots with ten crossings was finished in 1899.
          </p>
          <p>
            The ether theory collapsed, but the tables survived, and they raised the questions that made knot theory mathematics: how do you prove that two knots
            are different, and that a knot is not the unknot? Max Dehn proved in 1914 that the trefoil is not the same as its mirror image. The tools that followed,
            from Alexander’s polynomial of 1928 onward, are what this module is about. Changing crossings, as in this demo, is the subject of{' '}
            <Link href="/knot-theory/unknotting" className={LINK}>
              Unknotting
            </Link>
            , which asks how few changes a knot needs.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A knot is a closed loop in space; two loops are the same knot when one can be deformed into the other without cutting or passing through itself.</li>
          <li>The unknot is the plain loop. Many tangles that look knotted are the unknot in disguise.</li>
          <li>Relaxing a tube under repulsion, with strands never crossing, keeps the knot and often reveals it; it does not prove anything on its own.</li>
          <li>Changing a crossing is a cut, and it can change the knot type.</li>
          <li>Telling knots apart needs invariants: quantities computed from a picture that do not change when the knot is deformed.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/knot-diagrams" className={LINK}>
            Knot Diagrams
          </Link>{' '}
          for the pictures the names are read from,{' '}
          <Link href="/knot-theory/knots-in-nature" className={LINK}>
            Knots in Nature
          </Link>{' '}
          for knotted DNA, proteins and vortices, and <ModuleLink href="/topology">Topology</ModuleLink> for deformation without cutting in general.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

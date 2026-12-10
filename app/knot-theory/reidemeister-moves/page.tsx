import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { MovesLive } from '@/components/KnotTheory/ReidemeisterMoves/MovesLive';
import { HardUnknot } from '@/components/KnotTheory/ReidemeisterMoves/HardUnknot';
import { SimplifierRecord } from '@/components/KnotTheory/ReidemeisterMoves/SimplifierRecord';

export const metadata: Metadata = {
  title: 'Reidemeister Moves | Knot Theory | MathAtlas',
  description:
    'The three local moves that connect any two diagrams of the same knot, applied live to PD codes. Reidemeister’s theorem, the Culprit and Goeritz’s unknot that must get worse before they get better, and a greedy simplifier tested on random knots.',
};

const LINK = 'text-module hover:underline';

export default function ReidemeisterMovesPage() {
  return (
    <KnotTheoryPageLayout slug="reidemeister-moves">
      <PageHeader title="Reidemeister Moves" theme="cyan">
        <p>
          Two diagrams can look nothing alike and still show the same knot. What connects them? In the 1920s Kurt Reidemeister, and independently James
          Alexander and Garland Briggs, found the answer: three small moves, each changing the picture in one small patch. Two diagrams show the same knot exactly
          when a sequence of these moves turns one into the other. That turns a question about loops in space into a question about drawings, and it gives the
          test every invariant has to pass: a quantity that survives the three moves is a knot invariant.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Three Moves"
          theme="cyan"
          description={
            <p>
              Move I adds or removes a kink. Move II slides one strand across another, adding or removing two crossings. Move III slides a strand across a
              crossing. Every place where a move can remove crossings is marked; click to make it, or make things worse with the buttons.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <MovesLive />
        </ClientOnly>
        <DeepDive title="Reidemeister’s theorem" accentColor="cyan">
          <p>
            <strong>Theorem</strong> (Reidemeister, Abh. Math. Sem. Hamburg 5, 1927; Alexander and Briggs, 1926–27). Two diagrams represent the same knot if and
            only if they are related by a finite sequence of the three moves and deformations of the plane that do not change the crossings.
          </p>
          <p>
            One direction is easy: each move is visibly a deformation in space. For the other, think of a knot as a closed polygon. Any deformation can be broken
            into steps that replace one edge by two edges of a triangle, or the reverse, where the triangle meets the rest of the knot only along that edge. Look at
            such a triangle from above. Cut it into small pieces so that each piece has at most one other strand passing over or under it, or one crossing behind
            it, and each piece changes the diagram by one of the three moves. Reidemeister set the whole subject on this footing in his book{' '}
            <em>Knotentheorie</em> of 1932.
          </p>
          <p>
            The theorem is why invariants work. To prove that a quantity computed from a diagram belongs to the knot, it is enough to check that it does not change
            under moves I, II and III. The writhe fails move I; the Jones polynomial in the demo passes all three, which is why it never changes however you click.
            See{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>{' '}
            and{' '}
            <Link href="/knot-theory/colourings" className={LINK}>
              Colourings
            </Link>{' '}
            for invariants checked exactly this way.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="An Unknot That Must Get Worse"
          theme="cyan"
          description={
            <p>
              Two famous diagrams of the unknot where no move lowers the number of crossings. To untangle them you have to add a crossing first. Step through a way
              down that the program finds by searching.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <HardUnknot />
        </ClientOnly>
        <DeepDive title="How hard can an unknot diagram be?" accentColor="cyan">
          <p>
            Lebrecht Goeritz published his 11-crossing diagram in 1934 (Abh. Math. Sem. Univ. Hamburg 10). The 10-crossing diagram called the Culprit was made by
            Ken Millett in 1988 and studied by Louis Kauffman and Sofia Lambropoulou, who argued that in the plane it must grow to 12 crossings before it can
            shrink. Both are drawn here from the Gauss codes in Burton, Chang, Löffler, de Mesmay, Maria, Schleimer, Sedgwick and Spreer, “Hard diagrams of the
            unknot” (arXiv:2104.14076, 2021). A Gauss code lists the crossings in the order the knot meets them, with a sign for over or under; the program
            searches for the way each crossing turns so that the diagram can be drawn, and checks that its Jones polynomial is 1.
          </p>
          <p>
            Burton and his coauthors counted moves on the sphere rather than in the plane, which is how this demo works too: a strand may pass round the back of
            the picture. On the sphere both diagrams need only one extra crossing, as the search here finds. They also built a
            28-crossing unknot diagram and proved, by an exhaustive computer search, that it needs three extra crossings, and they believe the number needed has no upper bound. They also quote Lackenby’s theorem
            that every unknot diagram can be untangled with a number of moves bounded by a polynomial in its crossing number, never passing more than a constant
            times the square of that number.
          </p>
          <p>
            Deciding whether a diagram is the unknot does not have to go through Reidemeister moves at all. Haken gave the first algorithm in 1961 using normal
            surfaces; how fast the problem can be solved is still open, as{' '}
            <Link href="/knot-theory/where-it-stands" className={LINK}>
              Where It Stands
            </Link>{' '}
            explains.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Simplifier’s Record"
          theme="cyan"
          description={
            <p>
              Throw random points into a ball, join them up into a closed polygon, and look at its shadow: a random knot with dozens of crossings. The greedy
              simplifier from The Three Moves then does what it can, and the result is looked up in the table.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <SimplifierRecord />
        </ClientOnly>
        <DeepDive title="Why the greedy method is still useful" accentColor="cyan">
          <p>
            The simplifier here never lets the crossing count rise. It removes every kink and bigon it can find, and when none is left it slides triangles by move
            III, preferring slides that open up a removal, up to a fixed budget. Most random knots shrink all the way to the crossing number of their knot, which is
            why programs that work with knots start with moves like these. A few stall, for the reason An Unknot That Must Get Worse shows: some diagrams need to grow first.
          </p>
          <p>
            A stalled diagram is not a proof of anything. When the table says a stalled diagram is a knot with fewer crossings, it is matching invariants, and matching invariants is evidence, not proof, that two diagrams show the same knot. The reverse is
            certain: if two diagrams have different invariants, no sequence of moves connects them. How the table itself was built, with Perko’s pair as a warning
            about trusting appearances, is in{' '}
            <Link href="/knot-theory/the-knot-table" className={LINK}>
              The Knot Table
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Three moves (a kink, a bigon, a triangle slide) connect any two diagrams of the same knot: Reidemeister’s theorem of 1927.</li>
          <li>A quantity that does not change under the three moves is a knot invariant. The writhe changes under move I; the Jones polynomial does not.</li>
          <li>Some unknot diagrams, such as Goeritz’s and the Culprit, have no move that lowers the crossing count. They must get worse before they get better.</li>
          <li>A greedy simplifier untangles most random knots to their crossing number, but not all, and a stall proves nothing about the knot.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/knot-diagrams" className={LINK}>
            Knot Diagrams
          </Link>{' '}
          for the codes these moves rewrite,{' '}
          <Link href="/knot-theory/unknotting" className={LINK}>
            Unknotting
          </Link>{' '}
          for changing crossings rather than moving them, and <ModuleLink href="/topology">Topology</ModuleLink> for deformation without cutting.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

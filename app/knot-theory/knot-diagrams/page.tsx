import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TurnTheKnot } from '@/components/KnotTheory/KnotDiagrams/TurnTheKnot';
import { CrossingSigns } from '@/components/KnotTheory/KnotDiagrams/CrossingSigns';
import { SpellingAKnot } from '@/components/KnotTheory/KnotDiagrams/SpellingAKnot';

export const metadata: Metadata = {
  title: 'Knot Diagrams | Knot Theory | MathAtlas',
  description:
    'Turn a knot in 3D and watch its shadow change: crossings and writhe depend on the view, the knot does not. Crossing signs and orientation, and PD and Dowker–Thistlethwaite codes read live and drawn from what you type.',
};

const LINK = 'text-module hover:underline';

export default function KnotDiagramsPage() {
  return (
    <KnotTheoryPageLayout slug="knot-diagrams">
      <PageHeader title="Knot Diagrams" theme="cyan">
        <p>
          A knot lives in space, but we draw it on paper. Shine a light on a knotted loop and its shadow is a closed curve that crosses itself; mark at each
          crossing which strand passes over the other and you have a <strong>knot diagram</strong>. Every invariant in this module is computed from a diagram.
          The catch is that one knot has endless diagrams, one for every way of holding it and every direction you look from, so anything we compute has to give
          the same answer for all of them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Turn It and Watch the Shadow"
          theme="cyan"
          description={
            <p>
              On the left, a knot in 3D; on the right, the diagram the camera sees, recomputed as you turn it. Crossings come and go, and so does their signed
              total, but the knot read from each picture stays the same.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <TurnTheKnot />
        </ClientOnly>
        <DeepDive title="Which shadows count as diagrams" accentColor="cyan">
          <p>
            Not every shadow is usable. If you look exactly along a strand, or three strands pass over one point, or two strands touch tangentially in the shadow,
            the picture loses information. A direction is <strong>regular</strong> when the shadow has only finitely many double points where two strands cross
            transversally. Almost every direction is regular: the bad ones form a set of measure zero, which is why the demo never meets one in practice.
          </p>
          <p>
            The smallest number of crossings over every diagram of a knot is its <strong>crossing number</strong>, and knot tables are ordered by it. Turning one
            rigid shape only explores some of the diagrams; the others need the shape itself to move, which is what the three moves in{' '}
            <Link href="/knot-theory/reidemeister-moves" className={LINK}>
              Reidemeister Moves
            </Link>{' '}
            describe. A view showing the crossing number proves an upper bound only. Proving that no diagram does better needs an invariant: for the alternating
            knots in the demo, the span of the Jones polynomial does it (see{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Right-Handed and Left-Handed Crossings"
          theme="cyan"
          description={
            <p>
              Give the knot a direction and each crossing becomes one of two kinds. Reverse the direction, take the mirror image, or reverse one loop of a link,
              and watch which signs change.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <CrossingSigns />
        </ClientOnly>
        <DeepDive title="Writhe is not an invariant, but linking number is" accentColor="cyan">
          <p>
            The <strong>writhe</strong> of a diagram is the sum of its crossing signs. It is a property of the picture, not the knot: adding a small kink to any
            strand adds a crossing of sign +1 or −1 without changing the knot. For a long time it was believed that two diagrams of a knot with the fewest
            possible crossings always have the same writhe. Kenneth Perko’s 1974 discovery that two entries of the classical table were the same knot ended that
            belief, because their standard diagrams have different writhes; see{' '}
            <Link href="/knot-theory/the-knot-table" className={LINK}>
              The Knot Table
            </Link>
            .
          </p>
          <p>
            Crossings between two different loops of a link behave better. A kink involves only one loop, so it cannot change them, and nor can any other move of
            the diagram. Half the signed count of these crossings is the <strong>linking number</strong>, a true invariant of the oriented link; see{' '}
            <Link href="/knot-theory/linking-number" className={LINK}>
              Linking Number
            </Link>
            . The writhe also comes back as a correction term: the Kauffman bracket changes under kinks, and multiplying it by a power of the writhe is exactly
            what turns it into the Jones polynomial.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Spelling a Knot"
          theme="cyan"
          description={
            <p>
              Computers do not see pictures, so diagrams are stored as lists of numbers. The two common spellings are read here from the diagram on screen, and
              written on it. Type a code, or try the examples, to see it drawn and relaxed in 3D.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <SpellingAKnot />
        </ClientOnly>
        <DeepDive title="PD codes, DT codes and drawing them" accentColor="cyan">
          <p>
            A <strong>planar diagram (PD) code</strong> labels every edge of the diagram, from one crossing to the next, and lists each crossing as the four
            labels round it, anticlockwise from the edge coming in underneath. It records the diagram exactly, including its mirror image, and works for links as
            well as knots. It is the format used by the Knot Atlas and by KnotInfo, whose codes this module draws.
          </p>
          <p>
            The <strong>Dowker–Thistlethwaite code</strong> is shorter. Walk round the knot and number the crossings 1, 2, 3, … as you pass through them; each
            crossing is passed twice, and in any planar diagram one of its two numbers is odd and the other even. Listing the even partner of 1, 3, 5, …, with a
            minus sign where the walk is on top at the even number, spells the knot. C. H. Dowker and Morwen Thistlethwaite (Topology and its Applications 16,
            1983) showed that this pins down a prime knot up to mirror image. KnotInfo lists a DT code beside the PD code of every knot in its table.
          </p>
          <p>
            Turning a code back into a picture takes work. A DT code does not say which way each crossing turns in the plane, so the program tries the choices
            until the edges can be arranged on a sphere with the right number of regions (crossings + 2), and many lists of even numbers fail; the smallest
            failures have five crossings. Placing the diagram on the page uses circle packing: the diagram’s regions become a pattern of touching circles, which
            exists and is essentially unique by the Koebe–Andreev–Thurston theorem, and the knot is drawn through their centres.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A knot diagram is a shadow of the knot with over and under marked at each crossing. Every knot has infinitely many diagrams.</li>
          <li>The number of crossings and the writhe depend on the diagram, not only on the knot.</li>
          <li>With an orientation, each crossing is right-handed (+1) or left-handed (−1). Reversing a knot keeps the signs; the mirror image flips them all.</li>
          <li>PD and DT codes spell a diagram as numbers. A PD code fixes the diagram exactly; a DT code fixes a prime knot up to its mirror image.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/reidemeister-moves" className={LINK}>
            Reidemeister Moves
          </Link>{' '}
          for when two diagrams show the same knot,{' '}
          <Link href="/knot-theory/the-knot-table" className={LINK}>
            The Knot Table
          </Link>{' '}
          for the knots these codes come from, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for planar graphs and their faces.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}

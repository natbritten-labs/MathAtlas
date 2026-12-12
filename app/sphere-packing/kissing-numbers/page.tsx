'use client';

import dynamic from 'next/dynamic';
import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { KissingByDimension } from '@/components/SpherePacking/KissingNumbers/KissingByDimension';
import { SlackExplorer } from '@/components/SpherePacking/KissingNumbers/SlackExplorer';

const NewtonGregoryLab = dynamic(
  () =>
    import('@/components/SpherePacking/KissingNumbers/NewtonGregoryLab').then(
      (m) => m.NewtonGregoryLab
    ),
  { ssr: false }
);
const TwentyFourCell = dynamic(
  () =>
    import('@/components/SpherePacking/KissingNumbers/TwentyFourCell').then(
      (m) => m.TwentyFourCell
    ),
  { ssr: false }
);

export default function KissingNumbersPage() {
  return (
    <SpherePackingPageLayout slug="kissing-numbers">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Newton Said Twelve. Gregory Said Thirteen.
        </h2>
        <p className="text-foreground/80">
          How many identical balls can touch one ball at once? In 1694 Newton said twelve
          and Gregory said thirteen, and nobody could prove who was right for 259 years.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Slack You Can See
        </h2>
        <p className="text-foreground/80 mb-4">
          Shake the twelve neighbours and watch the bare surface slosh around without ever
          opening a hole big enough. Switch to the icosahedron, then press <strong>Try to
          add a 13th</strong>.
        </p>
        <NewtonGregoryLab />
        <DeepDive title="The Slack You Can See" accentColor="violet">
          <p>
            In May 1694, Isaac Newton and the astronomer David Gregory sat in
            Cambridge arguing about stars of equal brightness spread around a
            central one, and the conversation turned into a geometry problem that
            would outlive both of them. Take a billiard ball. How many identical
            balls can touch it at once? Newton was certain the answer was{' '}
            <strong>twelve</strong>. Gregory thought a thirteenth could be
            squeezed in. Neither man could prove it, and the question — the{' '}
            <strong>kissing number</strong> of three-dimensional space — stayed
            open for the next 259 years.
          </p>
          <p>
            What makes this worth a fight is that it is genuinely close. Each
            neighbour hides a patch of the central ball spanning 30° in every
            direction — about 6.70% of its surface. Twelve neighbours hide 80.38%
            and leave <strong>19.62% bare</strong>, nearly three times what a
            thirteenth sphere would need. Counting area alone, fourteen spheres
            would fit. The obstruction is not a shortage of room; it is the{' '}
            <em>shape</em> of the room, and that is a far harder thing to reason
            about.
          </p>
          <p>
            Put twelve spheres in the cannonball arrangement — centres at the
            vertices of a <strong>cuboctahedron</strong> — and the whole assembly
            rattles. Every neighbour can slide across the central sphere, and its
            neighbours can shuffle aside to let it pass. In the plane a ring of six
            circles is welded solid; here, nothing is. You can even rotate the
            twelve continuously into the vertices of an{' '}
            <strong>icosahedron</strong>, a motion Buckminster Fuller called the
            jitterbug, and in that position <em>no two neighbours touch each other
            at all</em> — even the closest pair has 3.4° of daylight between them,
            and you still cannot fit another sphere.
          </p>
          <p>
            <strong>Try it:</strong> Shake the arrangement hard and watch the
            amber free area slosh across the central sphere. It always totals
            19.62%, and the largest single empty cap stays stubbornly short of
            the 60° a thirteenth sphere demands — the cannonball
            arrangement&apos;s deepest hole is 45°, and shaking only redistributes
            the shortfall. Then switch to
            the icosahedron: the contact count drops from 24 pairs to zero, the
            spheres float free of one another, and the answer is still twelve.
            Press <strong>Try to add a 13th</strong> and watch where it ends up.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Six Is Obvious and Twelve Is Not
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the dial from the flat picture to the round one and watch the slack jump from
          0% to 19.62%. Press <strong>Try a 13th sphere</strong> to see the cap it needs
          spill over the deepest hole.
        </p>
        <SlackExplorer />
        <DeepDive title="Why Six Is Obvious and Twelve Is Not" accentColor="violet">
          <p>
            Nobody has ever disputed the flat case. Six coins fit around a coin,
            and their contact points cut the rim into six arcs of exactly 60° that
            tile it with <strong>nothing left over</strong>. There is no slack to
            argue about, no configuration to check: 6 × 60° = 360°, and the answer
            falls out of arithmetic. Move up one dimension and the same accounting
            gives 80.38% coverage with a fifth of the surface spare. The gap
            between those two pictures is the entire difficulty — and it is why
            Newton could be right without being able to say why.
          </p>
          <p>
            <strong>Try it:</strong> Turn the dial from the flat picture to the
            round one and watch the slack row jump from 0.00% to 19.62%. The
            right-hand panel is an equal-area map of the central sphere, so the
            amber really is one-fifth of what you are looking at. Press{' '}
            <strong>Try a 13th sphere</strong> to see the red cap it needs sitting
            in the deepest hole the arrangement has — and still spilling over the
            edges. Schütte and van der Waerden finally closed that gap with a
            proof in <strong>1953</strong>.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dimension Four Answers Cleanly: Twenty-Four
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the xw slider moving for a simple turn of the 24-cell, then add the yz
          rotation for a double rotation. Switch on the 24 spheres to see them all touching
          the centre.
        </p>
        <TwentyFourCell />
        <DeepDive title="Dimension Four Answers Cleanly: Twenty-Four" accentColor="violet">
          <p>
            One dimension up, the answer is <strong>24</strong>, and it comes from
            an object with no three-dimensional analogue whatsoever. Take every
            permutation of (±1, ±1, 0, 0): twenty-four points, each √2 from the
            origin, each √2 from its nearest neighbours. Spheres of radius √2⁄2 at
            all of them touch a central sphere and touch their nearest neighbours
            too — unlike dimension three, the arrangement has no slack at all. Those
            points are the minimal vectors of the <strong>D₄ lattice</strong> and
            the vertices of the <strong>24-cell</strong> — the one regular
            polytope that exists in four dimensions and nowhere else, and the only
            regular self-dual polytope whose faces are not simplices.{' '}
            <strong>Oleg Musin</strong> proved in 2003 that 24 cannot be beaten,
            fifty years after the three-dimensional case fell.
          </p>
          <p>
            <strong>Try it:</strong> Set the xw slider moving and leave yz at
            zero for a simple turn, then add the second rotation for a{' '}
            <strong>double rotation</strong> — something no three-dimensional
            object can do, since it needs two independent planes to spin in.
            Vertices swelling toward you are rotating into the fourth dimension,
            not growing. Switch on the 24 spheres to see the kissing
            configuration itself.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Ledger: Six Answers, and a Lot of Shrugging
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover across the dimensions. Exact answers are known in only six of them;
          everywhere else the amber band shows how wide the gap still is.
        </p>
        <KissingByDimension />
        <DeepDive title="The Ledger: Six Answers, and a Lot of Shrugging" accentColor="violet">
          <p>
            Dimensions 8 and 24 are the strange ones. In 1979,{' '}
            <strong>Odlyzko and Sloane</strong> — and independently Levenshtein —
            used linear programming on spherical codes to prove that 240 spheres in
            dimension 8 and 196,560 in dimension 24 are the exact maxima. Those
            proofs landed <em>thirty-seven years before</em> the corresponding
            packing problems were settled, which is backwards from what you would
            expect: the kissing number is a question about one sphere&apos;s
            neighbourhood, and that local rigidity is what makes it tractable. Move
            off those six dimensions and the honest answer stops being a number and
            becomes a range.
          </p>
          <p>
            <strong>Try it:</strong> Hover across the dimensions and watch the
            amber bands open up. Dimension 5 is off by four spheres; dimension 12
            could be anywhere from 841 to 1,355; dimension 19 spans a factor of
            2.6, and its lower end was pushed up as recently as 2026. Every one of
            those bands is a live question.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The kissing number is 6 in the plane, 12 in space and 24 in dimension 4.</li>
          <li>Newton&rsquo;s twelve was proved in 1953, 259 years later.</li>
          <li>Twelve spheres leave 19.62% of the surface bare, but never in one place.</li>
          <li>Exact answers are known in only six dimensions.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}

'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PenroseDeflation } from '@/components/Aperiodic/Penrose/PenroseDeflation';
import { RobinsonHalves } from '@/components/Aperiodic/Penrose/RobinsonHalves';
import { RhombCounts } from '@/components/Aperiodic/Penrose/RhombCounts';
import { FivefoldGeometry } from '@/components/Aperiodic/Penrose/FivefoldGeometry';

export default function PenrosePage() {
  return (
    <AperiodicPageLayout slug="penrose">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          In 1974 Roger Penrose got the number of tiles down to two: a fat
          rhombus and a thin one. Here they are built by deflation, the same
          machinery the hat proof uses.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Deflating
        </h2>
        <p className="text-foreground/80 mb-4">
          Step the deflations up one at a time from zero. Watch the fat-to-thin
          ratio settle towards 1.618 while the fivefold symmetry survives only
          at the centre.
        </p>
        <PenroseDeflation />
        <DeepDive title="Two Tiles, and the Record Stops" accentColor="amber">
          <p>
            Roger Penrose found his tiles in 1974, a decade after Berger&rsquo;s
            20,426. He got the count to six, then to two. There it stayed for
            almost fifty years — nobody found three, or four, or one, and nobody
            proved that one was impossible.
          </p>
          <p>
            The version here is P3: two rhombi with unit sides, a fat one with
            angles 72&deg; and 108&deg; and a thin one with 36&deg; and 144&deg;.
            Both are built here by <em>deflation</em> — replacing each tile with
            smaller ones and rescaling — which is the same machinery the hat proof
            runs on, in a setting where it is much easier to see.
          </p>
        </DeepDive>
        <DeepDive title="Deflating" accentColor="amber">
          <p>
            The rhombi are not the unit of the substitution. Inflate a rhomb by the
            golden ratio and cut the enlarged copy into rhombi of the original size,
            and some of them come out cut in half — so the rule has to be written on
            the halves, and rhombi recovered afterwards by pairing halves across the
            diagonals they were cut on.
          </p>
          <p>
            Step the deflations up one at a time from
            zero. The seed is five fat rhombi round a point — 5 × 72&deg; = 360&deg;
            — or ten thin ones, since 10 × 36&deg; also comes to 360&deg;. Watch
            the fat-to-thin ratio settle towards 1.618 while the fivefold symmetry
            of the seed survives at the centre and dissolves further out.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Mistake That Passes Every Test but One
        </h2>
        <p className="text-foreground/80 mb-4">
          Flip between the correct and reversed labellings and watch where the
          unpaired triangles sit. Correct, they are all on the rim; reversed,
          they reach the centre.
        </p>
        <RobinsonHalves />
        <DeepDive title="A Mistake That Passes Every Test but One" accentColor="amber">
          <p>
            Half a fat rhomb is a <strong>golden gnomon</strong>, sides 1, 1, φ with
            a 108&deg; apex. Half a thin rhomb is a <strong>golden triangle</strong>,
            sides 1, 1, 1/φ with a 36&deg; apex. Together they are the two Robinson
            triangles, and everything about the Penrose substitution is a statement
            about them.
          </p>
          <p>
            They carry a handedness, and the deflation depends on it — the rule cuts
            a particular leg, and which leg that is depends on which end of the base
            you wrote first. Get it backwards and every local check still passes:
            the children are exact Robinson triangles at exactly 1/φ the size, the
            areas add up, the edge directions are the usual ten. Only one thing
            fails, and it is the thing that matters.
          </p>
          <p>
            Flip between the two labellings. Correct, 50
            of the 1,440 triangles are unpaired, and every one is on the rim —
            the inner half of the patch holds none at all, and their partners
            simply lie outside. Reversed, 180 are unpaired and 75 of those are in
            the inner half, the innermost practically at the centre. The count is
            the weaker signal; where they are is the decisive one, and neither is
            visible in a picture at the wrong zoom.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Counting to the Golden Ratio
        </h2>
        <p className="text-foreground/80 mb-4">
          Read down the last column: the ratio of fat to thin rhombi heads to
          the golden ratio.
        </p>
        <RhombCounts />
        <DeepDive title="Counting to the Golden Ratio" accentColor="amber">
          <p>
            A fat rhomb becomes two fat and one thin; a thin one becomes one of
            each. That is the matrix [[2, 1], [1, 1]] — trace 3, determinant 1, so
            its eigenvalues are (3 ± √5)/2 and the larger is φ². The number of tiles
            multiplies by φ² each step and the two kinds settle into the ratio φ.
          </p>
          <p>
            Read down the last column. This is the same
            argument that finishes the{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              hat
            </Link>{' '}
            off: the proportion of the two tiles is irrational, and a tiling made
            by repeating a finite patch would have to make it a fraction.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fivefold Symmetry Where It Should Not Be
        </h2>
        <p className="text-foreground/80 mb-4">
          Grow the patch and watch the direction count stay at five, however
          many tiles there are.
        </p>
        <FivefoldGeometry />
        <DeepDive title="Fivefold Symmetry Where It Should Not Be" accentColor="amber">
          <p>
            A crystal cannot have fivefold symmetry. Regular pentagons do not tile
            the plane, and the classification of the wallpaper groups allows rotations
            of order 2, 3, 4 and 6 and nothing else. Yet in 1982 Dan Shechtman
            photographed a diffraction pattern with tenfold symmetry from an
            aluminium-manganese alloy, and was told for two years that he was wrong.
            He got the Nobel Prize in 2011.
          </p>
          <p>
            A Penrose patch shows how both things can be true. It has no fivefold
            rotational symmetry as a tiling, but every edge in it runs in one of ten
            directions 36&deg; apart, and that is what a diffraction pattern sees.
          </p>
          <p>
            Grow the patch. The direction count stays at
            five however large it gets — thousands of tiles, five directions. And
            no vertex ever totals more than 360&deg;, which is the arithmetic form
            of &ldquo;nothing overlaps&rdquo;.{' '}
            <Link
              href="/aperiodic/cut-and-project"
              className="text-module hover:underline"
            >
              The next page
            </Link>{' '}
            explains where the five directions come from: they are the shadow of a
            lattice in five dimensions.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Two tiles was the record from 1974 until 2023.</li>
          <li>The substitution works on half-rhombi, the two Robinson triangles.</li>
          <li>Fat to thin tends to &phi;, an irrational ratio no repeating tiling allows.</li>
          <li>Every edge runs in one of five directions, the order a crystal cannot have.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

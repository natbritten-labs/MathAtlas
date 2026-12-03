'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FibonacciStrip } from '@/components/Aperiodic/CutAndProject/FibonacciStrip';
import { TwoRoutesOneWord } from '@/components/Aperiodic/CutAndProject/TwoRoutesOneWord';
import { ComplexityProof } from '@/components/Aperiodic/CutAndProject/ComplexityProof';
import { PentagridDemo } from '@/components/Aperiodic/CutAndProject/PentagridDemo';

export default function CutAndProjectPage() {
  return (
    <AperiodicPageLayout slug="cut-and-project">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          Take a perfectly periodic lattice, slice it at an irrational angle,
          and project the nearby points down. The shadow never repeats, and the
          reason fits in one sentence.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Dimension Out of Two
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the accepted points form a staircase that steps right or up,
          never both, giving two lengths in the ratio &phi;. Then switch the
          slope to 1/2 and watch the word fall into an obvious repeat.
        </p>
        <FibonacciStrip />
        <DeepDive title="Aperiodic Order as a Shadow" accentColor="amber">
          <p>
            There is a second way to make a pattern that never repeats, and it does
            not involve substitution, matching rules, or any cleverness about
            shapes. Take a lattice — perfectly periodic. Take a line, or a plane,
            through it at an irrational angle. Keep the lattice points near it and
            project them down.
          </p>
          <p>
            Nothing in that recipe is aperiodic. The shadow is, and the reason is a
            single sentence: a repeat in the shadow would need the irrational slope
            to be rational.
          </p>
        </DeepDive>
        <DeepDive title="One Dimension Out of Two" accentColor="amber">
          <p>
            Start small enough to see the whole thing. The lattice is the integer
            grid, the line has slope 1/φ, and the strip around it is exactly one
            unit cell wide in the perpendicular direction — the width that makes the
            projection a genuine tiling of the line rather than something with gaps
            or overlaps.
          </p>
          <p>
            The accepted points form a staircase, and
            because the strip is exactly one cell wide, the staircase steps right
            or up but never both. So the projection is a sequence of two lengths,
            in the ratio φ. Then switch the slope to 1/2 and watch the word fall
            into an obvious repeat — that one change is the whole difference.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Same Word, from Substitution
        </h2>
        <p className="text-foreground/80 mb-4">
          Push the rewrites up (L becomes LS, S becomes L) and watch the two
          words stay green, letter for letter. The ratio of long to short
          marches to &phi;.
        </p>
        <TwoRoutesOneWord />
        <DeepDive title="The Same Word, from Substitution" accentColor="amber">
          <p>
            The sequence that falls out of the strip has another description with
            no geometry in it at all: start with L, and repeatedly rewrite every L
            as LS and every S as L. That is a{' '}
            <Link
              href="/aperiodic/substitution"
              className="text-module hover:underline"
            >
              substitution
            </Link>
            , in one dimension, on two letters.
          </p>
          <p>
            The two constructions agree, letter for letter. That is the bridge
            between the two halves of this subject — slicing a periodic thing and
            substituting forever are two descriptions of one object.
          </p>
          <p>
            Push the rewrites up and watch the words stay
            green all the way along. The letter counts are consecutive Fibonacci
            numbers, so the ratio of long to short marches to φ — the same φ as
            the slope, arrived at without ever drawing a line.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Proof That Fits in One Line
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the count of distinct blocks of each length grow without bound.
          Then switch to a rational slope: the count climbs, stops dead, and a
          period appears.
        </p>
        <ComplexityProof />
        <DeepDive title="A Proof That Fits in One Line" accentColor="amber">
          <p>
            Count the distinct blocks of each length appearing in the sequence. A
            word with period <em>p</em> can contain at most <em>p</em> distinct
            blocks of any given length — past <em>p</em> positions you are seeing
            the same blocks come round again. So a word whose block count grows
            without bound has no period, and not even an eventual one.
          </p>
          <p>
            The Fibonacci word has exactly <strong>n + 1</strong> blocks of length
            n. Words with that complexity are called <em>Sturmian</em>, and n + 1 is
            the smallest a non-periodic word can manage — these are the
            one-dimensional quasicrystals, and there is nothing between them and
            periodicity.
          </p>
          <p>
            Switch to a rational slope. The block count
            climbs for a while and then stops dead, and a period appears. This is
            the same shape of argument as the hat proof — find something a
            periodic object is forced to keep bounded or rational, and show this
            object does not.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Dimensions Out of Five
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the grid on, find a crossing, then find its rhomb. Grow the patch
          and notice that the tile count runs away while the widest
          perpendicular image does not.
        </p>
        <PentagridDemo />
        <DeepDive title="Two Dimensions Out of Five" accentColor="amber">
          <p>
            Now the real thing. In 1981 N. G. de Bruijn showed that Penrose tilings
            are the dual of a <strong>pentagrid</strong>: five families of parallel
            lines at 72&deg; to each other, with one rhomb per crossing. He also
            showed these are exactly the tilings the five-dimensional cut and
            project produces — which explains where the five edge directions on the{' '}
            <Link
              href="/aperiodic/penrose"
              className="text-module hover:underline"
            >
              previous page
            </Link>{' '}
            come from. They are the shadows of five lattice axes.
          </p>
          <p>
            Turn the grid on and find a crossing, then
            find its rhomb. Grow the patch and watch the widest perpendicular
            image: the tile count runs away and that radius does not. Staying
            inside a bounded window is the definition of a cut-and-project set,
            and it is being measured here on a construction that never mentions
            five dimensions.
          </p>
        </DeepDive>
        <DeepDive title="What This Buys, and What It Does Not" accentColor="amber">
          <p>
            Cut and project explains why quasicrystals diffract. A diffraction
            pattern is a Fourier transform, and the transform of a slice of a
            lattice is a projection of the reciprocal lattice — sharp spots, in
            impossible symmetries. That is what Shechtman photographed in 1982. What
            the method does not do is produce a <em>tile</em>: it makes point sets
            and tilings, not shapes with a rule attached. The einstein problem is
            about a shape, and the next pages go back to that.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Slicing a lattice at an irrational angle gives a shadow that never repeats.</li>
          <li>Slicing and substituting produce the same Fibonacci word.</li>
          <li>Unbounded block counts rule out every period at once.</li>
          <li>Penrose tilings are the shadow of a five-dimensional lattice.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

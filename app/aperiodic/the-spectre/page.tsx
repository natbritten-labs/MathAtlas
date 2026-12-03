'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MirrorNecessity } from '@/components/Aperiodic/TheSpectre/MirrorNecessity';
import { SpectreSkeleton } from '@/components/Aperiodic/TheSpectre/SpectreSkeleton';
import { CurvedEdges } from '@/components/Aperiodic/TheSpectre/CurvedEdges';
import { ChiralityLedger } from '@/components/Aperiodic/TheSpectre/ChiralityLedger';

export default function TheSpectrePage() {
  return (
    <AperiodicPageLayout slug="the-spectre">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          The hat needs its mirror image. Two months later its discoverers found
          the spectre, a curved-edge tile that never does.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hat Really Cannot Avoid Them
        </h2>
        <p className="text-foreground/80 mb-4">
          Try all four seeds. Past the first generation every patch contains H
          tiles, the only ones holding a reflected hat.
        </p>
        <MirrorNecessity />
        <DeepDive title="One Objection Left" accentColor="amber">
          <p>
            The hat answered the einstein problem in March 2023, and almost
            immediately somebody pointed at the reflections. A hat tiling uses both
            the tile and its mirror image. If you are cutting shapes out of paper
            that is one shape, since you can turn a piece over. If you are cutting
            them out of something with a front and a back — or thinking of the tile
            as a physical object — it is arguably two.
          </p>
          <p>
            Nobody thought this was a serious flaw. Everybody wanted it gone
            anyway. In May 2023, two months later, the same four authors published
            a tile that never needs its reflection at all.
          </p>
        </DeepDive>
        <DeepDive title="The Hat Really Cannot Avoid Them" accentColor="amber">
          <p>
            First, the objection is about something real. H is the only one of the
            four clusters containing a reflected hat, so &ldquo;can a hat tiling
            avoid reflections&rdquo; becomes &ldquo;can a patch avoid H&rdquo;, and
            that is a count anyone can run.
          </p>
          <p>
            Try all four seeds. Past the first
            generation, every patch contains H tiles, and the share settles on
            exactly one third. Reflected hats are forced at a density of one in
            φ⁴ + 1 — about 12.7% — which is also, incidentally, a second{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              proof of aperiodicity
            </Link>
            , since that density is irrational.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where the Spectre Starts
        </h2>
        <p className="text-foreground/80 mb-4">
          Move between the three named members. The vertex count and angles
          never change; only the area does.
        </p>
        <SpectreSkeleton />
        <DeepDive title="Where the Spectre Starts" accentColor="amber">
          <p>
            The hat is not an isolated shape but one point on a continuous path of
            thirteen-sided polygons, all with the same angles, differing only in the
            lengths of two classes of edge. Walk to the point where the two classes
            have <em>equal</em> length and you reach <strong>Tile(1, 1)</strong>:
            twelve edges of length 1 and one of length 2, which is fourteen unit
            lengths in all. Split that double edge at its midpoint and you have the
            equilateral fourteen-gon the shape is usually drawn as, with a straight
            angle at the new vertex. This is what the second paper is built on.
          </p>
          <p>
            Move between the three named members. The
            vertex count never changes, the angles never change, and the area runs
            8&radic;3 for the hat, 3&radic;3 + 3 for Tile(1, 1), 10&radic;3 for
            the turtle. Note the honest warning under the panel: with straight
            edges this shape is <em>not</em> the spectre — it also admits
            periodic tilings.
          </p>
        </DeepDive>
        <DeepDive title="What This Module Does Not Contain" accentColor="amber">
          <p>
            Worth saying plainly. The curved spectre is not implemented here. The
            function called <code className="font-mono text-sm">spectreSkeleton()</code>{' '}
            returns Tile(1, 1) with straight edges, its docstring says so, and its
            tests say so. Nothing in this module claims that any member of the
            family tiles the plane, aperiodically or otherwise — the tilings you
            have been looking at throughout are of the H, T, P and F clusters, which
            is a different and fully verified construction. What{' '}
            <Link
              href="/aperiodic/the-family"
              className="text-module hover:underline"
            >
              the last page
            </Link>{' '}
            does have is the family itself, and the reason it exists.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Curves Do
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn on the reflected decoration. An S-curve fits its own reversal,
          but reflecting it bulges every curve the other way.
        </p>
        <CurvedEdges />
        <DeepDive title="What the Curves Do" accentColor="amber">
          <p>
            Tile(1, 1) with straight edges admits periodic tilings. The spectre is
            that shape with its edges replaced by curves, chosen so that a copy and
            its mirror image can never both appear. Equal edge lengths are what make
            this possible: all fourteen edges can carry the same curve, because they
            are all the same length.
          </p>
          <p>
            The paper&rsquo;s particular curves are not derived anywhere in this
            module, so the panel below uses an S-curve of our own to show the
            mechanism instead. Everything it claims about that S-curve is computed.
          </p>
          <p>
            An edge is walked in opposite directions by
            the two tiles that share it, so its curve must look the same either
            way round — an S does, by half-turn symmetry about the midpoint. Turn
            on the reflected decoration and see why the same S excludes the
            mirror: reflecting bulges every curve the other way, so a reflected
            copy fits other reflected copies and nothing else.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Not by Being Symmetric
        </h2>
        <p className="text-foreground/80 mb-4">
          Read the last column: every member of the family is chiral, Tile(1, 1)
          included.
        </p>
        <ChiralityLedger />
        <DeepDive title="Not by Being Symmetric" accentColor="amber">
          <p>
            It would be natural to guess that the spectre works by being its own
            mirror image, so that the question of reflections stops arising. It does
            not. Every member of the family is chiral, Tile(1, 1) exactly as much as
            the hat, and equalising the edge lengths buys no symmetry whatever.
          </p>
          <p>
            Read the last column. The spectre&rsquo;s
            trick runs the other way from the natural guess — instead of making
            reflections harmless, the curves make them unusable. That is what
            &ldquo;chiral aperiodic monotile&rdquo; means in the title of the
            paper: not a tile that lacks handedness, but a tiling that uses only
            one of them.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every hat tiling uses reflected hats.</li>
          <li>The spectre starts from Tile(1, 1), where all edges have equal length.</li>
          <li>Curved edges make reflected copies unable to fit unreflected ones.</li>
          <li>The spectre works by making reflections unusable, not by being symmetric.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

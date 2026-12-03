'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PeriodicTilings } from '@/components/Aperiodic/TilingThePlane/PeriodicTilings';
import { CoverageCheck } from '@/components/Aperiodic/TilingThePlane/CoverageCheck';
import { PeriodHunt } from '@/components/Aperiodic/TilingThePlane/PeriodHunt';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function TilingThePlanePage() {
  return (
    <AperiodicPageLayout slug="tiling-the-plane">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          A tiling covers the plane with no gaps and no overlaps. Almost every
          tiling you have seen repeats; this page pins down what repeating
          means, and shows one that never does.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Repeating Means
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the outlined copy and watch the distance to the nearest period:
          it hits zero only at the lattice points. Then switch to the triangles
          and notice that no slide swaps the two in a cell.
        </p>
        <PeriodicTilings />
        <DeepDive title="Two Rules, and Everything Else Is Allowed" accentColor="amber">
          <p>
            A <strong>tiling</strong> of the plane is a family of shapes that
            covers every point and overlaps nowhere. That is the whole definition.
            The shapes may be rotated, reflected, repeated or not; there is no
            requirement that the arrangement be tidy, and no requirement that it
            repeat.
          </p>
          <p>
            In practice almost every tiling anyone draws does repeat, because
            repeating is how you get an infinite object out of a finite instruction.
            This page is about what repeating means precisely, and about a tiling
            that declines to.
          </p>
        </DeepDive>
        <DeepDive title="What Repeating Means" accentColor="amber">
          <p>
            A tiling is <strong>periodic</strong> if some translation — a slide,
            with no turning and no flipping — carries the whole thing exactly onto
            itself. The slides that work are never isolated: if <em>u</em> and{' '}
            <em>v</em> both work then so does any whole-number combination of them,
            so the periods of a tiling form a lattice.
          </p>
          <p>
            Slide the copy around and watch the distance
            to the nearest genuine period. It hits zero only at the lattice
            points, and between them the outlined copy is visibly out of step.
            Switch to the triangles: the two triangles in a cell point opposite
            ways, so no translation swaps them — only a half turn does, and a
            half turn is not a period.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Covering Everything, Overlapping Nothing
        </h2>
        <p className="text-foreground/80 mb-4">
          Grow the patch and watch the two area columns, one summed tile by tile
          and one from the boundary alone. They agree exactly at every size, so
          nothing overlaps and nothing is missing.
        </p>
        <CoverageCheck />
        <DeepDive title="Covering Everything, Overlapping Nothing" accentColor="amber">
          <p>
            Before asking whether a tiling repeats it is worth being able to check
            that it is a tiling at all, and by eye that is surprisingly hard —
            a hairline gap and a hairline overlap look identical at any zoom you
            are likely to try.
          </p>
          <p>
            The patch below is checked by arithmetic instead. Every tile in this
            module sits on a triangular lattice with integer coordinates, so its
            area is an exact integer count of unit triangles. Add those up. Then,
            separately, trace the outside boundary by cancelling every edge that two
            tiles walk in opposite directions, and measure the area it encloses. An
            overlap or a gap would make the two disagree.
          </p>
          <p>
            Grow the patch and watch the two area
            columns stay locked together. They are computed by completely
            different routes — one per tile, one from the boundary alone — and
            they agree at every size, on the nose, with no tolerance permitted.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hunting for a Period That Is Not There
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the patch, or press <em>find the best one</em>. Green tiles land
          on a matching tile and red ones do not &mdash; and something is always
          left over.
        </p>
        <PeriodHunt />
        <DeepDive title="Hunting for a Period That Is Not There" accentColor="amber">
          <p>
            Here is the same kind of patch, and the question of the whole module:
            is there a translation carrying it onto itself? Slide it and count. A
            tile is green when it lands on a tile of the same shape in the same
            orientation, and red when it does not.
          </p>
          <p>
            Press <em>find the best one</em>. It gets a
            long way — this tiling is stuffed with repetition, and any finite
            arrangement you find in it turns up again and again. But something is
            always left over, and a search on a finite patch can never rule out a
            period that shows up further out. That gap in the argument is exactly
            what{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              the hierarchy
            </Link>{' '}
            closes.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Instrument
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to pan, scroll or pinch to zoom, and look for a patch you
          recognise. You will find it again elsewhere, but never with the same
          surroundings.
        </p>
        <TilingCanvas
          storageKey="mathatlas.aperiodic.instrument.v1"
          capabilities={{
            pan: true,
            zoom: true,
            seed: false,
            generations: false,
            hierarchyLevel: false,
            colouring: ['type'],
            overlays: false,
            inspect: false,
          }}
          defaults={{ generations: 4, colourMode: 'type', seed: 'H' }}
          showStats={false}
          caption="Drag to pan, scroll or pinch to zoom. The colours are the four cluster shapes the tiling is built from — the next page explains where they come from."
        />
        <DeepDive title="The Instrument" accentColor="amber">
          <p>
            One canvas runs through this whole module, and it gains a control on
            every page as the ideas that justify the control arrive. Right now it
            does two things: it pans and it zooms. That is enough to make the point
            it is here to make — look as far as you like, at any scale you like,
            and the pattern never settles into a repeat.
          </p>
          <p>
            Zoom into a corner and look for a patch you
            recognise. You will find it again elsewhere — that much is guaranteed.
            What you will not find is the same arrangement continuing in the same
            way, because the surroundings of a repeated patch differ every time.
          </p>
        </DeepDive>
        <DeepDive title="The Question That Took Sixty Years" accentColor="amber">
          <p>
            A set of shapes is called <strong>aperiodic</strong> when it tiles the
            plane and <em>every</em> tiling it admits fails to be periodic. That is
            a strong condition: it is not enough to arrange the tiles badly, the
            tiles have to make good arrangement impossible. In 1961 Hao Wang
            conjectured no such set existed. Three years later his student Robert
            Berger found one — with 20,426 tiles. The rest of this module is the
            story of that number coming down, and of what happened when it reached
            one.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A tiling covers everything and overlaps nothing.</li>
          <li>Periodic means some slide carries the whole tiling onto itself.</li>
          <li>The hat tiling repeats every finite patch, yet has no period.</li>
          <li>An aperiodic tile set admits no periodic tiling at all.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

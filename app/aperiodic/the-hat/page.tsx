'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { KiteGridDemo } from '@/components/Aperiodic/TheHat/KiteGridDemo';
import { PolykiteBuilder } from '@/components/Aperiodic/TheHat/PolykiteBuilder';
import { HatAnatomy } from '@/components/Aperiodic/TheHat/HatAnatomy';
import { HatMirror } from '@/components/Aperiodic/TheHat/HatMirror';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function TheHatPage() {
  return (
    <AperiodicPageLayout slug="the-hat">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          In November 2022 David Smith cut a thirteen-sided shape out of
          cardboard and could not make it repeat. Here is that shape, built from
          a grid of kites.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Grid It Is Cut From
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the three layers. On the last, notice that the
          hat&rsquo;s eight kites span three hexagons.
        </p>
        <KiteGridDemo />
        <DeepDive title="A Retired Print Technician and Some Cardboard" accentColor="amber">
          <p>
            In November 2022 David Smith, an amateur working at his kitchen table
            in Yorkshire, cut out copies of a thirteen-sided shape and found he
            could not make them repeat. He had no proof, and he was not a
            mathematician. He emailed Craig Kaplan. By March 2023 Smith, Joseph
            Samuel Myers, Kaplan and Chaim Goodman-Strauss had a proof, and the
            question that had been open since 1961 was closed.
          </p>
          <p>
            The shape is not exotic. It is eight copies of one quadrilateral glued
            together, and that quadrilateral is what you get by cutting a hexagon
            into six pieces. Everything on this page is built from that grid, in
            exact integer coordinates, so that each claim about the tile can be
            computed rather than asserted.
          </p>
        </DeepDive>
        <DeepDive title="The Grid It Is Cut From" accentColor="amber">
          <p>
            Take a hexagonal tiling and draw, in every hexagon, the three lines
            through opposite edge midpoints. Each hexagon falls into six{' '}
            <strong>kites</strong> with angles 60&deg;, 90&deg;, 120&deg;, 90&deg;
            — the hexagon centre, an edge midpoint, a hexagon vertex, the next edge
            midpoint. The result is a tiling in its own right, the Laves tiling
            [3.4.6.4], and a shape made of these kites is called a{' '}
            <em>polykite</em>.
          </p>
          <p>
            Step through the three layers. On the last
            one, note that the eight highlighted kites do not sit inside a single
            hexagon: the hat spans three of them, and is not centred on any.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cut Your Own
        </h2>
        <p className="text-foreground/80 mb-4">
          Click kites to build a shape; the panel reports its sides, holes and
          whether it is the hat. Try building the hat from memory.
        </p>
        <PolykiteBuilder />
        <DeepDive title="Cut Your Own" accentColor="amber">
          <p>
            Here is the search Smith was doing, with the scissors replaced by a
            mouse. Choose kites and the panel below reports what you have made: how
            many kites, whether it is one connected piece, whether it encloses a
            hole, how many sides its boundary has after collinear edges merge, and
            whether it is the hat.
          </p>
          <p>
            The verdict is not a picture comparison. Every edge of a polykite runs
            at a multiple of 30&deg; and has a squared length that is an exact
            integer, so two shapes can be compared by their edge sequences with no
            tolerance anywhere — and the comparison distinguishes a shape from its
            mirror image, which will matter in a moment.
          </p>
          <p>
            Clear the board and try to build the hat
            from memory. Then consider that there are <strong>871</strong>{' '}
            distinct eight-kite shapes — counted up to rotation, reflection and
            position, by growing them one kite at a time — and that exactly one
            of them does what this one does.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Thirteen Sides, Three Lengths
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between lengths, angles and kites. Every angle is a multiple of
          30&deg; and four are reflex; the area is exactly eight kites.
        </p>
        <HatAnatomy />
        <DeepDive title="Thirteen Sides, Three Lengths" accentColor="amber">
          <p>
            Eight quadrilaterals glued edge to edge would normally leave more than
            thirteen sides on the outside. The hat has thirteen because one pair of
            kite edges ends up collinear and merges into a single side of length 2.
            The other twelve sides come in two classes: six of length 1 and six of
            length &radic;3, the kite&rsquo;s two edge lengths.
          </p>
          <p>
            Switch to the angles. Every one is a
            multiple of 30&deg;, and four of them exceed 180&deg; — the hat is
            emphatically not convex, and the notches are what let it interlock in
            so many different ways. Then switch to the kites and check the area:
            exactly eight, with no rounding, because the area is a shoelace sum
            over integer coordinates.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          It Needs Its Own Reflection
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the turn and starting edge against the mirror image; the match
          count never reaches thirteen. Switch to &ldquo;compare with
          itself&rdquo; to find the alignment that does.
        </p>
        <HatMirror />
        <DeepDive title="It Needs Its Own Reflection" accentColor="amber">
          <p>
            The hat is <strong>chiral</strong>: no rotation carries it onto its
            mirror image. That is easy to say and easy to get wrong by eye, so the
            demo below settles it by exhaustion. There are twelve directions a
            polykite edge can take and thirteen edges to start the comparison from,
            which is 156 ways to line the two shapes up. Every one leaves at least
            one edge disagreeing.
          </p>
          <p>
            This matters because a tiling of hats is forced to use both
            handednesses. The reflected copies are not an artefact of how someone
            drew the picture; they are unavoidable, and{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              the next page
            </Link>{' '}
            works out exactly how rare they are.
          </p>
          <p>
            Sweep the turn and the starting edge against
            the mirror and watch the count stall short of thirteen. Then switch
            to &ldquo;compare with itself&rdquo; and find the alignment that
            reaches thirteen — which is how you know the test is capable of
            saying yes.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Tiling Actually Looks Like
        </h2>
        <p className="text-foreground/80 mb-4">
          Colour by metatile and notice how rare T is. Then click a tile and
          read its chain of supertiles.
        </p>
        <TilingCanvas
          storageKey="mathatlas.aperiodic.instrument.v1"
          capabilities={{
            pan: true,
            zoom: true,
            seed: true,
            generations: true,
            hierarchyLevel: true,
            colouring: ['type', 'hierarchy', 'orientation', 'flat'],
            overlays: ['supertiles'],
            inspect: true,
          }}
          defaults={{ generations: 4, colourMode: 'type' }}
          caption="Click a tile to see the supertiles it belongs to. Drag to pan, scroll or pinch to zoom."
        />
        <DeepDive title="What the Tiling Actually Looks Like" accentColor="amber">
          <p>
            Hats themselves do not obey a substitution rule. The proof groups them
            into four clusters — called H, T, P and F — which do, and it is those
            clusters the instrument draws. An H holds four hats, a T one, and a P
            and an F two each; every hat in the plane belongs to one of them.
          </p>
          <p>
            Click any tile and the instrument names the chain of supertiles it
            belongs to, level by level, all the way out to the seed. That chain is
            unique, it exists for every tile, and it is the whole argument — which
            is the subject of the next page.
          </p>
          <p>
            Colour by metatile and note how much rarer T
            is than the rest. Then click a tile near the middle and read its
            chain: a P inside an F inside an H, and so on outward. Every tile has
            one, and no two tiles at the same position have different ones.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The hat is eight kites cut from a hexagon grid.</li>
          <li>It has thirteen sides in three lengths, all angles multiples of 30&deg;.</li>
          <li>It is chiral, so a hat tiling must use its mirror image.</li>
          <li>Smith found it with cardboard in November 2022.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

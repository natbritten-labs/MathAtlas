'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { WangTileDemo } from '@/components/Aperiodic/MatchingRules/WangTileDemo';
import { EdgeLabelAtlas } from '@/components/Aperiodic/MatchingRules/EdgeLabelAtlas';
import { EdgeMatchCensus } from '@/components/Aperiodic/MatchingRules/EdgeMatchCensus';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function MatchingRulesPage() {
  return (
    <AperiodicPageLayout slug="matching-rules">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          Mark the edges of a tile and allow only matching marks to meet. That
          one rule can force a pattern, forbid one, or make a region impossible
          to fill.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Squares with Coloured Sides
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the three sets. The forced set has no choices, the loose set
          has one per row, and the impossible set fills a two-by-two box and
          then fails.
        </p>
        <WangTileDemo />
        <DeepDive title="Making the Shapes Obey" accentColor="amber">
          <p>
            A shape on its own is a weak instrument. Two squares fit together in
            more ways than anyone wants to enumerate, and most of those ways lead to
            a boring repeating pattern. A <strong>matching rule</strong> narrows the
            options: mark the edges, and declare that two tiles may meet only along
            edges bearing the same mark.
          </p>
          <p>
            This is the device that made the first aperiodic sets possible, and it
            is still how the hat proof works underneath. The decorations do not
            change the shapes; they change which arrangements count.
          </p>
        </DeepDive>
        <DeepDive title="Squares with Coloured Sides" accentColor="amber">
          <p>
            The cleanest version is Hao Wang&rsquo;s, from 1961: unit squares with a
            colour on each side, placed without rotating or reflecting, meeting only
            along sides of matching colour. Wang conjectured that any set of these
            able to tile the plane could also tile it periodically — and observed
            that if that were true, there would be an algorithm deciding whether a
            given set tiles at all.
          </p>
          <p>
            His student Robert Berger disproved it in 1964, with a set of{' '}
            <strong>20,426</strong> tiles, and in doing so proved the tiling problem
            undecidable. The three sets below are far smaller and far tamer, but
            they show what colours on the sides can do: force everything, decide
            almost nothing, or make a region impossible outright.
          </p>
          <p>
            Compare the three. The forced set has exactly
            two fillings of any box — pick the top-left tile and the rest follows,
            with no backtracking at all. The loose set has one free choice per row.
            The impossible set fits a two-by-two box in exactly one way and then
            fails, and the search has to back out to discover it. That last
            behaviour, scaled up enormously, is Berger&rsquo;s proof.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hat Paper&rsquo;s Five Classes
        </h2>
        <p className="text-foreground/80 mb-4">
          Look at where the vertices sit on H: three lie in a row along one
          straight side, split into separately labelled edges.
        </p>
        <EdgeLabelAtlas />
        <DeepDive title="The Hat Paper&rsquo;s Five Classes" accentColor="amber">
          <p>
            The same idea runs underneath the hat. The four clusters carry edges in
            five classes — A, B, X, F and L — and the paper draws them in five
            colours. They matter for a reason that is easy to miss: the sequence of
            labels round a cluster is what identifies which corner of a{' '}
            <em>supertile</em> plays the part of which vertex of the cluster it
            stands in for.
          </p>
          <p>
            Look at where the vertices sit on H. Three of
            them lie in a row along what is visually one straight side, because
            the paper splits that side into separately labelled edges. Those
            splits are not cosmetic — deleting them would destroy the
            correspondence that lets the{' '}
            <Link
              href="/aperiodic/substitution"
              className="text-module hover:underline"
            >
              substitution
            </Link>{' '}
            iterate.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Checking That They Really Match
        </h2>
        <p className="text-foreground/80 mb-4">
          Push the size up and change the seed. Only five pairings ever appear,
          each label meeting its own kind, and the mismatch count stays at zero.
        </p>
        <EdgeMatchCensus />
        <DeepDive title="Checking That They Really Match" accentColor="amber">
          <p>
            Calling a decoration a matching rule is a claim, and it is checkable.
            Take a patch, break every tile&rsquo;s boundary into unit lattice steps,
            and for every step with a tile on both sides, look at the two labels
            that meet. If they are only decoration, the pairings will be varied. If
            they are a rule, a label will meet nothing but its own kind.
          </p>
          <p>
            Push the size up and change the seed. There
            are five pairings, never more, and they are A–A, B–B, X–X, F–F and
            L–L. The mismatch count stays at zero across every patch — thousands
            of shared segments, with no exceptions and no tolerance involved.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Seeing the Rule in the Tiling
        </h2>
        <p className="text-foreground/80 mb-4">
          Colour the tiles flat, turn the labels on, and zoom right in. Where
          two tiles meet you see a single colour, because both sides agree.
        </p>
        <TilingCanvas
          storageKey="mathatlas.aperiodic.instrument.v1"
          capabilities={{
            pan: true,
            zoom: true,
            seed: true,
            generations: true,
            hierarchyLevel: true,
            colouring: ['type', 'hierarchy', 'flat'],
            overlays: ['matchingRules', 'supertiles'],
            inspect: false,
          }}
          defaults={{ generations: 3, colourMode: 'flat', overlays: { supertiles: false, matchingRules: true, corners: false } }}
          caption="Turn on the edge labels and zoom in until they appear. Every internal edge shows one colour, not two."
        />
        <DeepDive title="Seeing the Rule in the Tiling" accentColor="amber">
          <p>
            The instrument gains its third capability here: an overlay drawing the
            edge labels in place. It only appears when you are zoomed in far enough
            for the labels to be legible — below that it stands down rather than
            smearing five colours over the whole canvas.
          </p>
          <p>
            Colour the tiles flat and turn the labels on,
            then zoom right in. Where two tiles meet you see a single colour,
            because both sides agree — the census above, one edge at a time.
          </p>
        </DeepDive>
        <DeepDive title="Rules You Can Throw Away" accentColor="amber">
          <p>
            There is a catch that shaped the next sixty years. A matching rule is
            extra information — a marking, an arrow, a colour — and a purist can
            object that the tiles are not really doing the work. The standard
            response is to build the marking into the shape: replace a marked
            straight edge with a bump and a matching notch, so that only the right
            pairs physically fit. That is how the Penrose rhombs became genuine
            shapes rather than decorated ones, and it is why the hat, which needs no
            markings at all, was worth sixty years of looking.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A matching rule says which tile edges may meet.</li>
          <li>Wang tiles are squares with coloured sides; Berger found an aperiodic set of 20,426.</li>
          <li>The hat clusters carry five edge classes: A, B, X, F and L.</li>
          <li>Across every shared edge, the labels match with zero exceptions.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SubstitutionRules } from '@/components/Aperiodic/Substitution/SubstitutionRules';
import { HalfTiles } from '@/components/Aperiodic/Substitution/HalfTiles';
import { NotSimilar } from '@/components/Aperiodic/Substitution/NotSimilar';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function SubstitutionPage() {
  return (
    <AperiodicPageLayout slug="substitution">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          A substitution says what each tile turns into. Apply it again and
          again, and a four-row table grows into an infinite tiling.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Four Rules
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through all four rules and notice that T&prime; takes only four
          pieces where the others take ten or more.
        </p>
        <SubstitutionRules />
        <DeepDive title="Building an Infinite Thing from a Finite Rule" accentColor="amber">
          <p>
            A <strong>substitution</strong> is a recipe saying what each kind of
            tile turns into: a fixed arrangement of tiles of the same kinds. Apply
            it to a single tile and you get a patch. Apply it to that patch and you
            get a bigger one. Keep going and the patch grows past any bound you
            name, and every stage contains every stage before it.
          </p>
          <p>
            Hats do not obey such a rule directly, which is why the proof works with
            four <em>clusters</em> of hats instead — H, T, P and F. This page is
            about the rule those four obey, and about one way of picturing it that
            is wrong.
          </p>
        </DeepDive>
        <DeepDive title="The Four Rules" accentColor="amber">
          <p>
            Each of the four cluster types becomes a larger cluster — its{' '}
            <strong>supertile</strong> — assembled from a fixed list of the four
            kinds. H&prime; takes thirteen pieces, T&prime; takes four, and P&prime;
            and F&prime; take ten and eleven.
          </p>
          <p>
            Step through all four rules. T&prime; is the
            odd one out — four pieces where the others take ten or more, which is
            why a T supertile grows more slowly at first and why T ends up the
            rarest tile in the finished tiling.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tiles That Belong to Two Supertiles
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare P and F. Each is cut corner to corner, with one half going to
          each of two neighbouring supertiles.
        </p>
        <HalfTiles />
        <DeepDive title="Tiles That Belong to Two Supertiles" accentColor="amber">
          <p>
            Some of the pieces in those rules are faded, and the reason is one of
            the places this construction goes wrong if you are not careful. A P or
            an F is <strong>bisected</strong>: cut corner to corner, with one half
            going to each of two neighbouring supertiles. Neither owns the whole
            tile, and the substitution matrix has to count it as a half in each.
          </p>
          <p>
            Compare P and F. The cut runs corner to
            corner in both, so each half&rsquo;s corners are a subsequence of the
            whole tile&rsquo;s — a half is not a new shape, it is a whole tile
            with a note attached. That is what lets two supertiles agree they are
            talking about the same tile instead of each producing their own copy.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Picture That Is Wrong
        </h2>
        <p className="text-foreground/80 mb-4">
          The outlines are scaled to the same size, so similar shapes would sit
          on top of each other. They do not; watch the area ratio climb towards
          6.854 without reaching it.
        </p>
        <NotSimilar />
        <DeepDive title="The Picture That Is Wrong" accentColor="amber">
          <p>
            The usual way to describe a substitution is: blow the tile up by a fixed
            factor, then cut the enlarged copy into tiles of the original size. For
            the Penrose rhombs that is exactly right. Here it is not right at all.
          </p>
          <p>
            An H supertile is <em>combinatorially</em> equivalent to an H: it has
            the same nine corners in the same order, with the same sequence of edge
            labels round the outside. It is not <em>similar</em> to an H — its shape
            is different, and different again at the next level. The area of an H
            supertile is not φ⁴ times the area of an H; it is 5.36 times, and the
            ratio only creeps up to φ⁴ = 6.854 as the levels go by.
          </p>
          <p>
            The outlines are each scaled to the same
            size, so similar shapes would land on top of one another. They do not.
            Watch the area ratio column climb towards 6.854 without ever being it,
            and the T-to-H column settle on an irrational limit — the number that{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              rules out a period
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Turning the Handle
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the generations to 1 and compare with the rules above. Then go to
          5 and turn on the supertile outlines at level 4.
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
            overlays: ['supertiles'],
            inspect: false,
          }}
          defaults={{ generations: 3, colourMode: 'type' }}
          caption="Raise the generations one at a time and watch the same shapes reappear at a larger scale."
        />
        <DeepDive title="Turning the Handle" accentColor="amber">
          <p>
            The instrument now has the control this page earns: a{' '}
            <strong>generations</strong> slider that applies the substitution, and a{' '}
            <strong>seed</strong> choice for which tile to start from. Colouring by
            generation shades the tiles by which supertile they belong to at a
            chosen level, and the outlines draw those supertiles directly.
          </p>
          <p>
            Set the generations to 1 and compare with the
            rule pictures above — it is the same thirteen pieces. Then go to 5 and
            turn on the supertile outlines with the level at 4: the patch is
            thirty-five thousand tiles, and the outlines show it is still just the
            same thirteen-piece rule, applied five times.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A substitution is a finite recipe that grows an infinite tiling.</li>
          <li>Hats have no rule of their own; the H, T, P and F clusters do.</li>
          <li>P and F are split in half between two supertiles.</li>
          <li>Supertiles are not scaled copies of tiles; their shape changes at every level.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

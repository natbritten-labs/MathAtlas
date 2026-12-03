'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RecordTimeline } from '@/components/Aperiodic/EinsteinProblem/RecordTimeline';
import { OneTileIsEasy } from '@/components/Aperiodic/EinsteinProblem/OneTileIsEasy';
import { WhatWouldCount } from '@/components/Aperiodic/EinsteinProblem/WhatWouldCount';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function EinsteinProblemPage() {
  return (
    <AperiodicPageLayout slug="einstein-problem">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          Can one shape tile the plane but never in a repeating pattern? The
          question stayed open from 1961 to 2023, and every attempt produced a
          near miss.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Record
        </h2>
        <p className="text-foreground/80 mb-4">
          Click along the entries to watch the record fall from 20,426 tiles to
          two. Then notice the long flat stretch afterwards.
        </p>
        <RecordTimeline />
        <DeepDive title="One Stone" accentColor="amber">
          <p>
            The name is a pun, not a tribute: <em>ein Stein</em>, one stone. The
            question is whether a single shape can tile the plane while admitting no
            periodic tiling at all — and it stayed open from 1961 to 2023, not
            because nobody cared, but because every route to it kept producing near
            misses.
          </p>
          <p>
            This page is about the sixty-two years in between: how far the record
            fell, where it stuck, and what exactly the near misses were missing.
          </p>
        </DeepDive>
        <DeepDive title="The Record" accentColor="amber">
          <p>
            Twenty thousand four hundred and twenty-six, then a hundred and four,
            then ninety-two, then six, then two. And then nothing, for
            forty-nine years.
          </p>
          <p>
            Click along the entries. The dramatic part
            looks like the fall from 20,426 to 6 in seven years, but the
            interesting part is the flat stretch afterwards. Two tiles was reached
            in 1974 by a route — matching rules, then bumps and notches — that
            simply had nothing more to give.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Tile Is the Easy Half
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the four shapes, including the dart. Each one tiles the
          plane, and the two green arrows show that each tiling repeats.
        </p>
        <OneTileIsEasy />
        <DeepDive title="One Tile Is the Easy Half" accentColor="amber">
          <p>
            It is worth being precise about which half of the problem is hard,
            because a single tile that covers the plane is not rare at all. Every
            triangle tiles the plane. So does <em>every</em> quadrilateral — convex
            or not, symmetric or not, with a construction that never looks at the
            shape.
          </p>
          <p>
            Step through the four shapes, including the
            dart, which has an interior angle over 180&deg;. Each one tiles, and
            each tiling is thoroughly periodic — the two green arrows are exactly
            the periods. The difficulty was never covering the plane. It was
            covering it in a way that cannot be made to repeat.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Four Conditions, Not One
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the two Socolar&ndash;Taylor rows. Each meets three of the
          four conditions and fails a different fourth.
        </p>
        <WhatWouldCount />
        <DeepDive title="Four Conditions, Not One" accentColor="amber">
          <p>
            &ldquo;A single aperiodic tile&rdquo; is four requirements wearing one
            coat, and every near miss failed a different one. The most instructive
            is Joshua Socolar and Joan Taylor&rsquo;s tile of 2010: one connected
            hexagon that genuinely forces aperiodicity, and not an answer, because
            the forcing lives in decorations printed on it. Turn the decorations
            into geometry and the shape falls into disconnected pieces.
          </p>
          <p>
            Compare the two Socolar–Taylor rows. Each
            satisfies three conditions and fails a different fourth, and the
            failures are not the same failure. That is the shape of the last
            thirteen years before 2023: the answer kept being available if you
            were willing to relax one thing, and nobody was.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          And Then Somebody Found One
        </h2>
        <p className="text-foreground/80 mb-4">
          Zoom around and look for a repeat. The colours are the four clusters
          the proof groups hats into.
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
            overlays: ['supertiles', 'matchingRules'],
            inspect: false,
          }}
          defaults={{ generations: 4, colourMode: 'type' }}
          caption="The answer, three pages before the explanation."
        />
        <DeepDive title="And Then Somebody Found One" accentColor="amber">
          <p>
            In November 2022 David Smith, working by hand with cut-out cardboard,
            found a thirteen-sided shape he could not make repeat. It satisfies all
            four conditions. The tiling it makes is below — what you are looking at
            is the four clusters the proof organises hats into, rather than the hats
            themselves.
          </p>
          <p>
            Zoom around and look for a repeat. Then go on
            to{' '}
            <Link
              href="/aperiodic/the-hat"
              className="text-module hover:underline"
            >
              the hat itself
            </Link>
            , which is where the shape comes from, and{' '}
            <Link
              href="/aperiodic/why-it-works"
              className="text-module hover:underline"
            >
              why it never repeats
            </Link>
            , which is where the argument is.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>An einstein is one tile that tiles the plane but never periodically.</li>
          <li>The record fell from 20,426 tiles to two, then stuck for 49 years.</li>
          <li>Covering the plane is easy; every triangle and quadrilateral does it.</li>
          <li>The hat, found in 2022, meets all four conditions.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}

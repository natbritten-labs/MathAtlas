'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductConstruction } from '@/components/RamseyTheory/ManyColours/ProductConstruction';
import { FactorialCeiling } from '@/components/RamseyTheory/ManyColours/FactorialCeiling';
import { TheGap } from '@/components/RamseyTheory/ManyColours/TheGap';
import { WhyManyColoursIsHarder } from '@/components/RamseyTheory/ManyColours/WhyManyColoursIsHarder';

export default function ManyColoursPage() {
  return (
    <RamseyTheoryPageLayout slug="many-colours">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          How Fast Does It Grow?
        </h2>
        <p className="text-foreground/80">
          With k colours, how many vertices force a single-colour triangle? For seventy
          years the answer was somewhere between exponential and factorial.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Buying Vertices with Colours
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Blow up ×5 three times and watch 5 vertices on 2 colours become 625 on 8,
          still with no single-colour triangle. Each level of the matrix is the last one
          zoomed out.
        </p>
        <ProductConstruction />
        <DeepDive title="Buying Vertices with Colours" accentColor="rose">
          <p>
            Write R<sub>k</sub>(3) for the smallest number of vertices that forces a
            monochromatic triangle when the edges are painted in k colours. It is 3,
            then 6, then 17, and after that nobody knows a single value. The
            question that matters is not which number comes next — it is the{' '}
            <strong>shape</strong> of the sequence.
          </p>
          <p>
            Two answers were on the table for seventy years. The constructions said
            the growth might be exponential, something like c<sup>k</sup> for a
            fixed c. The only known ceiling said it might be factorial, roughly
            e·k! — which is k<sup>Θ(k)</sup>, a base that keeps climbing. Between
            c<sup>k</sup> and k<sup>k</sup> is an enormous amount of room, and
            neither side could be closed.
          </p>
          <p>
            Here is the trick that produced every classical lower bound. Take a
            colouring with no monochromatic triangle. Replace each of its vertices
            by a block of five, paint the edges inside each block with two brand new
            colours in the pentagon-and-pentagram pattern, and leave the edges
            between blocks with the colours they already had. The result is five
            times as large, uses two more colours, and{' '}
            <strong>still has no monochromatic triangle</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Press <em>Blow up ×5</em> three times: 5
            vertices on 2 colours becomes 25 on 4, then 125 on 6, then 625 on 8.
            Each step is verified by enumerating every triple — the last one
            checks 40,495,000 of them and finds nothing. Watch the matrix: each
            level is the previous one zoomed out, with a pentagon dropped into
            every cell of the diagonal.
          </p>
          <p>
            Two colours for a factor of five is a rate of √5 ≈ 2.24 vertices per
            colour. Starting from the sixteen-vertex three-colouring of the previous
            lesson does slightly better — sixteen for three colours, a rate of
            2.52 — and mixing the two, or spending a spare colour to double the
            size, is the best anyone ever got out of products. Every one of those
            rates is a <em>constant</em>. That is what makes the lower bound
            exponential and nothing more.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Ceiling Nobody Could Lower
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the base c as high as it goes and watch the exponential lose to the
          factorial anyway. The crossover point tells you when.
        </p>
        <FactorialCeiling />
        <DeepDive title="The Ceiling Nobody Could Lower" accentColor="rose">
          <p>
            The upper bound is embarrassingly simple, which is part of why it has
            never been improved in general. Pick any vertex and sort its edges by
            colour. With enough edges, pigeonhole hands you a large neighbourhood in
            a single colour — and that neighbourhood is either the source of an
            immediate triangle or a smaller copy of the same problem with one fewer
            colour. Unrolled, that gives R<sub>k</sub>(3) ≤ ⌊e·k!⌋ + 1.
          </p>
          <p>
            <strong>Try it:</strong> Slide the base c up as far as it will go and
            watch the exponential lose anyway. The factorial is really
            (k/e)<sup>k</sup>: its base grows with k, so it eventually beats every
            fixed base, and the crossover point tells you exactly when.
          </p>
          <p>
            At three colours the bound is exact — ⌊e·3!⌋ + 1 = 17, and R
            <sub>3</sub>(3) = 17. It is the last time it is right about anything.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Room in Between
        </h2>
        <p className="text-foreground/80 mb-4">
          Set k = 4 and compare the general bounds with what is actually known. Then drag
          k to 20 and read how far apart the two bounds are.
        </p>
        <TheGap />
        <DeepDive title="The Room in Between" accentColor="rose">
          <p>
            Put the two side by side and the state of knowledge before 2026 looks
            like this: a floor rising by a constant factor per colour, a ceiling
            rising by a factor of k per colour, and no argument anywhere that
            favoured either.
          </p>
          <p>
            <strong>Try it:</strong> Set k = 4. The general bounds allow anything
            from 33 to 66, while dedicated constructions and computer searches
            have narrowed the truth to between 51 and 62 — better than either
            general argument, and available only because four colours is still
            small enough to attack directly. Now drag k to 20 and the two general
            bounds are a factor of more than 10<sup>10</sup> apart, with nothing
            in the literature to fill the space.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Colours Do Not Help You
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the colour count k and watch the search space grow, then read the three
          reasons why each extra colour makes the problem harder, not easier.
        </p>
        <WhyManyColoursIsHarder />
        <DeepDive title="Why Colours Do Not Help You" accentColor="rose">
          <p>
            It is tempting to think more colours should make life easier — more
            classes, each of them sparser, each individually further from
            containing a triangle. The opposite happens, for reasons that are worth
            naming.
          </p>
        </DeepDive>
        <DeepDive title="The Question Erdős Attached Money To" accentColor="rose">
          <p>
            Erdős asked whether the k-th root of R<sub>k</sub>(3) settles down to a
            finite limit. If the growth is exponential, it does — the root converges
            to the base. If the growth is k<sup>Θ(k)</sup>, it does not, because the
            root is roughly k/e and simply runs away. He offered $100 for a proof
            that the limit was finite, which tells you which way he was leaning.
            What happened to that question in 2026, and who answered it, is the
            subject of{' '}
            <Link
              href="/ramsey-theory/machine-age"
              className="text-module hover:underline"
            >
              The Machine Age
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Rₖ(3) is 3, 6, 17, and then no value is known.</li>
          <li>Blowing up by five with two new colours gives an exponential lower bound.</li>
          <li>Pigeonhole on one vertex gives the factorial ceiling ⌊e·k!⌋ + 1.</li>
          <li>Whether the growth is exponential or factorial stayed open until 2026.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}

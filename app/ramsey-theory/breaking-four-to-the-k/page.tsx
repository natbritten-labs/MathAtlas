'use client';

import React from 'react';
import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BookAlgorithm } from '@/components/RamseyTheory/BreakingFourK/BookAlgorithm';
import { DiagonalBoundRace } from '@/components/RamseyTheory/BreakingFourK/DiagonalBoundRace';
import { WhyItWasHard } from '@/components/RamseyTheory/BreakingFourK/WhyItWasHard';
import { RatioExplorer } from '@/components/RamseyTheory/BreakingFourK/RatioExplorer';

export default function BreakingFourToTheKPage() {
  return (
    <RamseyTheoryPageLayout slug="breaking-four-to-the-k">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Eighty-Eight Years
        </h2>
        <p className="text-foreground/80">
          For 88 years the upper bound on R(k,k) was stuck at 4ᵏ. In 2023 it finally
          moved, by a fifth of one per cent &mdash; and that was huge news.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Object: A Book
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch the page count shrink at every step. Then drag the red
          fraction to 70% and rebuild: the spine gets much longer from the same 160
          vertices.
        </p>
        <BookAlgorithm />
        <DeepDive title="The Object: A Book" accentColor="rose">
          <p>
            In 1935 Erdős and Szekeres proved that R(k,k) &lt; 4ᵏ. In 1947 Erdős
            proved that R(k,k) &gt; 2<sup>k/2</sup>. Between those two statements sits a
            gap of an exponential factor, and for the next eighty-eight years the{' '}
            <em>base</em> on neither side moved. Not once. People improved the
            polynomial in front — five times, by increasingly clever arguments —
            but the number being raised to the power k stayed at 4 above and √2
            below.
          </p>
          <p>
            In March 2023, <strong>Marcelo Campos</strong>,{' '}
            <strong>Simon Griffiths</strong>, <strong>Robert Morris</strong> and{' '}
            <strong>Julian Sahasrabudhe</strong> posted a paper proving R(k,k) ≤
            (4 − ε)ᵏ, with ε = 2⁻⁷. That is 3.993ᵏ. The improvement is 0.175% of
            the base and it was the biggest news in combinatorics in a decade,
            because what changed was not a bound but a rate.
          </p>
          <p>
            The classical argument builds a monochromatic clique one vertex at a
            time: pick a vertex, keep its red neighbours, repeat. Every step throws
            away roughly half the graph, and the factor of 2 per step is precisely
            where the 4ᵏ comes from. The 2023 proof grows a different object. A{' '}
            <strong>book</strong> is a red clique — the <em>spine</em> — together
            with a set of vertices, the <em>pages</em>, every one of which is
            joined in red to the entire spine. Books are cheaper to grow than
            cliques and they carry more information: the page set remembers how red
            the remaining graph is.
          </p>
          <p>
            <strong>Try it:</strong> Press Play and watch the page count fall by
            roughly the red fraction at every step. Then drag the red fraction to
            70% and rebuild. The spine gets dramatically longer for the same 160
            vertices — which is the whole reason the real algorithm fights so
            hard to keep the density of the remaining graph high.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Nothing Moved for Eighty-Eight Years
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the six rows and watch the right-hand column read 4, 4, 4, 4
          &mdash; and then change. The dots mark where each new bound finally beats the
          1935 one.
        </p>
        <WhyItWasHard />
        <DeepDive title="Why Nothing Moved for Eighty-Eight Years" accentColor="rose">
          <p>
            The 1935 bound is not a clever argument that happened to be hard to
            beat. It is the <em>obvious</em> argument, and every improvement before
            2023 attacked the same quantity in the same place. Thomason in 1988
            removed a power of k. Conlon in 2009 removed more than any power of k.
            Sah in 2020 pushed that method to what looked like its ceiling. Every
            one of those results is a real theorem and every one of them leaves the
            k-th root of the bound converging to exactly 4.
          </p>
          <p>
            <strong>Try it:</strong> Click through the six rows and watch the
            right-hand column. It reads 4, 4, 4, 4 — and then changes. The two
            dots on the chart mark where each new bound finally overtakes the
            1935 bound numerically — around k ≈ 81 for 3.8ᵏ, but not until k is
            in the thousands for 3.993ᵏ: the 2023 theorem is about the rate,
            not about any k you could compute with.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          How Big Is 0.175%?
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the 2023 and 2024 bases. The bar chart barely notices; the slope
          of the ratio line changes by a factor of twenty-nine.
        </p>
        <RatioExplorer />
        <DeepDive title="How Big Is 0.175%?" accentColor="rose">
          <p>
            Two ways of describing the same theorem, both true. One: the base fell
            from 4 to 3.993, a change of under a fifth of one per cent, and if you
            write both bounds out at k = 1,000 they have the same number of digits
            to within one. Two: the new bound is smaller than the old one by a
            factor of (4/3.993)ᵏ, which grows exponentially and passes a googol
            before k reaches 132,000. The second framing is why the result matters;
            the first is why it took so long to be possible.
          </p>
          <p>
            <strong>Try it:</strong> Switch between the 2023 and 2024 bases. The
            bar chart barely notices the difference between 3.993 and 3.8; the
            slope of the ratio line changes by a factor of twenty-nine. Nothing
            on the page is ever exponentiated — every quantity is held as a
            base-10 logarithm, because 4ᵏ at k = 100,000 has 60,206 digits.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Gap Is Still Exponential
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the range to 20 to see everything actually known about the diagonal, then
          push it to 1,000 and read the gap factor. It has hundreds of digits.
        </p>
        <DiagonalBoundRace />
        <DeepDive title="The Gap Is Still Exponential" accentColor="rose">
          <p>
            It would be a mistake to read the breakthrough as closing the problem.
            The lower bound is still Erdős&rsquo;s from 1947, √2 ≈ 1.414 per step;
            the upper bound is now 3.8. Those are different numbers, so the two
            bounds differ by an exponentially growing factor and always have. What
            the true growth rate is — even whether R(k,k)<sup>1/k</sup> converges at all —
            remains one of the most famous open questions in combinatorics. Erdős
            offered $100 for a proof that the limit exists and $250 for its value.
            Both are unclaimed.
          </p>
          <p>
            <strong>Try it:</strong> Set the range to 20 and the white bars show
            everything that is genuinely known about the diagonal — a handful of
            values, tiny against the wedge. Then push the range to 1,000 and read
            the gap factor. It is a number with hundreds of digits, and closing it
            is the actual problem.
          </p>
        </DeepDive>
        <DeepDive title="What Happens After a Barrier Falls" accentColor="rose">
          <p>
            Within a year, <strong>Gupta, Ndiaye, Norin and Wei</strong> tuned the
            parameters of the book algorithm and brought the bound to 3.8<sup>k+o(k)</sup>.
            That is the usual pattern: the hard part is showing that the barrier is
            not real, and once it is gone the constant becomes an optimisation
            problem. The same story is playing out in{' '}
            <Link
              href="/ramsey-theory/many-colours"
              className="text-module hover:underline"
            >
              the multicolour problem
            </Link>{' '}
            and in{' '}
            <Link
              href="/sphere-packing/machine-age"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              sphere packing
            </Link>
            , where a bound untouched since 1978 moved in 2026. Barriers in
            combinatorics tend to be failures of technique rather than facts about
            the answer — and the only way to tell the difference is for somebody to
            get past one.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>From 1935 to 2023 the bounds on R(k,k) stayed at 4ᵏ above and √2ᵏ below.</li>
          <li>The 2023 proof grows a book (a red clique plus pages) instead of a bare clique.</li>
          <li>A 0.175% change in the base is an exponentially growing gain; a year later it reached 3.8.</li>
          <li>The gap between the bounds is still exponential, and the true rate is unknown.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}

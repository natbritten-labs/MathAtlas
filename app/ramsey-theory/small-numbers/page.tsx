'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PaleyExplorer } from '@/components/RamseyTheory/SmallNumbers/PaleyExplorer';
import { KnownValuesChart } from '@/components/RamseyTheory/SmallNumbers/KnownValuesChart';
import { SearchSpaceExplosion } from '@/components/RamseyTheory/SmallNumbers/SearchSpaceExplosion';
import { AliensThoughtExperiment } from '@/components/RamseyTheory/SmallNumbers/AliensThoughtExperiment';

export default function SmallNumbersPage() {
  return (
    <RamseyTheoryPageLayout slug="small-numbers">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Numbers and Then a Wall
        </h2>
        <p className="text-foreground/80">
          On the diagonal, only two Ramsey numbers have ever been computed: 6 and 18.
          After that, there is a wall.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Seventeen Vertices That Cannot Be Improved
        </h2>
        <p className="text-foreground/80 mb-4">
          Tap any four vertices and read the six edges between them &mdash; never six of
          one colour. Then hit Relabel x &#8614; 3x and watch the colours swap with the
          picture unchanged.
        </p>
        <PaleyExplorer />
        <DeepDive title="Seventeen Vertices That Cannot Be Improved" accentColor="rose">
          <p>
            On the diagonal, the list of Ramsey numbers anyone has ever computed reads: 6, 18. That
            is the list. R(3,3) = 6 is the party problem; R(4,4) = 18 was settled by Robert Greenwood
            and Andrew Gleason in 1955. Seventy years later nobody has added a third entry, and the
            consensus is that nobody is close.
          </p>
          <p>
            The off-diagonal fares a little better — R(4,5) = 25 fell in 1995 after years of
            computation — but the pattern is the same. Every settled value required either a piece of
            algebra that happened to fit or a search that ran for a very long time, and both
            strategies expire almost immediately. R(5,5) is somewhere in{' '}
            <strong>43 to 46</strong>. R(6,6) is somewhere in <strong>102 to 165</strong>, and its
            lower bound has not improved since 1965.
          </p>
          <p>
            To show R(4,4) &gt; 17 you need a single object: a two-colouring of K₁₇ in which neither
            colour contains four mutually joined vertices. Greenwood and Gleason did not search for
            one. They wrote down the residues modulo 17, joined two of them when their difference is
            a perfect square, and checked that the arithmetic did the rest. The result is the{' '}
            <strong>Paley graph</strong>, and it is the reason the number is 18 rather than
            something smaller.
          </p>
          <p>
            What makes it satisfying is that the construction is exactly optimal. R(4,4) = 18 means
            no colouring of K₁₈ avoids a monochromatic K₄, so 17 vertices is the ceiling and this
            graph reaches it. There is no better witness to look for.
          </p>
          <p>
            <strong>Try it:</strong> Tap four vertices — any four — and read off the six edges
            between them. You will never get six of one colour, and the histogram beside the graph
            proves it by running the check over all 2,380 four-element subsets: the bins at 0/6 and
            6/6 are empty. Then hit <strong>Relabel x ↦ 3x</strong>. Because 3 is not a square mod
            17, the two colour classes trade places and the picture is unchanged — the graph is
            isomorphic to its own complement.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Diagonal, on a Log Scale
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle the envelopes on and hover along the diagonal. The known brackets sit far
          inside the band between 2<sup>k/2</sup> and 4ᵏ.
        </p>
        <KnownValuesChart />
        <DeepDive title="The Diagonal, on a Log Scale" accentColor="rose">
          <p>
            Plot what is known against what is provable and the shape of the subject becomes
            obvious. Two points, then a run of intervals, then intervals so wide they stop being
            informative. R(10,10) is known to lie between 798 and 9,075 — a factor of eleven, which
            is another way of saying we have no idea.
          </p>
          <p>
            <strong>Try it:</strong> Toggle the envelopes on and hover along the diagonal. The
            known brackets sit strictly inside the band between 2<sup>k/2</sup> and 4ᵏ at every k, which
            means neither classical bound is anywhere near tight for the values we can actually
            reach — and the band itself is widening far faster than the brackets are narrowing.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Not Just Check?
        </h2>
        <p className="text-foreground/80 mb-4">
          Run the exhaustive scan at K₅ and K₆: together they prove R(3,3) = 6. Then find
          the atoms-in-the-universe line on the milestone chart.
        </p>
        <SearchSpaceExplosion />
        <DeepDive title="Why Not Just Check?" accentColor="rose">
          <p>
            The definition is finite and completely explicit, so the obvious plan is to enumerate.
            It works exactly once. K₆ has 15 edges and therefore 32,768 two-colourings; run through
            all of them, find that every single one contains a monochromatic triangle, and you have
            proved R(3,3) = 6 with no cleverness whatsoever.
          </p>
          <p>
            K₁₇ has 136 edges. K₄₃ has 903. The count doubles with every edge you add, and the edge
            count itself grows quadratically, so the search space grows like 2 raised to n squared —
            the fastest kind of explosion in ordinary combinatorics.
          </p>
          <p>
            <strong>Try it:</strong> Run the exhaustive scan at K₅ and K₆. The first finds twelve
            surviving colourings; the second finds none at all, out of 32,768 — that pair of runs
            is a complete proof of R(3,3) = 6, executed in your browser in a few milliseconds. Then
            look at where the dashed line marking every atom in the universe falls on the milestone
            chart. It is indistinguishable from zero.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Erdős and the Aliens
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between R(5,5) and R(6,6), then drag the compute budget all the way up
          and watch how little the bar moves.
        </p>
        <AliensThoughtExperiment />
        <DeepDive title="Erdős and the Aliens" accentColor="rose">
          <p>
            Erdős had a standard way of explaining the difference between the next two open cases,
            involving a hostile alien fleet and a deadline. The joke works because the two demands
            sound interchangeable — one number, then the number after it — and are separated by
            more than a thousand orders of magnitude.
          </p>
          <p>
            <strong>Try it:</strong> Switch between the two targets and watch the bar. R(5,5) has
            four candidate values left; R(6,6) has sixty-four, and its search space is larger by a
            factor with more digits than R(5,5)&rsquo;s search space has digits. Then drag the
            compute budget from a supercomputer-second to every machine on Earth running since the
            Big Bang, and watch how little the bar moves.
          </p>
        </DeepDive>
        <DeepDive title="What Actually Moves These Numbers" accentColor="rose">
          <p>
            Lower bounds come from constructions: algebraic ones like the Paley graph, and{' '}
            <Link
              href="/ramsey-theory/probabilistic-method"
              className="text-module hover:underline"
            >
              probabilistic ones
            </Link>{' '}
            that prove a colouring exists without producing it. Upper bounds come from counting
            arguments and, increasingly, from computer search over graphs rather than over
            colourings — the 2016 resolution of the Boolean Pythagorean triples problem produced a
            certificate 200 terabytes long. The asymptotic race is a different sport entirely: in
            2023 the exponential base for R(k,k){' '}
            <Link
              href="/ramsey-theory/breaking-four-to-the-k"
              className="text-module hover:underline"
            >
              finally dropped below 4
            </Link>
            , which moved nothing at all in the table above. Asymptotics and small cases are, in
            this subject, almost unrelated problems.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Only R(3,3) = 6 and R(4,4) = 18 are known on the diagonal.</li>
          <li>The Paley graph on 17 vertices is an exactly optimal witness for R(4,4).</li>
          <li>Brute force grows like 2 raised to n squared and works only once.</li>
          <li>R(5,5) lies in 43&ndash;46 and R(6,6) in 102&ndash;165.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
